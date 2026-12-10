// Endpoint Angket Orang Tua & Penjajakan Infak Pendidikan
// - POST   /api/survey : Publik (untuk wali murid via link khusus, tanpa login)
// - GET    /api/survey : Wajib sesi guru/admin (untuk rekap & analisis di dashboard)
// - DELETE /api/survey : Wajib sesi guru/admin (hapus entri uji coba/duplikat)
// Data TIDAK dimasukkan ke /api/data publik agar alasan keberatan wali murid tetap terjaga kerahasiaannya.

import { requireSession, json } from '../_lib/auth.js';

const ALLOWED_CLASSES = new Set(['TK', 'SD 1', 'SD 2', 'SD 3']);
const ALLOWED_ATTITUDES = new Set(['bersedia', 'keberatan']);

async function ensureSurveyTable(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS parent_surveys (
      id                TEXT PRIMARY KEY,
      student_name      TEXT NOT NULL,
      student_class     TEXT NOT NULL,
      parent_name       TEXT NOT NULL,
      keep_aspects      TEXT NOT NULL,
      suggestions       TEXT NOT NULL,
      attitude          TEXT NOT NULL,
      objection_reason  TEXT,
      created_at        INTEGER NOT NULL
    )
  `).run();
  await db.batch([
    db.prepare('CREATE INDEX IF NOT EXISTS idx_parent_surveys_created ON parent_surveys(created_at DESC)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_parent_surveys_class ON parent_surveys(student_class)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_parent_surveys_attitude ON parent_surveys(attitude)'),
  ]);
}

async function runWithTableGuard(db, fn) {
  try {
    return await fn();
  } catch (err) {
    if (String(err?.message || '').toLowerCase().includes('no such table')) {
      await ensureSurveyTable(db);
      return await fn();
    }
    throw err;
  }
}

function canDeleteSurvey(session) {
  if (!session) return false;
  if (session.username === 'admin' || session.role === 'superadmin' || session.role === 'tu') return true;
  try {
    const perms = JSON.parse(session.permissions || '[]');
    return perms.includes('all') || perms.includes('kelola_pengguna');
  } catch {
    return false;
  }
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ success: false, error: 'Format data tidak valid.' }, { status: 400 });
  }

  // Honeypot anti-bot sederhana (harus kosong)
  if (String(body.website || '').trim() !== '') {
    return json({ success: true, id: 'ignored' });
  }

  const student_name = String(body.student_name || '').trim().slice(0, 120);
  const student_class = String(body.student_class || '').trim();
  const parent_name = String(body.parent_name || '').trim().slice(0, 120);
  const keep_aspects = String(body.keep_aspects || '').trim().slice(0, 2000);
  const suggestions = String(body.suggestions || '').trim().slice(0, 2000);
  const attitude = String(body.attitude || '').trim().toLowerCase();
  const objection_reason = String(body.objection_reason || '').trim().slice(0, 2000);

  if (student_name.length < 2) {
    return json({ success: false, error: 'Nama lengkap santri wajib diisi.' }, { status: 400 });
  }
  if (!ALLOWED_CLASSES.has(student_class)) {
    return json({ success: false, error: 'Pilih kelas santri yang valid (TK, SD 1, SD 2, atau SD 3).' }, { status: 400 });
  }
  if (parent_name.length < 2) {
    return json({ success: false, error: 'Nama orang tua / wali wajib diisi.' }, { status: 400 });
  }
  if (keep_aspects.length < 2) {
    return json({ success: false, error: 'Mohon isi hal-hal baik yang perlu dipertahankan di sekolah.' }, { status: 400 });
  }
  if (suggestions.length < 2) {
    return json({ success: false, error: 'Mohon isi saran dan masukan untuk pengelola sekolah dan guru.' }, { status: 400 });
  }
  if (!ALLOWED_ATTITUDES.has(attitude)) {
    return json({ success: false, error: 'Mohon pilih tanggapan Anda terkait rencana Infak Pendidikan.' }, { status: 400 });
  }
  if (attitude === 'keberatan' && objection_reason.length < 3) {
    return json({ success: false, error: 'Karena Anda memilih keberatan, mohon tuliskan alasannya agar dapat menjadi bahan pertimbangan sekolah.' }, { status: 400 });
  }

  const id = 'srv-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  const created_at = Date.now();
  const finalReason = attitude === 'keberatan' ? objection_reason : '';

  try {
    await runWithTableGuard(env.DB, () =>
      env.DB.prepare(`
        INSERT INTO parent_surveys (
          id, student_name, student_class, parent_name,
          keep_aspects, suggestions, attitude, objection_reason, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        id,
        student_name,
        student_class,
        parent_name,
        keep_aspects,
        suggestions,
        attitude,
        finalReason,
        created_at
      ).run()
    );

    return json({ success: true, id, created_at });
  } catch (err) {
    return json({ success: false, error: 'Gagal menyimpan tanggapan: ' + (err?.message || 'Error server') }, { status: 500 });
  }
}

export async function onRequestGet({ request, env }) {
  const session = await requireSession(request, env);
  if (!session) {
    return json({ success: false, error: 'Sesi tidak valid. Silakan login terlebih dahulu.' }, { status: 401 });
  }

  try {
    const res = await runWithTableGuard(env.DB, () =>
      env.DB.prepare(`
        SELECT id, student_name, student_class, parent_name,
               keep_aspects, suggestions, attitude, objection_reason, created_at
        FROM parent_surveys
        ORDER BY created_at DESC
      `).all()
    );

    return json({
      success: true,
      surveys: res.results || [],
      canDelete: canDeleteSurvey(session),
    });
  } catch (err) {
    return json({ success: false, error: 'Gagal memuat data angket: ' + (err?.message || 'Error server') }, { status: 500 });
  }
}

export async function onRequestDelete({ request, env }) {
  const session = await requireSession(request, env);
  if (!session) {
    return json({ success: false, error: 'Sesi tidak valid. Silakan login terlebih dahulu.' }, { status: 401 });
  }
  if (!canDeleteSurvey(session)) {
    return json({ success: false, error: 'Hanya Super Admin / Staf TU yang dapat menghapus data angket.' }, { status: 403 });
  }

  let id = new URL(request.url).searchParams.get('id') || '';
  if (!id) {
    try {
      const body = await request.json();
      id = String(body?.id || '').trim();
    } catch {
      id = '';
    }
  }
  if (!id) {
    return json({ success: false, error: 'ID data angket wajib disertakan.' }, { status: 400 });
  }

  try {
    await runWithTableGuard(env.DB, () =>
      env.DB.prepare('DELETE FROM parent_surveys WHERE id = ?').bind(id).run()
    );
    return json({ success: true, id });
  } catch (err) {
    return json({ success: false, error: 'Gagal menghapus data angket: ' + (err?.message || 'Error server') }, { status: 500 });
  }
}
