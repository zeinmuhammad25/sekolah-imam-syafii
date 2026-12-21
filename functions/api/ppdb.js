// POST /api/ppdb — publik (form pendaftaran PPDB TK & SD), tanpa login.
import { json } from '../_lib/auth.js';
import { bumpVersion } from '../_lib/writes.js';

const PPDB_EXTRA_COLS = [
  ['jenjang', "TEXT NOT NULL DEFAULT 'SD'"],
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

export async function onRequestPost({ request, env }) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ success: false, error: 'Body tidak valid' }, { status: 400 });
    }

    const jenjangRaw = String(body.jenjang || 'SD').trim().toUpperCase();
    const jenjang = jenjangRaw === 'TK' ? 'TK' : 'SD';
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
          'INSERT INTO ppdb (id, jenjang, parent_name, student_name, birth_date, phone, address, previous_school, email, notes, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(id, jenjang, parent_name, student_name, birth_date, phone, address, previous_school, email, '', 'baru', now, now),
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

    return json({ success: true, id });
  } catch (err) {
    return json(
      { success: false, error: 'Gagal menyimpan pendaftaran: ' + String((err && err.message) || err) },
      { status: 500 }
    );
  }
}
