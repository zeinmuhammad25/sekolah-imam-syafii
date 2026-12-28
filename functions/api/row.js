// POST /api/row -- tulis data dashboard-guru (pengganti handleRow Apps Script).
// Semua aksi wajib login. Aman untuk banyak guru sekaligus -- lihat functions/_lib/writes.js.
//
// Aksi: add | update | delete | deleteFolder | reorder | reorderQuestions | batch
//   batch: { ops: [{ action: add|update|delete, sheetName, id?, row?, expectedUpdatedAt? }] }
//          -> satu transaksi: semua tersimpan, atau (kalau ada yang bentrok) tidak ada sama sekali.
import { TABLES, rowToJson } from '../_lib/tables.js';
import { requireSession, json } from '../_lib/auth.js';
import {
  bumpVersion, guardChanged, guardDeleted, GUARD_MARK, expectedVersion, sameVersion,
  buildAdd, buildUpdate, buildDelete, friendlyDbError,
} from '../_lib/writes.js';

const MAX_BATCH_OPS = 500;
const CONFLICT_MSG = 'Data ini baru saja diubah oleh guru lain. Perubahan Anda belum tersimpan — muat ulang untuk melihat versi terbaru, lalu ulangi.';
const GONE_MSG = 'Data ini sudah dihapus oleh guru lain.';

const readRow = (db, cfg, id) => db.prepare(`SELECT * FROM ${cfg.table} WHERE id = ?`).bind(String(id)).first();

let nisIndexEnsured = false;
async function ensureStudentNisIndex(db) {
  if (nisIndexEnsured) return;
  try {
    await db.prepare(
      "CREATE UNIQUE INDEX IF NOT EXISTS idx_students_nis_unique ON students(TRIM(nis)) WHERE nis IS NOT NULL AND TRIM(nis) != ''"
    ).run();
    nisIndexEnsured = true;
  } catch {
    // Abaikan jika index sudah ada atau ada kendala non-fatal saat migrasi
  }
}

async function validateStudentWrite(db, kind, row, excludeId = null) {
  const hasNis = row && Object.prototype.hasOwnProperty.call(row, 'nis');
  if (kind === 'update' && !hasNis) return null;
  const nis = String((row && row.nis) || '').trim();
  if (!nis) return 'Nomor Induk Sekolah (NIS) wajib diisi (6 digit angka unik).';
  if (!/^\d{6}$/.test(nis)) return 'NIS harus tepat 6 digit angka (contoh: 260001).';
  const conflict = excludeId != null
    ? await db.prepare("SELECT id, nama_siswa FROM students WHERE TRIM(nis) = ? AND id != ?").bind(nis, String(excludeId)).first()
    : await db.prepare("SELECT id, nama_siswa FROM students WHERE TRIM(nis) = ?").bind(nis).first();
  if (conflict) {
    return `NIS ${nis} sudah terdaftar atas nama ${conflict.nama_siswa || 'siswa lain'}.`;
  }
  return null;
}

async function ensureOrtuColumn(db, err) {
  const msg = String((err && err.message) || err);
  if (/no such column:\s*nama_orang_tua_wali/i.test(msg)) {
    try {
      await db.prepare('ALTER TABLE report_periods ADD COLUMN nama_orang_tua_wali TEXT').run();
    } catch {
      // Abaikan jika request bersamaan sudah menambahkan kolom lebih dulu
    }
    return true;
  }
  if (/(no such column:|has no column named)\s*(jenjang|academic_year|birth_date|address|previous_school|notes|updated_at)/i.test(msg)) {
    const cols = [
      ['jenjang', "TEXT NOT NULL DEFAULT 'SD'"],
      ['academic_year', "TEXT DEFAULT '2026/2027'"],
      ['birth_date', 'TEXT'],
      ['address', 'TEXT'],
      ['previous_school', 'TEXT'],
      ['notes', 'TEXT'],
      ['updated_at', 'INTEGER'],
    ];
    for (const [col, def] of cols) {
      try {
        await db.prepare(`ALTER TABLE ppdb ADD COLUMN ${col} ${def}`).run();
      } catch {
        // Kolom sudah ada
      }
    }
    return true;
  }
  return false;
}

async function singleAdd(db, cfg, row) {
  if (cfg.table === 'students') {
    await ensureStudentNisIndex(db);
    const nisErr = await validateStudentWrite(db, 'add', row);
    if (nisErr) return { success: false, duplicate: true, error: nisErr };
  }
  const [res] = await db.batch([buildAdd(db, cfg, row, Date.now()), bumpVersion(db)]);
  const out = res.results && res.results[0];
  if (!out) {
    if (cfg.table === 'question_folders') {
      const existing = await db.prepare(
        "SELECT id, updated_at FROM question_folders WHERE lower(trim(grade)) = lower(trim(?)) AND lower(trim(name)) = lower(trim(?))"
      ).bind(row.grade || '', row.name || '').first();
      if (existing) {
        return { success: true, id: String(existing.id), updatedAt: existing.updated_at, alreadyExists: true };
      }
    }
    return { success: false, duplicate: true, error: (cfg.unique && cfg.unique.message) || 'Data duplikat.' };
  }
  return { success: true, id: String(out.id), updatedAt: out.updated_at };
}

async function singleUpdate(db, cfg, params) {
  const id = String(params.id != null ? params.id : (params.row || {}).id);
  if (cfg.table === 'students') {
    await ensureStudentNisIndex(db);
    const nisErr = await validateStudentWrite(db, 'update', params.row, id);
    if (nisErr) return { success: false, duplicate: true, error: nisErr };
  }
  const cas = expectedVersion(params);
  const [res] = await db.batch([buildUpdate(db, cfg, id, params.row, cas, Date.now()), bumpVersion(db)]);
  const out = res.results && res.results[0];
  if (out) return { success: true, id, updatedAt: out.updated_at };
  const cur = await readRow(db, cfg, id);
  if (!cur) return { success: false, notFound: true, error: GONE_MSG };
  return { success: false, conflict: true, error: CONFLICT_MSG, current: rowToJson(cfg, cur) };
}

async function singleDelete(db, cfg, params) {
  const id = String(params.id);
  const cas = expectedVersion(params);
  const [res] = await db.batch([buildDelete(db, cfg, id, cas), bumpVersion(db)]);
  if (res.meta && res.meta.changes > 0) return { success: true };
  const cur = await readRow(db, cfg, id);
  if (!cur) return { success: true, alreadyDeleted: true }; // sudah dihapus guru lain -> tujuan tercapai
  return { success: false, conflict: true, error: 'Data ini baru saja diubah oleh guru lain, jadi tidak dihapus. Muat ulang dulu untuk melihat perubahannya.', current: rowToJson(cfg, cur) };
}

async function runBatch(db, ops, retried = false) {
  if (!Array.isArray(ops) || ops.length === 0) return { success: true, results: [] };
  if (ops.length > MAX_BATCH_OPS) return { success: false, error: `Terlalu banyak perubahan sekaligus (maks ${MAX_BATCH_OPS}).` };

  const now = Date.now();
  const stmts = [];
  const plan = [];
  const seenBatchNis = new Set();
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i] || {};
    const cfg = TABLES[op.sheetName];
    if (!cfg) return { success: false, error: 'sheet tidak diizinkan: ' + op.sheetName };
    if (cfg.table === 'students' && (op.action === 'add' || op.action === 'update')) {
      await ensureStudentNisIndex(db);
      const excludeId = op.action === 'update' ? (op.id != null ? op.id : (op.row || {}).id) : null;
      const nisErr = await validateStudentWrite(db, op.action, op.row, excludeId);
      if (nisErr) return { success: false, duplicate: true, error: nisErr };
      const nisVal = op.row && Object.prototype.hasOwnProperty.call(op.row, 'nis') ? String(op.row.nis || '').trim() : '';
      if (nisVal) {
        if (seenBatchNis.has(nisVal)) {
          return { success: false, duplicate: true, error: `NIS ${nisVal} duplikat di dalam batch kiriman.` };
        }
        seenBatchNis.add(nisVal);
      }
    }
    const cas = expectedVersion(op);
    if (op.action === 'add') {
      plan.push({ i, kind: 'add', idx: stmts.length, cfg });
      stmts.push(buildAdd(db, cfg, op.row, now));
      if (cfg.unique) stmts.push(guardChanged(db)); // duplikat -> batalkan semuanya
    } else if (op.action === 'update') {
      if (op.id == null) return { success: false, error: 'id wajib untuk update' };
      plan.push({ i, kind: 'update', idx: stmts.length, cfg, id: String(op.id), cas });
      stmts.push(buildUpdate(db, cfg, op.id, op.row, cas, now));
      stmts.push(guardChanged(db)); // bentrok / sudah dihapus -> batalkan semuanya
    } else if (op.action === 'delete') {
      if (op.id == null) return { success: false, error: 'id wajib untuk delete' };
      plan.push({ i, kind: 'delete', idx: stmts.length, cfg, id: String(op.id), cas });
      stmts.push(buildDelete(db, cfg, op.id, cas));
      if (cas.check) stmts.push(guardDeleted(db, cfg.table, op.id));
    } else {
      return { success: false, error: 'action batch tidak dikenal: ' + op.action };
    }
  }
  stmts.push(bumpVersion(db));

  try {
    const res = await db.batch(stmts);
    const results = plan.map((p) => {
      const r = res[p.idx];
      const out = r.results && r.results[0];
      if (p.kind === 'add') return { success: true, id: String(out.id), updatedAt: out.updated_at };
      if (p.kind === 'update') return { success: true, id: p.id, updatedAt: out.updated_at };
      return { success: true, id: p.id };
    });
    return { success: true, results };
  } catch (err) {
    if (!retried && await ensureOrtuColumn(db, err)) {
      return runBatch(db, ops, true);
    }
    if (!String((err && err.message) || err).includes(GUARD_MARK)) {
      return { success: false, error: friendlyDbError(err) };
    }
    // Transaksi dibatalkan -> TIDAK ADA yang tersimpan. Cari baris mana penyebabnya.
    const conflicts = [];
    for (const p of plan) {
      if (p.kind === 'add') continue;
      const cur = await readRow(db, p.cfg, p.id);
      if (p.kind === 'update' && !cur) conflicts.push({ index: p.i, id: p.id, notFound: true });
      else if (cur && p.cas.check && !sameVersion(cur.updated_at, p.cas.value)) conflicts.push({ index: p.i, id: p.id, current: rowToJson(p.cfg, cur) });
    }
    return {
      success: false, conflict: true, conflicts,
      error: conflicts.length
        ? `${conflicts.length} baris baru saja diubah/dihapus oleh guru lain. Tidak ada yang tersimpan — muat ulang untuk melihat versi terbaru, lalu ulangi.`
        : 'Ada data duplikat atau bentrok dengan perubahan guru lain. Tidak ada yang tersimpan — muat ulang lalu ulangi.',
    };
  }
}

export async function onRequestPost({ request, env }) {
  const session = await requireSession(request, env);
  if (!session) return json({ success: false, error: 'Sesi login habis. Silakan login ulang.' }, { status: 401 });

  let params;
  try { params = await request.json(); } catch { return json({ success: false, error: 'Body tidak valid' }, { status: 400 }); }

  const db = env.DB;
  const { action, sheetName } = params;

  try {
    if (action === 'batch') return json(await runBatch(db, params.ops));

    const cfg = TABLES[sheetName];
    if (!cfg) return json({ success: false, error: 'sheet tidak diizinkan' });

    if (action === 'add' || action === 'update') {
      const exec = () => (action === 'add' ? singleAdd(db, cfg, params.row) : singleUpdate(db, cfg, params));
      try {
        return json(await exec());
      } catch (err) {
        if (await ensureOrtuColumn(db, err)) {
          return json(await exec());
        }
        throw err;
      }
    }
    if (action === 'delete') return json(await singleDelete(db, cfg, params));

    if (action === 'deleteFolder') {
      // Folder + seluruh soalnya dalam satu transaksi.
      // `ids` (opsional) = soal di folder ini yang TERLIHAT oleh guru saat menekan hapus. Kalau
      // ternyata ada soal lain (baru ditambah guru lain yang belum ia lihat), penghapusan DITOLAK
      // supaya kerja guru lain tidak ikut terhapus tanpa sepengetahuannya.
      const id = String(params.id);
      const stmts = [];
      if (Array.isArray(params.ids)) {
        const seen = params.ids.map(String);
        const notSeen = seen.length ? ` AND id NOT IN (${seen.map(() => '?').join(', ')})` : '';
        stmts.push(db.prepare(`INSERT INTO cas_guard (v) SELECT NULL WHERE EXISTS (SELECT 1 FROM questions WHERE folder_id = ?${notSeen})`).bind(id, ...seen));
      }
      stmts.push(
        db.prepare('DELETE FROM questions WHERE folder_id = ?').bind(id),
        db.prepare(`DELETE FROM ${cfg.table} WHERE id = ?`).bind(id),
        bumpVersion(db),
      );
      try {
        await db.batch(stmts);
      } catch (err) {
        if (String((err && err.message) || err).includes(GUARD_MARK)) {
          return json({ success: false, conflict: true, error: 'Folder ini baru saja ditambah soal oleh guru lain, jadi TIDAK dihapus. Muat ulang untuk melihat soal barunya dulu.' });
        }
        throw err;
      }
      return json({ success: true });
    }

    if (action === 'reorderQuestions' || action === 'reorder') {
      const col = action === 'reorderQuestions' ? 'order_num' : cfg.orderCol;
      const table = action === 'reorderQuestions' ? 'questions' : cfg.table;
      if (!col || col === 'rowid') return json({ success: false, error: 'tabel ini tidak mendukung reorder' });
      const ids = (params.ids || []).map(String);
      // Satu transaksi, satu kali bolak-balik ke database. updated_at sengaja TIDAK
      // diubah: mengatur urutan tidak boleh membuat form edit guru lain jadi "bentrok".
      await db.batch([
        ...ids.map((id, i) => db.prepare(`UPDATE ${table} SET ${col} = ? WHERE id = ?`).bind(i + 1, id)),
        bumpVersion(db),
      ]);
      return json({ success: true });
    }

    return json({ success: false, error: 'action tidak dikenal: ' + action });
  } catch (err) {
    return json({ success: false, error: friendlyDbError(err) });
  }
}
