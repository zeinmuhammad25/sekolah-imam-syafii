import fs from 'node:fs';
import path from 'node:path';

const VALID_STATUSES = new Set(['belum', 'proses', 'lengkap']);

async function getLocalBosDb() {
  const { DatabaseSync } = await import('node:sqlite');
  const dir = path.resolve('.wrangler');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const dbPath = path.join(dir, 'dev-bos.sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS bos_realizations (
      id               TEXT PRIMARY KEY,
      fiscal_year      INTEGER NOT NULL DEFAULT 2027,
      month_number     INTEGER NOT NULL,
      item_key         TEXT NOT NULL,
      status           TEXT NOT NULL DEFAULT 'belum',
      checked_items    TEXT DEFAULT '[]',
      custom_reports   TEXT DEFAULT '[]',
      pic_name         TEXT,
      realized_amount  INTEGER,
      realization_date TEXT,
      receipt_no       TEXT,
      vendor_name      TEXT,
      evidence_note    TEXT,
      evidence_url     TEXT,
      evidence_files   TEXT DEFAULT '[]',
      shifted_to_month INTEGER,
      shift_reason     TEXT,
      updated_by       TEXT,
      updated_at       INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bos_year_month ON bos_realizations(fiscal_year, month_number);
  `);
  try {
    const cols = db.prepare('PRAGMA table_info(bos_realizations)').all();
    const names = new Set(cols.map((c) => c.name));
    if (!names.has('custom_reports')) {
      db.exec("ALTER TABLE bos_realizations ADD COLUMN custom_reports TEXT DEFAULT '[]'");
    }
  } catch {
    // Abaikan jika gagal inspeksi kolom lokal
  }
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

function parseJsonArray(raw, fallback = []) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function formatRow(r) {
  const evidenceFiles = parseJsonArray(r.evidence_files, []);
  if (evidenceFiles.length === 0 && r.evidence_url) {
    evidenceFiles.push({
      id: 'legacy-1',
      label: 'Bukti Lampiran',
      url: r.evidence_url,
      uploadedAt: Number(r.updated_at || Date.now()),
    });
  }

  return {
    id: r.id,
    fiscalYear: Number(r.fiscal_year || 2027),
    monthNumber: Number(r.month_number),
    itemKey: r.item_key,
    status: VALID_STATUSES.has(r.status) ? r.status : 'belum',
    checkedItems: parseJsonArray(r.checked_items, []),
    customReports: parseJsonArray(r.custom_reports, []).filter((s) => typeof s === 'string' && s.trim()),
    picName: r.pic_name || '',
    realizedAmount:
      r.realized_amount != null && r.realized_amount !== '' ? Number(r.realized_amount) : null,
    realizationDate: r.realization_date || '',
    receiptNo: r.receipt_no || '',
    vendorName: r.vendor_name || '',
    evidenceNote: r.evidence_note || '',
    evidenceUrl: r.evidence_url || evidenceFiles[0]?.url || '',
    evidenceFiles,
    shiftedToMonth:
      r.shifted_to_month != null && r.shifted_to_month !== '' ? Number(r.shifted_to_month) : null,
    shiftReason: r.shift_reason || '',
    updatedBy: r.updated_by || '',
    updatedAt: Number(r.updated_at || 0),
  };
}

export function devBosPlugin() {
  let db = null;
  const dbReady = async () => {
    if (!db) db = await getLocalBosDb();
    return db;
  };

  return {
    name: 'dev-bos-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        if (url.pathname !== '/api/bos-checklist') {
          return next();
        }

        try {
          // Mulai baca body stream seketika sebelum async DB init agar event 'end' tidak terlewat
          const bodyPromise =
            req.method === 'PUT' || req.method === 'POST' ? readJsonBody(req) : null;
          const sqlite = await dbReady();

          if (req.method === 'GET') {
            const fiscalYear = Math.max(2024, Math.min(2035, Number(url.searchParams.get('year')) || 2027));
            const monthParam = url.searchParams.get('month');

            let rows;
            if (monthParam) {
              const m = Number(monthParam);
              if (!Number.isInteger(m) || m < 1 || m > 12) {
                return sendJson(res, 400, { success: false, error: 'Bulan tidak valid (1..12).' });
              }
              rows = sqlite
                .prepare('SELECT * FROM bos_realizations WHERE fiscal_year = ? AND month_number = ? ORDER BY updated_at DESC')
                .all(fiscalYear, m);
            } else {
              rows = sqlite
                .prepare('SELECT * FROM bos_realizations WHERE fiscal_year = ? ORDER BY month_number ASC, item_key ASC')
                .all(fiscalYear);
            }

            return sendJson(res, 200, {
              success: true,
              fiscalYear,
              items: rows.map(formatRow),
              _devLocal: true,
            });
          }

          if (req.method === 'PUT' || req.method === 'POST') {
            const body = await bodyPromise;
            const fiscalYear = Math.max(2024, Math.min(2035, Number(body.fiscalYear) || 2027));
            const monthNumber = Number(body.monthNumber);
            const itemKey = String(body.itemKey || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
            const status = VALID_STATUSES.has(body.status) ? body.status : 'belum';

            if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12 || !itemKey) {
              return sendJson(res, 400, { success: false, error: 'Data bulan atau kunci item BOS tidak valid.' });
            }

            const checkedArr = Array.isArray(body.checkedItems)
              ? body.checkedItems.filter((n) => Number.isInteger(Number(n)) && Number(n) >= 0).map(Number)
              : [];
            const customReportsArr = Array.isArray(body.customReports)
              ? body.customReports
                  .filter((s) => typeof s === 'string' && s.trim())
                  .slice(0, 20)
                  .map((s) => s.trim().slice(0, 160))
              : [];
            const evidenceFilesArr = Array.isArray(body.evidenceFiles)
              ? body.evidenceFiles
                  .filter((ef) => ef && typeof ef.url === 'string' && ef.url.trim())
                  .slice(0, 15)
                  .map((ef, idx) => ({
                    id: String(ef.id || `ev-${idx + 1}`).slice(0, 64),
                    label: String(ef.label || `Bukti ${idx + 1}`).trim().slice(0, 80),
                    url: String(ef.url).trim().slice(0, 400),
                    uploadedAt: Number(ef.uploadedAt || Date.now()),
                  }))
              : [];

            const picName = String(body.picName || '').trim().slice(0, 120);
            const realizedAmount =
              body.realizedAmount != null && body.realizedAmount !== '' && Number.isFinite(Number(body.realizedAmount))
                ? Math.max(0, Math.round(Number(body.realizedAmount)))
                : null;
            const realizationDate = String(body.realizationDate || '').trim().slice(0, 32);
            const receiptNo = String(body.receiptNo || '').trim().slice(0, 80);
            const vendorName = String(body.vendorName || '').trim().slice(0, 140);
            const evidenceNote = String(body.evidenceNote || '').trim().slice(0, 2000);
            const evidenceUrl = String(body.evidenceUrl || evidenceFilesArr[0]?.url || '').trim().slice(0, 400);

            const rawShiftMonth = body.shiftedToMonth;
            const shiftedToMonth =
              rawShiftMonth != null && rawShiftMonth !== '' ? Number(rawShiftMonth) : null;
            const shiftReason = String(body.shiftReason || '').trim().slice(0, 600);

            if (shiftedToMonth !== null) {
              if (!Number.isInteger(shiftedToMonth) || shiftedToMonth <= monthNumber || shiftedToMonth > 12) {
                return sendJson(res, 400, {
                  success: false,
                  error: 'Bulan tujuan pergeseran harus lebih besar dari bulan asal (maks. Desember).',
                });
              }
              if (!shiftReason) {
                return sendJson(res, 400, {
                  success: false,
                  error: 'Catatan/alasan wajib diisi saat menggeser kegiatan ke bulan selanjutnya.',
                });
              }
            }

            const updatedBy = 'Guru (Local Dev)';
            const updatedAt = Date.now();
            const id = `${fiscalYear}-m${monthNumber}-${itemKey}`;

            sqlite.prepare(`
              INSERT INTO bos_realizations (
                id, fiscal_year, month_number, item_key, status, checked_items, custom_reports,
                pic_name, realized_amount, realization_date, receipt_no, vendor_name,
                evidence_note, evidence_url, evidence_files, shifted_to_month, shift_reason,
                updated_by, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET
                status = excluded.status,
                checked_items = excluded.checked_items,
                custom_reports = excluded.custom_reports,
                pic_name = excluded.pic_name,
                realized_amount = excluded.realized_amount,
                realization_date = excluded.realization_date,
                receipt_no = excluded.receipt_no,
                vendor_name = excluded.vendor_name,
                evidence_note = excluded.evidence_note,
                evidence_url = excluded.evidence_url,
                evidence_files = excluded.evidence_files,
                shifted_to_month = excluded.shifted_to_month,
                shift_reason = excluded.shift_reason,
                updated_by = excluded.updated_by,
                updated_at = excluded.updated_at
            `).run(
              id,
              fiscalYear,
              monthNumber,
              itemKey,
              status,
              JSON.stringify(checkedArr),
              JSON.stringify(customReportsArr),
              picName,
              realizedAmount,
              realizationDate,
              receiptNo,
              vendorName,
              evidenceNote,
              evidenceUrl,
              JSON.stringify(evidenceFilesArr),
              shiftedToMonth,
              shiftedToMonth !== null ? shiftReason : '',
              updatedBy,
              updatedAt
            );

            const saved = sqlite.prepare('SELECT * FROM bos_realizations WHERE id = ?').get(id);
            return sendJson(res, 200, { success: true, item: saved ? formatRow(saved) : null });
          }

          return sendJson(res, 405, { success: false, error: 'Method tidak didukung.' });
        } catch (err) {
          return sendJson(res, 500, { success: false, error: err?.message || 'Error BOS dev middleware' });
        }
      });
    },
  };
}
