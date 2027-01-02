// Endpoint privat realisasi, multi-bukti, & data LPJ BOSP Reguler per bulan.
// Hanya dapat diakses guru/admin yang sudah login (cookie sesi mias_session).
import { requireSession, json } from '../_lib/auth.js';

const VALID_STATUSES = new Set(['belum', 'proses', 'lengkap']);

const EXTRA_COLUMNS = [
  ['custom_reports', "TEXT DEFAULT '[]'"],
  ['realized_amount', 'INTEGER'],
  ['realization_date', 'TEXT'],
  ['receipt_no', 'TEXT'],
  ['vendor_name', 'TEXT'],
  ['evidence_files', "TEXT DEFAULT '[]'"],
  ['shifted_to_month', 'INTEGER'],
  ['shift_reason', 'TEXT'],
];

async function ensureBosTable(db) {
  await db.batch([
    db.prepare(`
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
      )
    `),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_bos_year_month ON bos_realizations(fiscal_year, month_number)'),
  ]);

  // Migrasi aman jika tabel bos_realizations sudah ada dari versi awal tanpa kolom tambahan LPJ
  try {
    const info = await db.prepare('PRAGMA table_info(bos_realizations)').all();
    const existing = new Set((info.results || []).map((c) => c.name));
    for (const [colName, colType] of EXTRA_COLUMNS) {
      if (!existing.has(colName)) {
        await db.prepare(`ALTER TABLE bos_realizations ADD COLUMN ${colName} ${colType}`).run();
      }
    }
  } catch {
    // Abaikan jika mock/lingkungan tidak mendukung PRAGMA
  }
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
  // Backward compatibility bila hanya evidence_url lama yang terisi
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

export async function onRequestGet(context) {
  const { request, env } = context;
  const session = await requireSession(request, env);
  if (!session) {
    return json({ success: false, error: 'Sesi login guru diperlukan.' }, { status: 401 });
  }

  try {
    await ensureBosTable(env.DB);
    const url = new URL(request.url);
    const fiscalYear = Math.max(2024, Math.min(2035, Number(url.searchParams.get('year')) || 2027));
    const monthParam = url.searchParams.get('month');

    let rows;
    if (monthParam) {
      const m = Number(monthParam);
      if (!Number.isInteger(m) || m < 1 || m > 12) {
        return json({ success: false, error: 'Bulan tidak valid (1..12).' }, { status: 400 });
      }
      const res = await env.DB.prepare(
        'SELECT * FROM bos_realizations WHERE fiscal_year = ? AND month_number = ? ORDER BY updated_at DESC'
      ).bind(fiscalYear, m).all();
      rows = res.results || [];
    } else {
      const res = await env.DB.prepare(
        'SELECT * FROM bos_realizations WHERE fiscal_year = ? ORDER BY month_number ASC, item_key ASC'
      ).bind(fiscalYear).all();
      rows = res.results || [];
    }

    return json({ success: true, fiscalYear, items: rows.map(formatRow) });
  } catch (err) {
    return json({ success: false, error: err?.message || 'Gagal membaca data BOS.' }, { status: 500 });
  }
}

export async function onRequestPut(context) {
  return handleUpsert(context);
}

export async function onRequestPost(context) {
  return handleUpsert(context);
}

async function handleUpsert(context) {
  const { request, env } = context;
  const session = await requireSession(request, env);
  if (!session) {
    return json({ success: false, error: 'Sesi login guru diperlukan.' }, { status: 401 });
  }

  try {
    await ensureBosTable(env.DB);
    const body = await request.json();
    const fiscalYear = Math.max(2024, Math.min(2035, Number(body.fiscalYear) || 2027));
    const monthNumber = Number(body.monthNumber);
    const itemKey = String(body.itemKey || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const status = VALID_STATUSES.has(body.status) ? body.status : 'belum';

    if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12 || !itemKey) {
      return json({ success: false, error: 'Data bulan atau kunci item BOS tidak valid.' }, { status: 400 });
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
        return json(
          { success: false, error: 'Bulan tujuan pergeseran harus lebih besar dari bulan asal (maks. Desember).' },
          { status: 400 }
        );
      }
      if (!shiftReason) {
        return json(
          { success: false, error: 'Catatan/alasan wajib diisi saat menggeser kegiatan ke bulan selanjutnya.' },
          { status: 400 }
        );
      }
    }

    const updatedBy = String(session.name || session.username || 'Guru').trim();
    const updatedAt = Date.now();
    const id = `${fiscalYear}-m${monthNumber}-${itemKey}`;

    await env.DB.prepare(`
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
    `)
      .bind(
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
      )
      .run();

    const saved = await env.DB.prepare('SELECT * FROM bos_realizations WHERE id = ?').bind(id).first();
    return json({ success: true, item: saved ? formatRow(saved) : null });
  } catch (err) {
    return json({ success: false, error: err?.message || 'Gagal menyimpan status realisasi BOS.' }, { status: 500 });
  }
}
