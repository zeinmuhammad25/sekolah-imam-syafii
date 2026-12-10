import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_CLASSES = new Set(['TK', 'SD 1', 'SD 2', 'SD 3']);
const ALLOWED_ATTITUDES = new Set(['bersedia', 'keberatan']);

// Import node:sqlite secara lazy hanya saat dev server berjalan (tidak saat `vite build` di CI/Cloudflare)
async function getLocalDb() {
  const { DatabaseSync } = await import('node:sqlite');
  const dir = path.resolve('.wrangler');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const dbPath = path.join(dir, 'dev-survey.sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec(`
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
    );
    CREATE INDEX IF NOT EXISTS idx_parent_surveys_created ON parent_surveys(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_parent_surveys_class ON parent_surveys(student_class);
    CREATE INDEX IF NOT EXISTS idx_parent_surveys_attitude ON parent_surveys(attitude);
  `);
  return db;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

export function devSurveyPlugin() {
  let db = null;
  const dbReady = async () => {
    if (!db) db = await getLocalDb();
    return db;
  };

  return {
    name: 'dev-survey-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        if (url.pathname !== '/api/survey') {
          return next();
        }

        try {
          const sqlite = await dbReady();

          if (req.method === 'GET') {
            const surveys = sqlite
              .prepare(`
                SELECT id, student_name, student_class, parent_name,
                       keep_aspects, suggestions, attitude, objection_reason, created_at
                FROM parent_surveys
                ORDER BY created_at DESC
              `)
              .all();
            return sendJson(res, 200, {
              success: true,
              surveys,
              canDelete: true,
              _devLocal: true,
            });
          }

          if (req.method === 'POST') {
            let body;
            try {
              body = await readJsonBody(req);
            } catch {
              return sendJson(res, 400, { success: false, error: 'Format data tidak valid.' });
            }

            if (String(body.website || '').trim() !== '') {
              return sendJson(res, 200, { success: true, id: 'ignored' });
            }

            const student_name = String(body.student_name || '').trim().slice(0, 120);
            const student_class = String(body.student_class || '').trim();
            const parent_name = String(body.parent_name || '').trim().slice(0, 120);
            const keep_aspects = String(body.keep_aspects || '').trim().slice(0, 2000);
            const suggestions = String(body.suggestions || '').trim().slice(0, 2000);
            const attitude = String(body.attitude || '').trim().toLowerCase();
            const objection_reason = String(body.objection_reason || '').trim().slice(0, 2000);

            if (student_name.length < 2) {
              return sendJson(res, 400, { success: false, error: 'Nama lengkap santri wajib diisi.' });
            }
            if (!ALLOWED_CLASSES.has(student_class)) {
              return sendJson(res, 400, { success: false, error: 'Pilih kelas santri yang valid (TK, SD 1, SD 2, atau SD 3).' });
            }
            if (parent_name.length < 2) {
              return sendJson(res, 400, { success: false, error: 'Nama orang tua / wali wajib diisi.' });
            }
            if (keep_aspects.length < 2) {
              return sendJson(res, 400, { success: false, error: 'Mohon isi hal-hal baik yang perlu dipertahankan di sekolah.' });
            }
            if (suggestions.length < 2) {
              return sendJson(res, 400, { success: false, error: 'Mohon isi saran dan masukan untuk pengelola sekolah dan guru.' });
            }
            if (!ALLOWED_ATTITUDES.has(attitude)) {
              return sendJson(res, 400, { success: false, error: 'Mohon pilih tanggapan Anda terkait rencana Infak Pendidikan.' });
            }
            if (attitude === 'keberatan' && objection_reason.length < 3) {
              return sendJson(res, 400, { success: false, error: 'Karena Anda memilih keberatan, mohon tuliskan alasannya agar dapat menjadi bahan pertimbangan sekolah.' });
            }

            const id = 'srv-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
            const created_at = Date.now();
            const finalReason = attitude === 'keberatan' ? objection_reason : '';

            sqlite
              .prepare(`
                INSERT INTO parent_surveys (
                  id, student_name, student_class, parent_name,
                  keep_aspects, suggestions, attitude, objection_reason, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
              `)
              .run(id, student_name, student_class, parent_name, keep_aspects, suggestions, attitude, finalReason, created_at);

            return sendJson(res, 200, { success: true, id, created_at });
          }

          if (req.method === 'DELETE') {
            let id = url.searchParams.get('id') || '';
            if (!id) {
              try {
                const body = await readJsonBody(req);
                id = String(body?.id || '').trim();
              } catch {
                id = '';
              }
            }
            if (!id) {
              return sendJson(res, 400, { success: false, error: 'ID data angket wajib disertakan.' });
            }
            sqlite.prepare('DELETE FROM parent_surveys WHERE id = ?').run(id);
            return sendJson(res, 200, { success: true, id });
          }

          return sendJson(res, 405, { success: false, error: 'Method tidak didukung.' });
        } catch (err) {
          return sendJson(res, 500, { success: false, error: 'Dev Survey Error: ' + (err?.message || 'Unknown') });
        }
      });
    },
  };
}
