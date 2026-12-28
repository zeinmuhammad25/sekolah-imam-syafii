// GET & PUT /api/arabic-progress — simpan & muat progres belajar Bahasa Arab per-user di D1.
// Wajib login (menggunakan cookie sesi mias_session dari teacher_sessions).
import { requireSession, json } from '../_lib/auth.js';

const CREATE_TABLE_SQL = `CREATE TABLE IF NOT EXISTS arabic_progress (
  user_id       TEXT PRIMARY KEY REFERENCES teacher_users(id) ON DELETE CASCADE,
  progress_json TEXT NOT NULL,
  updated_at    INTEGER NOT NULL
)`;

async function ensureTable(db) {
  await db.prepare(CREATE_TABLE_SQL).run();
}

export async function onRequestGet({ request, env }) {
  try {
    const session = await requireSession(request, env);
    if (!session) {
      return json({ success: false, error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }

    const readRow = () =>
      env.DB.prepare('SELECT progress_json, updated_at FROM arabic_progress WHERE user_id = ?')
        .bind(String(session.userId))
        .first();

    let row;
    try {
      row = await readRow();
    } catch (err) {
      if (/no such table:\s*arabic_progress/i.test(String((err && err.message) || err))) {
        await ensureTable(env.DB);
        row = await readRow();
      } else {
        throw err;
      }
    }

    let progress = null;
    if (row && row.progress_json) {
      try {
        progress = JSON.parse(row.progress_json);
      } catch {
        progress = null;
      }
    }

    return json({
      success: true,
      user: {
        id: session.userId,
        username: session.username,
        name: session.name,
      },
      progress,
      updatedAt: row ? row.updated_at : null,
    });
  } catch (err) {
    return json({ success: false, error: String((err && err.message) || err) }, { status: 500 });
  }
}

async function saveHandler({ request, env }) {
  try {
    const session = await requireSession(request, env);
    if (!session) {
      return json({ success: false, error: 'Sesi login habis. Silakan login ulang.' }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ success: false, error: 'Body JSON tidak valid.' }, { status: 400 });
    }

    const progress = body && body.progress;
    if (!progress || typeof progress !== 'object') {
      return json({ success: false, error: 'Data progres wajib berupa objek.' }, { status: 400 });
    }

    const now = Date.now();
    const serialized = JSON.stringify(progress);
    const runUpsert = () =>
      env.DB.prepare(
        `INSERT INTO arabic_progress (user_id, progress_json, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           progress_json = excluded.progress_json,
           updated_at = excluded.updated_at`
      )
        .bind(String(session.userId), serialized, now)
        .run();

    try {
      await runUpsert();
    } catch (err) {
      if (/no such table:\s*arabic_progress/i.test(String((err && err.message) || err))) {
        await ensureTable(env.DB);
        await runUpsert();
      } else {
        throw err;
      }
    }

    return json({ success: true, updatedAt: now });
  } catch (err) {
    return json({ success: false, error: String((err && err.message) || err) }, { status: 500 });
  }
}

export const onRequestPut = saveHandler;
export const onRequestPost = saveHandler;
