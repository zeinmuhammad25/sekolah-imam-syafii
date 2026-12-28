// GET / PUT / POST /api/ppdb — pendaftaran PPDB TK & SD serta pengaturan Tahun Ajaran & Buka/Tutup.
import { json, requireSession } from '../_lib/auth.js';
import { bumpVersion } from '../_lib/writes.js';

export const DEFAULT_PPDB_SETTINGS = {
  academicYear: '2026/2027',
  openTk: true,
  openSd: false,
};

const PPDB_WA_NUMBER = '0831-2575-5134';

const PPDB_EXTRA_COLS = [
  ['jenjang', "TEXT NOT NULL DEFAULT 'SD'"],
  ['academic_year', "TEXT DEFAULT '2026/2027'"],
  ['birth_date', 'TEXT'],
  ['address', 'TEXT'],
  ['previous_school', 'TEXT'],
  ['notes', 'TEXT'],
  ['updated_at', 'INTEGER'],
];

async function ensurePpdbTableAndColumns(db) {
  try {
    await db.prepare(
      `CREATE TABLE IF NOT EXISTS ppdb (
        id TEXT PRIMARY KEY,
        jenjang TEXT NOT NULL DEFAULT 'SD',
        academic_year TEXT DEFAULT '2026/2027',
        parent_name TEXT NOT NULL,
        student_name TEXT NOT NULL,
        birth_date TEXT,
        phone TEXT NOT NULL,
        address TEXT,
        previous_school TEXT,
        email TEXT,
        notes TEXT,
        status TEXT NOT NULL DEFAULT 'baru',
        created_at INTEGER NOT NULL,
        updated_at INTEGER
      )`
    ).run();
  } catch {
    // Abaikan jika tabel sudah ada
  }
  for (const [col, def] of PPDB_EXTRA_COLS) {
    try {
      await db.prepare(`ALTER TABLE ppdb ADD COLUMN ${col} ${def}`).run();
    } catch {
      // Kolom sudah ada
    }
  }
}

export async function readPpdbSettings(db) {
  const settings = { ...DEFAULT_PPDB_SETTINGS };
  try {
    const res = await db.prepare(
      "SELECT key, value FROM settings WHERE key IN ('ppdb_academic_year', 'ppdb_open_tk', 'ppdb_open_sd')"
    ).all();
    for (const row of res.results || []) {
      if (row.key === 'ppdb_academic_year' && String(row.value || '').trim()) {
        settings.academicYear = String(row.value).trim();
      } else if (row.key === 'ppdb_open_tk') {
        settings.openTk = String(row.value) === '1' || String(row.value).toLowerCase() === 'true';
      } else if (row.key === 'ppdb_open_sd') {
        settings.openSd = String(row.value) === '1' || String(row.value).toLowerCase() === 'true';
      }
    }
  } catch {
    // Gunakan default jika tabel settings belum tersedia
  }
  return settings;
}

// GET /api/ppdb — publik, mengembalikan status buka/tutup TK & SD + Tahun Ajaran aktif
export async function onRequestGet({ env }) {
  const settings = await readPpdbSettings(env.DB);
  return new Response(JSON.stringify({ success: true, settings }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

// PUT /api/ppdb — wajib login admin/guru, menyimpan Tahun Ajaran & Buka/Tutup TK & SD
export async function onRequestPut({ request, env }) {
  const session = await requireSession(request, env);
  if (!session) {
    return json({ success: false, error: 'Sesi login habis. Silakan login ulang.' }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ success: false, error: 'Body tidak valid.' }, { status: 400 });
  }

  const academicYear = String(body.academicYear || body.academic_year || '').trim();
  if (!/^\d{4}\/\d{4}$/.test(academicYear)) {
    return json(
      { success: false, error: 'Format Tahun Ajaran harus YYYY/YYYY (contoh: 2026/2027).' },
      { status: 400 }
    );
  }
  const openTk = Boolean(body.openTk);
  const openSd = Boolean(body.openSd);

  await ensurePpdbTableAndColumns(env.DB);

  try {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO settings (key, value) VALUES ('ppdb_academic_year', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
      ).bind(academicYear),
      env.DB.prepare(
        "INSERT INTO settings (key, value) VALUES ('ppdb_open_tk', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
      ).bind(openTk ? '1' : '0'),
      env.DB.prepare(
        "INSERT INTO settings (key, value) VALUES ('ppdb_open_sd', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
      ).bind(openSd ? '1' : '0'),
      bumpVersion(env.DB),
    ]);
  } catch (err) {
    return json(
      { success: false, error: 'Gagal menyimpan pengaturan PPDB: ' + String((err && err.message) || err) },
      { status: 500 }
    );
  }

  return json({
    success: true,
    settings: { academicYear, openTk, openSd },
  });
}

// POST /api/ppdb — publik (form pendaftaran PPDB TK & SD), tanpa login
export async function onRequestPost({ request, env }) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ success: false, error: 'Body tidak valid' }, { status: 400 });
    }

    const settings = await readPpdbSettings(env.DB);
    const defaultJenjang = !settings.openTk && settings.openSd ? 'SD' : 'TK';
    const jenjangRaw = String(body.jenjang || defaultJenjang).trim().toUpperCase();
    const jenjang = jenjangRaw === 'SD' ? 'SD' : 'TK';

    if (jenjang === 'TK' && !settings.openTk) {
      return json(
        {
          success: false,
          closed: true,
          error: `Pendaftaran PPDB untuk jenjang TK Islam Imam Syafi’i (TA ${settings.academicYear}) saat ini sedang ditutup. Jika ingin ada yang ditanyakan, silakan hubungi WhatsApp panitia: ${PPDB_WA_NUMBER}.`,
        },
        { status: 403 }
      );
    }

    if (jenjang === 'SD' && !settings.openSd) {
      return json(
        {
          success: false,
          closed: true,
          error: `Pendaftaran PPDB untuk jenjang SD Islam Imam Syafi’i (TA ${settings.academicYear}) sudah ditutup. Jika ingin ada yang ditanyakan, silakan hubungi WhatsApp panitia: ${PPDB_WA_NUMBER}.`,
        },
        { status: 403 }
      );
    }

    const academic_year = settings.academicYear;
    const parent_name = String(body.parent_name || '').trim();
    const student_name = String(body.student_name || '').trim();
    const birth_date = String(body.birth_date || '').trim();
    const phone = String(body.phone || '').trim();
    const address = String(body.address || '').trim();
    const previous_school = jenjang === 'TK' ? '' : String(body.previous_school || '').trim();
    const email = String(body.email || '').trim();

    if (!parent_name || !student_name || !phone || !birth_date || !address) {
      return json({ success: false, error: 'Mohon lengkapi seluruh data wajib pendaftaran.' }, { status: 400 });
    }

    const now = Date.now();
    const id = 'ppdb-' + now + '-' + Math.random().toString(36).slice(2, 8);
    const runInsert = () =>
      env.DB.batch([
        env.DB.prepare(
          'INSERT INTO ppdb (id, jenjang, academic_year, parent_name, student_name, birth_date, phone, address, previous_school, email, notes, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(id, jenjang, academic_year, parent_name, student_name, birth_date, phone, address, previous_school, email, '', 'baru', now, now),
        bumpVersion(env.DB),
      ]);

    try {
      await runInsert();
    } catch (err) {
      const msg = String((err && err.message) || err);
      if (/no such column:|has no column named|no such table:\s*ppdb/i.test(msg)) {
        await ensurePpdbTableAndColumns(env.DB);
        await runInsert();
      } else {
        throw err;
      }
    }

    return json({ success: true, id, academic_year });
  } catch (err) {
    return json(
      { success: false, error: 'Gagal menyimpan pendaftaran: ' + String((err && err.message) || err) },
      { status: 500 }
    );
  }
}
