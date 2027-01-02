import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BOS_SCHOOL_META, BOS_MONTHLY_PLANS, BOS_MONTH_NAMES } from '../data/bos2027Plan.js';

export const LPJ_SUMMARY_KEY = '__lpj_summary__';

export const buildShiftedItemKey = (originMonth, originItemKey) =>
  `shift__m${originMonth}__${originItemKey}`;

export const BOS_PERIOD_DEFINITIONS = {
  tahap1: {
    id: 'tahap1',
    storageKey: '__lpj_phase_1__',
    storageMonth: 6,
    shortLabel: 'Tahap I (Bulan 1-6)',
    title: 'TAHAP I (SEMESTER 1 : JANUARI - JUNI 2027)',
    monthRangeLabel: 'Januari s/d Juni 2027',
    months: [1, 2, 3, 4, 5, 6],
    fileSuffix: 'Tahap_1_Jan_Jun',
  },
  tahap2: {
    id: 'tahap2',
    storageKey: '__lpj_phase_2__',
    storageMonth: 12,
    shortLabel: 'Tahap II (Bulan 7-12)',
    title: 'TAHAP II (SEMESTER 2 : JULI - DESEMBER 2027)',
    monthRangeLabel: 'Juli s/d Desember 2027',
    months: [7, 8, 9, 10, 11, 12],
    fileSuffix: 'Tahap_2_Jul_Des',
  },
  tahunan: {
    id: 'tahunan',
    storageKey: '__lpj_annual__',
    storageMonth: 12,
    shortLabel: 'Tahunan (Full 1-12)',
    title: 'AKHIR TAHUN ANGGARAN 2027 (JANUARI - DESEMBER 2027)',
    monthRangeLabel: 'Januari s/d Desember 2027 (Full 1 Tahun)',
    months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    fileSuffix: 'Full_Tahun_2027',
  },
};

export function formatRupiah(num) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(num || 0));
}

function sanitizePdfText(str) {
  if (str == null) return '-';
  const cleaned = String(str)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '|')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .trim();
  return cleaned || '-';
}

function normalizeUploadUrl(url) {
  const s = String(url || '').trim();
  if (!s) return '';
  if (typeof window !== 'undefined' && s.includes('/uploads/')) {
    return s.replace(/^https?:\/\/[^/]+\/uploads\//, '/uploads/');
  }
  return s;
}

/**
 * Selesaikan daftar pos bulan berjalan beserta pos pindahan dari bulan sebelumnya & yang digeser ke bulan berikutnya.
 */
export function resolveMonthBosEntries(plan, recordsMap = {}) {
  if (!plan || !Array.isArray(plan.items)) {
    return { entries: [], plannedBudget: 0, shiftedOutBudget: 0, shiftedInBudget: 0, effectiveBudget: 0 };
  }

  let plannedBudget = 0;
  let shiftedOutBudget = 0;
  let shiftedInBudget = 0;

  const entries = plan.items.map((item) => {
    const rec = recordsMap[`${plan.monthNumber}-${item.key}`] || {};
    const targetMonth =
      rec.shiftedToMonth != null && rec.shiftedToMonth !== '' ? Number(rec.shiftedToMonth) : null;
    const isShiftedOut =
      targetMonth != null && Number.isInteger(targetMonth) && targetMonth > plan.monthNumber && targetMonth <= 12;

    const amt = Number(item.jumlah || 0);
    plannedBudget += amt;
    if (isShiftedOut) shiftedOutBudget += amt;

    return {
      item,
      storageItemKey: item.key,
      rec,
      isShiftedOut,
      isShiftedIn: false,
      originMonth: plan.monthNumber,
      originMonthName: plan.monthName,
      shiftedToMonth: isShiftedOut ? targetMonth : null,
      shiftedToMonthName: isShiftedOut ? BOS_MONTH_NAMES[targetMonth - 1] || `Bulan ${targetMonth}` : '',
      shiftedFromMonth: null,
      shiftedFromMonthName: '',
      originItemKey: item.key,
      shiftReason: isShiftedOut ? String(rec.shiftReason || '').trim() : '',
      effectiveBudget: isShiftedOut ? 0 : amt,
    };
  });

  // Tarik item yang digeser MASUK ke bulan ini dari bulan-bulan sebelumnya
  for (const otherPlan of BOS_MONTHLY_PLANS) {
    if (otherPlan.monthNumber >= plan.monthNumber) continue;
    for (const otherItem of otherPlan.items) {
      const originRec = recordsMap[`${otherPlan.monthNumber}-${otherItem.key}`];
      if (!originRec) continue;
      const targetMonth =
        originRec.shiftedToMonth != null && originRec.shiftedToMonth !== ''
          ? Number(originRec.shiftedToMonth)
          : null;
      if (targetMonth !== plan.monthNumber) continue;

      const targetStorageKey = buildShiftedItemKey(otherPlan.monthNumber, otherItem.key);
      const targetRec = recordsMap[`${plan.monthNumber}-${targetStorageKey}`] || {};
      const amt = Number(otherItem.jumlah || 0);
      shiftedInBudget += amt;

      entries.push({
        item: otherItem,
        storageItemKey: targetStorageKey,
        rec: targetRec,
        isShiftedOut: false,
        isShiftedIn: true,
        originMonth: otherPlan.monthNumber,
        originMonthName: otherPlan.monthName,
        shiftedToMonth: null,
        shiftedToMonthName: '',
        shiftedFromMonth: otherPlan.monthNumber,
        shiftedFromMonthName: otherPlan.monthName,
        originItemKey: otherItem.key,
        shiftReason: String(originRec.shiftReason || '').trim(),
        effectiveBudget: amt,
      });
    }
  }

  return {
    entries,
    plannedBudget,
    shiftedOutBudget,
    shiftedInBudget,
    effectiveBudget: plannedBudget - shiftedOutBudget + shiftedInBudget,
  };
}

/**
 * Hitung ringkasan kesiapan LPJ untuk satu bulan anggaran BOS (memperhitungkan pergeseran bulan).
 */
export function computeBosLpjSummary(plan, recordsMap = {}) {
  if (!plan || !Array.isArray(plan.items)) {
    return {
      totalItems: 0,
      activeItemsCount: 0,
      shiftedOutCount: 0,
      shiftedInCount: 0,
      completedItems: 0,
      itemsWithEvidence: 0,
      totalEvidenceCount: 0,
      plannedBudget: 0,
      shiftedOutBudget: 0,
      shiftedInBudget: 0,
      totalBudget: 0,
      totalRealized: 0,
      variance: 0,
      missingStatusKeys: [],
      missingEvidenceKeys: [],
      shiftedNotes: [],
      isReadyForOfficialLpj: false,
      rows: [],
    };
  }

  const resolved = resolveMonthBosEntries(plan, recordsMap);
  let activeItemsCount = 0;
  let shiftedOutCount = 0;
  let shiftedInCount = 0;
  let completedItems = 0;
  let itemsWithEvidence = 0;
  let totalEvidenceCount = 0;
  let totalRealized = 0;
  let shiftedMissingReason = 0;
  const missingStatusKeys = [];
  const missingEvidenceKeys = [];
  const shiftedNotes = [];

  const rows = resolved.entries.map((entry, idx) => {
    const { item, rec, storageItemKey, isShiftedOut, isShiftedIn } = entry;
    const checkedItems = Array.isArray(rec.checkedItems) ? rec.checkedItems : [];
    const customReports = Array.isArray(rec.customReports)
      ? rec.customReports.filter((s) => typeof s === 'string' && s.trim())
      : [];
    const evidenceFiles =
      Array.isArray(rec.evidenceFiles) && rec.evidenceFiles.length > 0
        ? rec.evidenceFiles
        : rec.evidenceUrl
        ? [{ id: 'ev-1', label: 'Bukti Lampiran', url: rec.evidenceUrl }]
        : [];

    if (isShiftedOut) {
      shiftedOutCount += 1;
      if (!entry.shiftReason) shiftedMissingReason += 1;
      shiftedNotes.push({
        type: 'out',
        kodeProgram: item.kodeProgram,
        kegiatan: item.kegiatan,
        fromMonthName: plan.monthName,
        toMonthName: entry.shiftedToMonthName,
        amount: Number(item.jumlah || 0),
        reason: entry.shiftReason,
      });

      return {
        no: idx + 1,
        ...entry,
        status: 'digeser',
        checkedItems: [],
        customReports: [],
        evidenceFiles: [],
        realizedAmount: 0,
        realizationDate: '',
        receiptNo: '',
        vendorName: '',
        rawPicName: String(rec.picName || '').trim(),
        picName: String(rec.picName || '').trim() || item.picRole,
        evidenceNote: entry.shiftReason,
        storageItemKey,
      };
    }

    activeItemsCount += 1;
    if (isShiftedIn) {
      shiftedInCount += 1;
      shiftedNotes.push({
        type: 'in',
        kodeProgram: item.kodeProgram,
        kegiatan: item.kegiatan,
        fromMonthName: entry.shiftedFromMonthName,
        toMonthName: plan.monthName,
        amount: Number(item.jumlah || 0),
        reason: entry.shiftReason,
      });
    }

    const status = rec.status || 'belum';
    const realizedAmount =
      rec.realizedAmount != null && rec.realizedAmount !== ''
        ? Number(rec.realizedAmount)
        : status === 'lengkap'
        ? Number(item.jumlah || 0)
        : 0;

    if (status === 'lengkap') completedItems += 1;
    else missingStatusKeys.push(storageItemKey);

    // Default wajib minimal 1 evidence per kegiatan aktif
    if (evidenceFiles.length >= 1) itemsWithEvidence += 1;
    else missingEvidenceKeys.push(storageItemKey);

    totalEvidenceCount += evidenceFiles.length;
    totalRealized += realizedAmount;

    return {
      no: idx + 1,
      ...entry,
      status,
      checkedItems,
      customReports,
      evidenceFiles,
      realizedAmount,
      realizationDate: rec.realizationDate || '',
      receiptNo: rec.receiptNo || '',
      vendorName: rec.vendorName || '',
      rawPicName: String(rec.picName || '').trim(),
      picName: String(rec.picName || '').trim() || item.picRole,
      evidenceNote: rec.evidenceNote || '',
      storageItemKey,
    };
  });

  const totalBudget = resolved.effectiveBudget;
  const variance = totalBudget - totalRealized;
  const isReadyForOfficialLpj =
    activeItemsCount > 0 &&
    shiftedMissingReason === 0 &&
    completedItems === activeItemsCount &&
    itemsWithEvidence === activeItemsCount;

  return {
    totalItems: activeItemsCount,
    activeItemsCount,
    shiftedOutCount,
    shiftedInCount,
    completedItems,
    itemsWithEvidence,
    totalEvidenceCount,
    plannedBudget: resolved.plannedBudget,
    shiftedOutBudget: resolved.shiftedOutBudget,
    shiftedInBudget: resolved.shiftedInBudget,
    totalBudget,
    totalRealized,
    variance,
    missingStatusKeys,
    missingEvidenceKeys,
    shiftedNotes,
    isReadyForOfficialLpj,
    rows,
  };
}

/**
 * Bangun draf ringkasan naratif penutup bulan otomatis dari seluruh item, bukti, & pergeseran jadwal.
 */
export function buildAutoLpjNarrative(plan, summary) {
  if (!plan || !summary) return '';
  const statusText = summary.isReadyForOfficialLpj
    ? 'seluruh pos belanja aktif telah terealisasi dan seluruh bukti SPJ/dokumentasi telah lengkap diverifikasi'
    : `${summary.completedItems} dari ${summary.totalItems} pos aktif berstatus lengkap dengan ${summary.itemsWithEvidence} pos memiliki minimal 1 lampiran bukti`;

  const periodicNames = summary.rows
    .filter((r) => !r.isShiftedOut && !r.item.isRoutine)
    .map((r) => r.item.uraian)
    .join('; ');

  const extraSentence = periodicNames
    ? ` Agenda khusus/pengadaan terealisasi bulan ini meliputi: ${periodicNames}.`
    : ' Bulan ini terdiri dari pos belanja rutin operasional wajib bulanan.';

  const shiftSentences = summary.shiftedNotes
    .map((s) =>
      s.type === 'out'
        ? `Pos "${s.kegiatan}" (${formatRupiah(s.amount)}) digeser ke bulan ${s.toMonthName} dengan alasan: ${s.reason || '-'}.`
        : `Pos pindahan dari ${s.fromMonthName} "${s.kegiatan}" (${formatRupiah(s.amount)}) dilaksanakan bulan ini (Alasan geser: ${s.reason || '-'}).`
    )
    .join(' ');

  return (
    `Realisasi dana BOSP Reguler bulan ${plan.label} pada ${BOS_SCHOOL_META.schoolName} ` +
    `(NPSN ${BOS_SCHOOL_META.npsn}) tercatat sebesar ${formatRupiah(summary.totalRealized)} ` +
    `dari pagu efektif bulan ini ${formatRupiah(summary.totalBudget)} (${statusText}, ` +
    `total ${summary.totalEvidenceCount} berkas foto/dokumen terlampir).${extraSentence}` +
    (shiftSentences ? ` Catatan Pergeseran: ${shiftSentences}` : '')
  );
}

async function defaultImageFetcher(url) {
  const target = normalizeUploadUrl(url);
  if (!target) return null;
  const res = await fetch(target, { credentials: 'same-origin' });
  if (!res.ok) return null;
  const blob = await res.blob();
  if (!blob.type || !blob.type.startsWith('image/')) return null;

  const dataUrl = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });

  // Pastikan orientasi EXIF tegak & ukuran PDF ringan via kanvas JPEG (maks. 1400 px)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = dataUrl;
    });
    const rawW = img.naturalWidth || 4;
    const rawH = img.naturalHeight || 3;
    const scale = Math.min(1, 1400 / Math.max(rawW, rawH));
    const cw = Math.max(1, Math.round(rawW * scale));
    const ch = Math.max(1, Math.round(rawH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    const jpegUrl = canvas.toDataURL('image/jpeg', 0.88);
    canvas.width = 0;
    canvas.height = 0;
    return { dataUrl: jpegUrl, format: 'JPEG', width: cw, height: ch };
  } catch {
    const format = blob.type.includes('png') ? 'PNG' : blob.type.includes('webp') ? 'WEBP' : 'JPEG';
    return { dataUrl, format, width: 4, height: 3 };
  }
}

function drawSchoolHeader(doc, pageWidth, subtitle) {
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text('YAYASAN NASHIRUS SUNNAH PERCUT', pageWidth / 2, 12, { align: 'center' });

  doc.setFontSize(14);
  doc.setTextColor(6, 95, 70);
  doc.text(BOS_SCHOOL_META.schoolName, pageWidth / 2, 17.5, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(`NPSN: ${BOS_SCHOOL_META.npsn} | ${BOS_SCHOOL_META.address}`),
    pageWidth / 2,
    22,
    { align: 'center' }
  );

  doc.setDrawColor(6, 95, 70);
  doc.setLineWidth(0.7);
  doc.line(14, 24.5, pageWidth - 14, 24.5);
  doc.setLineWidth(0.2);
  doc.line(14, 25.4, pageWidth - 14, 25.4);

  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(subtitle), pageWidth / 2, 31.5, { align: 'center' });
}

function formatTanggalIndonesia(isoStr, fallbackLabel) {
  if (!isoStr) return fallbackLabel;
  const m = String(isoStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoStr;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const monthName = months[Number(m[2]) - 1] || m[2];
  return `${Number(m[3])} ${monthName} ${m[1]}`;
}

function drawSignatoryBlock(doc, { pageWidth, cursorY, signDateLabel }) {
  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(`Percut Sei Tuan, ${sanitizePdfText(signDateLabel)}`, pageWidth - 18, cursorY, { align: 'right' });

  const y = cursorY + 5;
  const colPositions = [42, pageWidth / 2, pageWidth - 42];
  const signRoles = [
    ['Mengetahui,', 'Komite Sekolah', BOS_SCHOOL_META.signatories.committee, ''],
    ['Menyetujui,', 'Kepala Sekolah', BOS_SCHOOL_META.signatories.principal, 'NIP:'],
    ['Dilaporkan Oleh,', 'Bendahara Sekolah', BOS_SCHOOL_META.signatories.treasurer, 'NIP:'],
  ];

  signRoles.forEach(([line1, roleTitle, personName, nipLine], i) => {
    const cx = colPositions[i];
    doc.setFont('times', 'normal');
    doc.text(line1, cx, y, { align: 'center' });
    doc.setFont('times', 'bold');
    doc.text(roleTitle, cx, y + 4.5, { align: 'center' });
    doc.text(personName, cx, y + 23, { align: 'center' });
    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.3);
    doc.line(cx - 22, y + 24.2, cx + 22, y + 24.2);
    if (nipLine) {
      doc.setFont('times', 'normal');
      doc.setFontSize(8);
      doc.text(nipLine, cx, y + 28, { align: 'center' });
      doc.setFontSize(9);
    }
  });
  return y + 32;
}

async function renderEvidenceAttachmentPages(doc, { pageWidth, headerTitle, attachments, imageFetcher }) {
  if (!attachments || attachments.length === 0) return;
  const fetcher = imageFetcher || defaultImageFetcher;
  for (let i = 0; i < attachments.length; i += 2) {
    doc.addPage('a4', 'portrait');
    drawSchoolHeader(doc, pageWidth, headerTitle);

    const pair = attachments.slice(i, i + 2);
    for (let slot = 0; slot < pair.length; slot++) {
      const att = pair[slot];
      const cardTop = 36 + slot * 124;
      const cardW = pageWidth - 28;
      const cardH = 118;

      doc.setDrawColor(203, 213, 225);
      doc.setFillColor(252, 252, 253);
      doc.roundedRect(14, cardTop, cardW, cardH, 2.5, 2.5, 'FD');

      doc.setFont('times', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(6, 95, 70);
      doc.text(
        sanitizePdfText(
          `${att.monthLabel ? `[${att.monthLabel}] ` : ''}Pos #${att.posNo} (${att.kodeProgram}) | ${att.label}`
        ),
        18,
        cardTop + 6
      );

      doc.setFont('times', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(51, 65, 85);
      doc.text(
        sanitizePdfText(
          `${att.kegiatan} | PIC: ${att.picName}${att.receiptNo ? ` | No: ${att.receiptNo}` : ''}${
            att.realizationDate ? ` | Tgl: ${att.realizationDate}` : ''
          }`
        ),
        18,
        cardTop + 10.5,
        { maxWidth: cardW - 8 }
      );

      // Tampilkan tautan aktif (clickable link) untuk setiap bukti (foto R2 / Google Drive / PDF)
      const safeLinkText = sanitizePdfText(att.url);
      const displayLink =
        safeLinkText.length > 88 ? `${safeLinkText.slice(0, 85)}...` : safeLinkText;
      doc.setFont('times', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(3, 105, 161);
      if (typeof doc.textWithLink === 'function' && /^https?:\/\//i.test(att.url)) {
        doc.textWithLink(`Link: ${displayLink}`, 18, cardTop + 15, { url: att.url });
      } else {
        doc.text(`Link: ${displayLink}`, 18, cardTop + 15, { maxWidth: cardW - 8 });
      }

      let embedded = null;
      try {
        embedded = await fetcher(att.url);
      } catch {
        embedded = null;
      }

      const imgAreaX = 18;
      const imgAreaY = cardTop + 18.5;
      const imgAreaW = cardW - 8;
      const imgAreaH = cardH - 23.5;

      if (embedded && embedded.dataUrl) {
        const ratio = Math.min(imgAreaW / Math.max(1, embedded.width), imgAreaH / Math.max(1, embedded.height));
        const drawW = embedded.width * ratio;
        const drawH = embedded.height * ratio;
        const dx = imgAreaX + (imgAreaW - drawW) / 2;
        const dy = imgAreaY + (imgAreaH - drawH) / 2;
        doc.addImage(embedded.dataUrl, embedded.format || 'JPEG', dx, dy, drawW, drawH, undefined, 'FAST');
      } else {
        doc.setFillColor(241, 245, 249);
        doc.rect(imgAreaX, imgAreaY, imgAreaW, imgAreaH, 'F');
        doc.setFont('times', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text(
          'Dokumen / Tautan Eksternal (Klik tautan biru di bawah untuk membuka):',
          imgAreaX + imgAreaW / 2,
          imgAreaY + imgAreaH / 2 - 7,
          { align: 'center', maxWidth: imgAreaW - 14 }
        );
        doc.setFont('times', 'normal');
        doc.setFontSize(8.2);
        doc.setTextColor(3, 105, 161);
        if (typeof doc.textWithLink === 'function' && /^https?:\/\//i.test(att.url)) {
          doc.textWithLink(displayLink, imgAreaX + 8, imgAreaY + imgAreaH / 2 + 1, {
            url: att.url,
          });
        } else {
          doc.text(displayLink, imgAreaX + imgAreaW / 2, imgAreaY + imgAreaH / 2 + 1, {
            align: 'center',
            maxWidth: imgAreaW - 14,
          });
        }
      }
    }
  }
}

function finalizePageFooters(doc, { pageWidth, pageHeight, footerLeftText, skipCoverPage = false }) {
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    if (skipCoverPage && p === 1) continue;
    doc.setPage(p);
    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(footerLeftText), 14, pageHeight - 6);
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - 14, pageHeight - 6, { align: 'right' });
  }
}

/**
 * Hasilkan PDF Laporan Pertanggungjawaban (LPJ) Realisasi BOSP Reguler Bulanan lengkap:
 * Halaman 1: Kop Resmi, Ringkasan Keuangan, Tabel Realisasi Pos, Narasi Penutup & Pengesahan 3 Pihak
 * Halaman 2+: Rincian Verifikasi Checklist SPJ per Pos
 * Halaman Akhir: Lampiran Foto/Bukti Dukung R2 per Pos Belanja
 */
export async function generateBosLpjPdf({
  plan,
  recordsMap = {},
  monthSummary = {},
  isDraft = false,
  imageFetcher = null,
  saveFile = true,
}) {
  if (!plan) throw new Error('Data bulan RKAS BOS tidak ditemukan.');

  const summary = computeBosLpjSummary(plan, recordsMap);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // ==================== HALAMAN 1: RINGKASAN & PENGESAHAN LPJ ====================
  drawSchoolHeader(
    doc,
    pageWidth,
    isDraft
      ? `DRAFT LPJ REALISASI BOSP REGULER - BULAN ${plan.label.toUpperCase()}`
      : `LAPORAN PERTANGGUNGJAWABAN (LPJ) BOSP REGULER - ${plan.label.toUpperCase()}`
  );

  // Strip status verifikasi
  doc.setFillColor(isDraft ? 254 : 236, isDraft ? 243 : 253, isDraft ? 199 : 245);
  doc.setDrawColor(isDraft ? 217 : 16, isDraft ? 119 : 185, isDraft ? 6 : 129);
  doc.roundedRect(14, 34.5, pageWidth - 28, 17, 2, 2, 'FD');

  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Sumber Dana : ${BOS_SCHOOL_META.fundingSource} TA ${BOS_SCHOOL_META.fiscalYear}`, 17, 40);
  doc.text(`Pagu Bulan  : ${formatRupiah(summary.totalBudget)}`, 17, 45);
  doc.text(`Realisasi   : ${formatRupiah(summary.totalRealized)}`, 17, 50);

  doc.text(
    `Kelengkapan Pos : ${summary.completedItems}/${summary.totalItems} Pos Lengkap`,
    110,
    40
  );
  doc.text(
    `Lampiran Bukti  : ${summary.totalEvidenceCount} Berkas/Foto (${summary.itemsWithEvidence}/${summary.totalItems} Pos)`,
    110,
    45
  );
  doc.text(
    `Sisa/Selisih    : ${formatRupiah(summary.variance)}`,
    110,
    50
  );

  // Tabel Rangkuman Realisasi per Pos Belanja (termasuk status Digeser & Pindahan)
  const tableRows = summary.rows.map((r) => {
    if (r.isShiftedOut) {
      return [
        String(r.no),
        `${r.item.kodeProgram}\n${r.item.kodeRekening}`,
        sanitizePdfText(
          `[DIGESER KE ${r.shiftedToMonthName.toUpperCase()}] ${r.item.kegiatan}\nAlasan Wajib: ${r.shiftReason || '-'}`
        ),
        '-',
        sanitizePdfText(r.picName),
        formatRupiah(0),
        formatRupiah(0),
        `Digeser\n-> ${r.shiftedToMonthName.slice(0, 3)}`,
      ];
    }

    const prefixLabel = r.isShiftedIn
      ? `[PINDAHAN DARI ${r.shiftedFromMonthName.toUpperCase()}] `
      : '';
    const shiftReasonLine = r.isShiftedIn && r.shiftReason ? `\nCatatan Geser: ${r.shiftReason}` : '';

    return [
      String(r.no),
      `${r.item.kodeProgram}\n${r.item.kodeRekening}`,
      sanitizePdfText(`${prefixLabel}${r.item.kegiatan}\n(${r.item.uraian})${shiftReasonLine}`),
      sanitizePdfText(
        [r.realizationDate || '-', r.receiptNo ? `No: ${r.receiptNo}` : '']
          .filter(Boolean)
          .join('\n')
      ),
      sanitizePdfText(r.rawPicName || r.vendorName || r.picName),
      formatRupiah(r.effectiveBudget),
      formatRupiah(r.realizedAmount),
      `${r.status === 'lengkap' ? 'Lengkap' : r.status === 'proses' ? 'Proses' : 'Belum'}\n(${r.evidenceFiles.length} bukti)`,
    ];
  });

  autoTable(doc, {
    startY: 54,
    margin: { left: 14, right: 14, top: 36 },
    head: [
      ['No', 'Kode Prog / Rek', 'Uraian Kegiatan & Barang/Jasa', 'Tgl & No. Bukti', 'Penerima / PIC', 'Pagu (Rp)', 'Realisasi (Rp)', 'SPJ'],
    ],
    body: tableRows,
    foot: [
      [
        '',
        '',
        'TOTAL REALISASI BULAN ' + plan.monthName.toUpperCase(),
        '',
        '',
        formatRupiah(summary.totalBudget),
        formatRupiah(summary.totalRealized),
        `${summary.completedItems}/${summary.totalItems}`,
      ],
    ],
    showFoot: 'lastPage',
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawSchoolHeader(
          doc,
          pageWidth,
          `${isDraft ? 'DRAFT ' : ''}REKAPITULASI REALISASI BOSP REGULER - ${plan.label.toUpperCase()} (LANJUTAN)`
        );
      }
    },
    theme: 'grid',
    styles: {
      font: 'times',
      fontSize: 7.5,
      cellPadding: 1.8,
      textColor: [30, 41, 59],
      valign: 'top',
    },
    headStyles: {
      fillColor: [6, 95, 70],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    footStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 7, halign: 'center' },
      1: { cellWidth: 25 },
      2: { cellWidth: 50 },
      3: { cellWidth: 24 },
      4: { cellWidth: 24 },
      5: { cellWidth: 20, halign: 'right' },
      6: { cellWidth: 20, halign: 'right' },
      7: { cellWidth: 12, halign: 'center' },
    },
  });

  let cursorY = (doc.lastAutoTable?.finalY || 130) + 4;

  // Ringkasan per Standar Nasional Pendidikan (hanya hitung pos aktif bulan ini)
  const byStandar = {};
  summary.rows
    .filter((r) => !r.isShiftedOut)
    .forEach((r) => {
      const key = r.item.standar || 'Lainnya';
      if (!byStandar[key]) byStandar[key] = { pagu: 0, real: 0 };
      byStandar[key].pagu += Number(r.effectiveBudget || 0);
      byStandar[key].real += Number(r.realizedAmount || 0);
    });
  const standarSummaryText = sanitizePdfText(
    'Rekap per Standar: ' +
      Object.entries(byStandar)
        .map(([std, vals]) => `${std} (${formatRupiah(vals.real)} / ${formatRupiah(vals.pagu)})`)
        .join(' | ')
  );
  doc.setFont('times', 'italic');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  const splitStandar = doc.splitTextToSize(standarSummaryText, pageWidth - 28);
  const standarH = splitStandar.length * 3.6 + 2;
  if (cursorY + standarH > pageHeight - 16) {
    doc.addPage('a4', 'portrait');
    drawSchoolHeader(doc, pageWidth, `PENGESAHAN LPJ BOSP REGULER - ${plan.label.toUpperCase()}`);
    cursorY = 36;
  }
  doc.setFont('times', 'italic');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  doc.text(splitStandar, 14, cursorY);
  cursorY += standarH + 3;

  // Catatan Narasi Penutup Bulan (+ Catatan Pergeseran Wajib bila ada)
  const shiftSummaryAddon =
    summary.shiftedNotes.length > 0 && monthSummary?.evidenceNote
      ? `\n\nCatatan Pergeseran Program: ` +
        summary.shiftedNotes
          .map((s) =>
            s.type === 'out'
              ? `${s.kegiatan} digeser ke ${s.toMonthName} (Alasan: ${s.reason})`
              : `${s.kegiatan} pindahan dari ${s.fromMonthName} (Alasan: ${s.reason})`
          )
          .join('; ')
      : '';
  const narrativeText = sanitizePdfText(
    (monthSummary?.evidenceNote || buildAutoLpjNarrative(plan, summary)) + shiftSummaryAddon
  );
  doc.setFont('times', 'normal');
  doc.setFontSize(8.5);
  const splitNarrative = doc.splitTextToSize(narrativeText, pageWidth - 36);
  const boxHeight = Math.max(16, splitNarrative.length * 4 + 8);

  if (cursorY + boxHeight + 48 > pageHeight - 14) {
    doc.addPage('a4', 'portrait');
    drawSchoolHeader(doc, pageWidth, `PENGESAHAN LPJ BOSP REGULER - ${plan.label.toUpperCase()}`);
    cursorY = 36;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, cursorY, pageWidth - 28, boxHeight, 2, 2, 'FD');
  doc.setFont('times', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(6, 95, 70);
  doc.text('RINGKASAN & CATATAN PELAKSANAAN BULANAN:', 17, cursorY + 5);
  doc.setFont('times', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(splitNarrative, 17, cursorY + 10);

  cursorY += boxHeight + 8;

  // Blok Pengesahan Resmi 3 Pihak
  const signDateLabel = formatTanggalIndonesia(
    monthSummary?.realizationDate,
    `Akhir Bulan ${plan.label}`
  );
  drawSignatoryBlock(doc, { pageWidth, cursorY, signDateLabel });

  // ==================== HALAMAN 2: RINCIAN CHECKLIST BERKAS & KETERANGAN GURU ====================
  const checklistStartPage = doc.getNumberOfPages() + 1;
  doc.addPage('a4', 'portrait');
  drawSchoolHeader(
    doc,
    pageWidth,
    `RINCIAN VERIFIKASI CHECKLIST SPJ & KETERANGAN - ${plan.label.toUpperCase()}`
  );

  const checklistRows = summary.rows.map((r) => {
    if (r.isShiftedOut) {
      return [
        String(r.no),
        sanitizePdfText(`${r.item.kegiatan}\n(${r.item.kodeProgram})`),
        sanitizePdfText(`[DIGESER KE BULAN ${r.shiftedToMonthName.toUpperCase()}]\nPelaksanaan & SPJ dialihkan ke bulan tujuan.`),
        sanitizePdfText(`Alasan Wajib Penggeseran:\n${r.shiftReason || '-'}\nPIC: ${r.picName}`),
      ];
    }

    const allReports = [...(r.item.requiredReports || []), ...(r.customReports || [])];
    const checkedReports = allReports.filter((_, idx) => r.checkedItems.includes(idx));
    const checksText =
      checkedReports.length > 0
        ? checkedReports.map((req) => `[V] ${req}`).join('\n')
        : '-';
    const metaLines = [
      r.isShiftedIn ? `[PINDAHAN DARI ${r.shiftedFromMonthName.toUpperCase()}]` : '',
      r.isShiftedIn && r.shiftReason ? `Alasan Geser: ${r.shiftReason}` : '',
      `PIC: ${r.picName}`,
      r.vendorName ? `Penerima/Toko: ${r.vendorName}` : '',
      r.receiptNo ? `No. Kwitansi: ${r.receiptNo}` : '',
      r.realizationDate ? `Tgl Transaksi: ${r.realizationDate}` : '',
      r.evidenceNote ? `Ket: ${r.evidenceNote}` : '',
      r.evidenceFiles.length > 0
        ? `Bukti (${r.evidenceFiles.length}):\n` +
          r.evidenceFiles.map((f) => `- ${f.label}: ${f.url}`).join('\n')
        : 'Bukti: Belum ada',
    ]
      .filter(Boolean)
      .join('\n');

    return [
      String(r.no),
      sanitizePdfText(`${r.item.kegiatan}\n(${r.item.kodeProgram})`),
      sanitizePdfText(checksText),
      sanitizePdfText(metaLines),
    ];
  });

  autoTable(doc, {
    startY: 36,
    margin: { left: 14, right: 14, top: 36 },
    head: [['No', 'Pos Kegiatan', 'Checklist Kelengkapan Berkas Wajib', 'Keterangan Pelaksana & Bukti']],
    body: checklistRows,
    didDrawPage: (data) => {
      if (data.pageNumber > checklistStartPage) {
        drawSchoolHeader(
          doc,
          pageWidth,
          `RINCIAN VERIFIKASI CHECKLIST SPJ - ${plan.label.toUpperCase()} (LANJUTAN)`
        );
      }
    },
    theme: 'grid',
    styles: {
      font: 'times',
      fontSize: 7.5,
      cellPadding: 2,
      textColor: [30, 41, 59],
      valign: 'top',
    },
    headStyles: {
      fillColor: [6, 95, 70],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 42 },
      2: { cellWidth: 74 },
      3: { cellWidth: 58 },
    },
  });

  // ==================== HALAMAN LAMPIRAN BUKTI FOTO/DOKUMEN ====================
  const allAttachments = [];
  summary.rows.forEach((r) => {
    r.evidenceFiles.forEach((ef, idx) => {
      if (ef?.url) {
        allAttachments.push({
          posNo: r.no,
          kodeProgram: r.item.kodeProgram,
          kegiatan: r.item.kegiatan,
          picName: r.picName,
          receiptNo: r.receiptNo,
          realizationDate: r.realizationDate,
          label: ef.label || `Bukti ${idx + 1}`,
          url: ef.url,
        });
      }
    });
  });

  await renderEvidenceAttachmentPages(doc, {
    pageWidth,
    headerTitle: `LAMPIRAN BUKTI DOKUMENTASI & SPJ - ${plan.label.toUpperCase()}`,
    attachments: allAttachments,
    imageFetcher,
  });

  finalizePageFooters(doc, {
    pageWidth,
    pageHeight,
    footerLeftText: `LPJ BOSP Reguler ${BOS_SCHOOL_META.schoolName} | Bulan ${plan.label} (${isDraft ? 'DRAFT' : 'FINAL'})`,
  });

  if (saveFile) {
    const prefix = isDraft ? 'DRAFT_LPJ' : 'LPJ';
    doc.save(`${prefix}_BOSP_${BOS_SCHOOL_META.fiscalYear}_Bulan_${plan.monthKey}_${plan.monthName}.pdf`);
  }

  return doc;
}

/**
 * Hitung rekapitulasi menyeluruh per Fase (Tahap I: Bulan 1-6, Tahap II: Bulan 7-12)
 * maupun Tahunan Penuh (Bulan 1-12).
 */
export function computeBosPeriodSummary(periodId, recordsMap = {}) {
  const def = BOS_PERIOD_DEFINITIONS[periodId] || BOS_PERIOD_DEFINITIONS.tahap1;
  const monthPlans = BOS_MONTHLY_PLANS.filter((p) => def.months.includes(p.monthNumber));

  let totalBudget = 0;
  let totalRealized = 0;
  let totalItems = 0;
  let completedItems = 0;
  let itemsWithEvidence = 0;
  let totalEvidenceCount = 0;
  let completedMonths = 0;

  const byStandar = {};
  const assetAndBookRows = [];
  const flatRows = [];
  const shiftedLog = [];

  const monthSummaries = monthPlans.map((plan) => {
    const mSum = computeBosLpjSummary(plan, recordsMap);
    const closingRec = recordsMap[`${plan.monthNumber}-${LPJ_SUMMARY_KEY}`] || {};

    totalBudget += mSum.totalBudget;
    totalRealized += mSum.totalRealized;
    totalItems += mSum.totalItems;
    completedItems += mSum.completedItems;
    itemsWithEvidence += mSum.itemsWithEvidence;
    totalEvidenceCount += mSum.totalEvidenceCount;
    if (mSum.isReadyForOfficialLpj) completedMonths += 1;

    mSum.rows.forEach((r) => {
      flatRows.push({
        monthNumber: plan.monthNumber,
        monthName: plan.monthName,
        monthLabel: plan.label,
        ...r,
      });

      if (r.isShiftedOut) {
        shiftedLog.push({
          kodeProgram: r.item.kodeProgram,
          kegiatan: r.item.kegiatan,
          uraian: r.item.uraian,
          fromMonth: plan.monthName,
          toMonth: r.shiftedToMonthName,
          amount: Number(r.item.jumlah || 0),
          reason: r.shiftReason,
        });
        return; // Jangan dobel hitung pagu/standar/aset di bulan asal
      }

      if (r.isShiftedIn && !def.months.includes(r.shiftedFromMonth)) {
        shiftedLog.push({
          kodeProgram: r.item.kodeProgram,
          kegiatan: r.item.kegiatan,
          uraian: r.item.uraian,
          fromMonth: r.shiftedFromMonthName,
          toMonth: plan.monthName,
          amount: Number(r.item.jumlah || 0),
          reason: r.shiftReason,
        });
      }

      const std = r.item.standar || 'Lainnya';
      if (!byStandar[std]) byStandar[std] = { standar: std, pagu: 0, realized: 0, count: 0 };
      byStandar[std].pagu += Number(r.effectiveBudget || 0);
      byStandar[std].realized += Number(r.realizedAmount || 0);
      byStandar[std].count += 1;

      const isModalOrBook =
        String(r.item.kodeRekening || '').startsWith('5.2.02.') ||
        String(r.item.kodeRekening || '').startsWith('5.2.05.01.') ||
        String(r.item.kodeProgram || '').startsWith('05.09.');
      if (isModalOrBook) {
        assetAndBookRows.push({
          monthName: r.isShiftedIn ? `${r.shiftedFromMonthName} -> ${plan.monthName}` : plan.monthName,
          ...r,
        });
      }
    });

    return {
      plan,
      summary: mSum,
      closingNote: closingRec.evidenceNote || buildAutoLpjNarrative(plan, mSum),
      closingDate: closingRec.realizationDate || '',
    };
  });

  const variance = totalBudget - totalRealized;
  const absorptionPct = totalBudget > 0 ? Math.round((totalRealized / totalBudget) * 1000) / 10 : 0;
  const isReadyForOfficialLpj =
    monthPlans.length > 0 && completedMonths === monthPlans.length && totalItems > 0;

  return {
    definition: def,
    monthSummaries,
    standarList: Object.values(byStandar),
    assetAndBookRows,
    flatRows,
    shiftedLog,
    totalMonths: monthPlans.length,
    completedMonths,
    totalItems,
    completedItems,
    itemsWithEvidence,
    totalEvidenceCount,
    totalBudget,
    totalRealized,
    variance,
    absorptionPct,
    isReadyForOfficialLpj,
  };
}

export function buildAutoPeriodNarrative(periodSummary) {
  if (!periodSummary) return '';
  const {
    definition,
    totalBudget,
    totalRealized,
    absorptionPct,
    completedMonths,
    totalMonths,
    totalItems,
    completedItems,
    totalEvidenceCount,
    assetAndBookRows,
    shiftedLog = [],
  } = periodSummary;
  const assetText =
    assetAndBookRows.length > 0
      ? ` Dalam periode ini juga terlaksana pengadaan aset/buku strategis sebanyak ${assetAndBookRows.length} pos (${assetAndBookRows.map((a) => `${a.item.uraian} [${a.monthName}]`).slice(0, 4).join(', ')}${assetAndBookRows.length > 4 ? ', dll.' : ''}).`
      : '';

  const shiftText =
    shiftedLog.length > 0
      ? ` Tercatat ${shiftedLog.length} pergeseran jadwal kegiatan ke bulan berikutnya (${shiftedLog
          .map((s) => `${s.kegiatan}: ${s.fromMonth} -> ${s.toMonth} [${s.reason}]`)
          .join('; ')}).`
      : '';

  return (
    `Secara keseluruhan pada ${definition.title}, ${BOS_SCHOOL_META.schoolName} (NPSN ${BOS_SCHOOL_META.npsn}) ` +
    `merealisasikan dana ${BOS_SCHOOL_META.fundingSource} sebesar ${formatRupiah(totalRealized)} dari pagu periode ` +
    `${formatRupiah(totalBudget)} (serapan ${absorptionPct}%). Tercatat ${completedMonths} dari ${totalMonths} bulan ` +
    `dan ${completedItems} dari ${totalItems} pos kegiatan aktif telah lengkap dengan total ${totalEvidenceCount} lampiran bukti SPJ.${assetText}${shiftText} ` +
    `Seluruh penggunaan dana dikelola secara transparan, akuntabel, dan terdokumentasi sesuai RKAS Tahun Anggaran ${BOS_SCHOOL_META.fiscalYear}.`
  );
}

/**
 * Hasilkan Dokumen LPJ Resmi Lengkap (Struktur Bab per Bab) untuk:
 * - Tahap I (Bulan 1-6)
 * - Tahap II (Bulan 7-12)
 * - Tahunan Full (Bulan 1-12)
 */
export async function generateBosPeriodLpjPdf({
  periodId = 'tahap1',
  recordsMap = {},
  periodMeta = {},
  isDraft = false,
  includeAttachmentImages = true,
  imageFetcher = null,
  saveFile = true,
}) {
  const periodSum = computeBosPeriodSummary(periodId, recordsMap);
  const { definition: def } = periodSum;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const nomorSurat = sanitizePdfText(
    periodMeta.receiptNo || `.../LPJ-BOSP/SDIIS/${def.id.toUpperCase()}/${BOS_SCHOOL_META.fiscalYear}`
  );
  const signDateLabel = formatTanggalIndonesia(
    periodMeta.realizationDate,
    `Akhir Periode ${def.monthRangeLabel}`
  );

  // ==================== HALAMAN 1: SAMPUL RESMI (COVER LPJ) ====================
  doc.setDrawColor(6, 95, 70);
  doc.setLineWidth(1.2);
  doc.rect(12, 12, pageWidth - 24, pageHeight - 24);
  doc.setLineWidth(0.35);
  doc.rect(14.5, 14.5, pageWidth - 29, pageHeight - 29);

  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text('YAYASAN NASHIRUS SUNNAH PERCUT', pageWidth / 2, 34, { align: 'center' });

  doc.setFontSize(18);
  doc.setTextColor(6, 95, 70);
  doc.text(BOS_SCHOOL_META.schoolName, pageWidth / 2, 43, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`NPSN : ${BOS_SCHOOL_META.npsn}`, pageWidth / 2, 50, { align: 'center' });
  doc.text(sanitizePdfText(BOS_SCHOOL_META.address), pageWidth / 2, 55.5, { align: 'center' });

  let logoYEnd = 68;
  try {
    const fetcher = imageFetcher || defaultImageFetcher;
    const logoImg = await fetcher('/avatars/logo.png');
    if (logoImg && logoImg.dataUrl) {
      doc.addImage(logoImg.dataUrl, logoImg.format || 'JPEG', pageWidth / 2 - 17, 66, 34, 34, undefined, 'FAST');
      logoYEnd = 108;
    }
  } catch {
    logoYEnd = 74;
  }

  doc.setFillColor(6, 95, 70);
  doc.roundedRect(22, logoYEnd + 4, pageWidth - 44, 32, 3, 3, 'F');
  doc.setFont('times', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(
    isDraft ? 'DRAFT LAPORAN PERTANGGUNGJAWABAN (LPJ)' : 'LAPORAN PERTANGGUNGJAWABAN (LPJ)',
    pageWidth / 2,
    logoYEnd + 15,
    { align: 'center' }
  );
  doc.setFontSize(11.5);
  doc.text(
    sanitizePdfText(`REALISASI DANA ${BOS_SCHOOL_META.fundingSource.toUpperCase()} - ${def.title}`),
    pageWidth / 2,
    logoYEnd + 24,
    { align: 'center', maxWidth: pageWidth - 52 }
  );

  const metaBoxTop = logoYEnd + 46;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(24, metaBoxTop, pageWidth - 48, 56, 2.5, 2.5, 'FD');
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  const coverDetails = [
    ['Nomor Dokumen / Surat', `: ${nomorSurat}`],
    ['Periode Pelaporan', `: ${def.monthRangeLabel} (${periodSum.totalMonths} Bulan)`],
    ['Pagu Anggaran Periode', `: ${formatRupiah(periodSum.totalBudget)}`],
    ['Realisasi Terlaporkan', `: ${formatRupiah(periodSum.totalRealized)} (${periodSum.absorptionPct}%)`],
    ['Kesiapan SPJ & Bukti', `: ${periodSum.completedItems}/${periodSum.totalItems} Pos Lengkap | ${periodSum.totalEvidenceCount} Berkas Bukti`],
    ['Status Dokumen', `: ${isDraft ? 'DRAFT (BELUM FINAL)' : 'FINAL - SIAP LAPOR & VERIFIKASI'}`],
  ];
  coverDetails.forEach(([lbl, val], idx) => {
    const ry = metaBoxTop + 9 + idx * 8;
    doc.setFont('times', 'bold');
    doc.text(lbl, 30, ry);
    doc.setFont('times', 'normal');
    doc.text(sanitizePdfText(val), 82, ry);
  });

  doc.setFont('times', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(6, 95, 70);
  doc.text('TIM PENGELOLA BOSP REGULER SEKOLAH', pageWidth / 2, 235, { align: 'center' });
  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(`Kepala Sekolah: ${BOS_SCHOOL_META.signatories.principal}`, pageWidth / 2, 242, { align: 'center' });
  doc.text(`Bendahara Sekolah: ${BOS_SCHOOL_META.signatories.treasurer}`, pageWidth / 2, 247.5, { align: 'center' });
  doc.text(`Komite Sekolah: ${BOS_SCHOOL_META.signatories.committee}`, pageWidth / 2, 253, { align: 'center' });

  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.text(`TAHUN ANGGARAN ${BOS_SCHOOL_META.fiscalYear}`, pageWidth / 2, 268, { align: 'center' });

  // ==================== HALAMAN 2: BAB I - PENDAHULUAN & REKAP PER BULAN ====================
  doc.addPage('a4', 'portrait');
  drawSchoolHeader(doc, pageWidth, `BAB I : PENDAHULUAN & REKAPITULASI BKU - ${def.shortLabel.toUpperCase()}`);

  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(6, 95, 70);
  doc.text('A. Latar Belakang & Tujuan Pelaporan', 14, 41);

  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  const introText = sanitizePdfText(
    `Laporan Pertanggungjawaban (LPJ) ini disusun sebagai bentuk akuntabilitas pengelolaan dana ${BOS_SCHOOL_META.fundingSource} ` +
      `pada ${BOS_SCHOOL_META.schoolName} (NPSN ${BOS_SCHOOL_META.npsn}) untuk periode ${def.monthRangeLabel} ` +
      `Tahun Anggaran ${BOS_SCHOOL_META.fiscalYear}. Seluruh penerimaan dan pengeluaran mengacu pada Rincian Kertas Kerja Bulanan (RKAS) ` +
      `dengan pagu tahunan sebesar ${formatRupiah(BOS_SCHOOL_META.totalBudget)} dan pagu periode ini sebesar ${formatRupiah(periodSum.totalBudget)}.`
  );
  const splitIntro = doc.splitTextToSize(introText, pageWidth - 28);
  doc.text(splitIntro, 14, 46.5);

  const secBY = 46.5 + splitIntro.length * 4.2 + 4;
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(6, 95, 70);
  doc.text('B. Ringkasan Arus Kas (BKU) & Rekapitulasi Per Bulan', 14, secBY);

  const monthlyTableBody = periodSum.monthSummaries.map((ms) => [
    ms.plan.monthName,
    String(ms.summary.totalItems),
    formatRupiah(ms.summary.totalBudget),
    formatRupiah(ms.summary.totalRealized),
    formatRupiah(ms.summary.variance),
    `${ms.summary.completedItems}/${ms.summary.totalItems}`,
    `${ms.summary.totalEvidenceCount} file`,
    ms.summary.isReadyForOfficialLpj ? 'LENGKAP' : 'PROSES',
  ]);

  autoTable(doc, {
    startY: secBY + 3,
    margin: { left: 14, right: 14, top: 36 },
    head: [['Bulan', 'Jml Pos', 'Pagu Rencana', 'Realisasi', 'Selisih/Sisa', 'Pos Siap', 'Bukti', 'Status']],
    body: monthlyTableBody,
    foot: [
      [
        `TOTAL (${periodSum.totalMonths} Bulan)`,
        String(periodSum.totalItems),
        formatRupiah(periodSum.totalBudget),
        formatRupiah(periodSum.totalRealized),
        formatRupiah(periodSum.variance),
        `${periodSum.completedItems}/${periodSum.totalItems}`,
        `${periodSum.totalEvidenceCount} file`,
        periodSum.isReadyForOfficialLpj ? 'FINAL' : 'DRAFT',
      ],
    ],
    showFoot: 'lastPage',
    theme: 'grid',
    styles: { font: 'times', fontSize: 8, cellPadding: 2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [6, 95, 70], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: 'bold' },
      1: { cellWidth: 14, halign: 'center' },
      2: { cellWidth: 28, halign: 'right' },
      3: { cellWidth: 28, halign: 'right' },
      4: { cellWidth: 26, halign: 'right' },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 20, halign: 'center' },
      7: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
    },
  });

  // ==================== HALAMAN 3: BAB II - REKAP STANDAR & ASET/BUKU ====================
  doc.addPage('a4', 'portrait');
  drawSchoolHeader(doc, pageWidth, `BAB II : REKAPITULASI PER STANDAR & ASET/BUKU - ${def.shortLabel.toUpperCase()}`);

  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(6, 95, 70);
  doc.text('A. Rekapitulasi Realisasi Berdasarkan Standar Nasional Pendidikan', 14, 41);

  autoTable(doc, {
    startY: 44,
    margin: { left: 14, right: 14, top: 36 },
    head: [['Standar Pendidikan', 'Jml Item', 'Pagu Periode (Rp)', 'Realisasi (Rp)', 'Sisa (Rp)', 'Serapan']],
    body: periodSum.standarList.map((st) => {
      const sisa = st.pagu - st.realized;
      const pct = st.pagu > 0 ? Math.round((st.realized / st.pagu) * 1000) / 10 : 0;
      return [
        sanitizePdfText(st.standar),
        String(st.count),
        formatRupiah(st.pagu),
        formatRupiah(st.realized),
        formatRupiah(sisa),
        `${pct}%`,
      ];
    }),
    foot: [
      [
        'TOTAL SELURUH STANDAR',
        String(periodSum.totalItems),
        formatRupiah(periodSum.totalBudget),
        formatRupiah(periodSum.totalRealized),
        formatRupiah(periodSum.variance),
        `${periodSum.absorptionPct}%`,
      ],
    ],
    showFoot: 'lastPage',
    theme: 'grid',
    styles: { font: 'times', fontSize: 8.2, cellPadding: 2.2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [6, 95, 70], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 32, halign: 'right' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 26, halign: 'right' },
      5: { cellWidth: 18, halign: 'center' },
    },
  });

  const assetY = (doc.lastAutoTable?.finalY || 110) + 8;
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(6, 95, 70);
  doc.text('B. Daftar Pengadaan Barang Modal/Aset & Buku Perpustakaan (KIB)', 14, assetY);

  if (periodSum.assetAndBookRows.length === 0) {
    doc.setFont('times', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Tidak ada belanja modal aset/buku pada periode ini.', 14, assetY + 6);
  } else {
    autoTable(doc, {
      startY: assetY + 3,
      margin: { left: 14, right: 14, top: 36 },
      head: [['Bulan', 'Kode Rek', 'Nama Barang / Buku', 'Vol', 'Penyedia & No. BAST', 'Nilai Realisasi']],
      body: periodSum.assetAndBookRows.map((a) => [
        a.monthName,
        a.item.kodeRekening,
        sanitizePdfText(a.item.uraian),
        sanitizePdfText(`${a.item.volume} ${a.item.satuan}`),
        sanitizePdfText([a.vendorName || a.picName, a.receiptNo ? `No: ${a.receiptNo}` : ''].filter(Boolean).join('\n')),
        formatRupiah(a.realizedAmount),
      ]),
      theme: 'grid',
      styles: { font: 'times', fontSize: 7.8, cellPadding: 2, textColor: [30, 41, 59], valign: 'top' },
      headStyles: { fillColor: [6, 95, 70], textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 28 },
        2: { cellWidth: 52 },
        3: { cellWidth: 18, halign: 'center' },
        4: { cellWidth: 38 },
        5: { cellWidth: 26, halign: 'right' },
      },
    });
  }

  // ==================== BAB III: BKU RINCI SELURUH TRANSAKSI LINTAS BULAN ====================
  const bab3StartPage = doc.getNumberOfPages() + 1;
  doc.addPage('a4', 'portrait');
  drawSchoolHeader(doc, pageWidth, `BAB III : BUKU KAS UMUM (BKU) RINCI - ${def.shortLabel.toUpperCase()}`);

  autoTable(doc, {
    startY: 36,
    margin: { left: 14, right: 14, top: 36 },
    head: [['Bulan', 'Kode Prog', 'Uraian Kegiatan & Transaksi', 'Tgl & No. Bukti', 'Penerima / PIC', 'Pagu', 'Realisasi', 'SPJ']],
    body: periodSum.flatRows.map((r) => {
      if (r.isShiftedOut) {
        return [
          r.monthName.slice(0, 3),
          r.item.kodeProgram,
          sanitizePdfText(
            `[DIGESER -> ${r.shiftedToMonthName.toUpperCase()}] ${r.item.kegiatan}\nAlasan Wajib: ${r.shiftReason || '-'}`
          ),
          '-',
          sanitizePdfText(r.picName),
          formatRupiah(0),
          formatRupiah(0),
          `Digeser\n-> ${r.shiftedToMonthName.slice(0, 3)}`,
        ];
      }
      const shiftPrefix = r.isShiftedIn ? `[PINDAHAN ${r.shiftedFromMonthName.slice(0, 3).toUpperCase()}] ` : '';
      const shiftNote = r.isShiftedIn && r.shiftReason ? `\nKet. Geser: ${r.shiftReason}` : '';
      return [
        r.monthName.slice(0, 3),
        r.item.kodeProgram,
        sanitizePdfText(`${shiftPrefix}${r.item.kegiatan}\n(${r.item.uraian})${shiftNote}`),
        sanitizePdfText([r.realizationDate || '-', r.receiptNo || ''].filter(Boolean).join('\n')),
        sanitizePdfText(r.rawPicName || r.vendorName || r.picName),
        formatRupiah(r.effectiveBudget),
        formatRupiah(r.realizedAmount),
        `${r.status === 'lengkap' ? 'Lengkap' : r.status === 'proses' ? 'Proses' : 'Belum'}\n(${r.evidenceFiles.length})`,
      ];
    }),
    foot: [
      [
        'TOTAL',
        '',
        `${periodSum.totalItems} Pos Belanja (${def.monthRangeLabel})`,
        '',
        '',
        formatRupiah(periodSum.totalBudget),
        formatRupiah(periodSum.totalRealized),
        `${periodSum.completedItems}/${periodSum.totalItems}`,
      ],
    ],
    showFoot: 'lastPage',
    didDrawPage: (data) => {
      if (data.pageNumber > bab3StartPage) {
        drawSchoolHeader(doc, pageWidth, `BAB III : BKU RINCI - ${def.shortLabel.toUpperCase()} (LANJUTAN)`);
      }
    },
    theme: 'grid',
    styles: { font: 'times', fontSize: 7.2, cellPadding: 1.6, textColor: [30, 41, 59], valign: 'top' },
    headStyles: { fillColor: [6, 95, 70], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 13, fontStyle: 'bold' },
      1: { cellWidth: 18 },
      2: { cellWidth: 53 },
      3: { cellWidth: 23 },
      4: { cellWidth: 24 },
      5: { cellWidth: 19, halign: 'right' },
      6: { cellWidth: 19, halign: 'right' },
      7: { cellWidth: 13, halign: 'center' },
    },
  });

  // ==================== BAB IV: RINGKASAN PELAKSANAAN PER BULAN & INDEKS BUKTI ====================
  const bab4StartPage = doc.getNumberOfPages() + 1;
  doc.addPage('a4', 'portrait');
  drawSchoolHeader(doc, pageWidth, `BAB IV : NARASI PELAKSANAAN & INDEKS BUKTI SPJ - ${def.shortLabel.toUpperCase()}`);

  autoTable(doc, {
    startY: 36,
    margin: { left: 14, right: 14, top: 36 },
    head: [['Bulan', 'Realisasi & Status', 'Ringkasan Pelaksanaan & Daftar Bukti Terlampir']],
    body: periodSum.monthSummaries.map((ms) => {
      const evLabels = ms.summary.rows
        .flatMap((r) => r.evidenceFiles.map((f) => `- [${r.item.kodeProgram}] ${f.label}: ${f.url}`))
        .join('\n');
      return [
        sanitizePdfText(ms.plan.label),
        sanitizePdfText(
          `Realisasi: ${formatRupiah(ms.summary.totalRealized)}\nPos Siap: ${ms.summary.completedItems}/${ms.summary.totalItems}\nBukti: ${ms.summary.totalEvidenceCount} file`
        ),
        sanitizePdfText(`${ms.closingNote}\nDaftar Bukti:\n${evLabels || 'Belum ada lampiran bukti.'}`),
      ];
    }),
    didDrawPage: (data) => {
      if (data.pageNumber > bab4StartPage) {
        drawSchoolHeader(doc, pageWidth, `BAB IV : NARASI & INDEKS BUKTI - ${def.shortLabel.toUpperCase()} (LANJUTAN)`);
      }
    },
    theme: 'grid',
    styles: { font: 'times', fontSize: 7.5, cellPadding: 2, textColor: [30, 41, 59], valign: 'top' },
    headStyles: { fillColor: [6, 95, 70], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: 'bold' },
      1: { cellWidth: 38 },
      2: { cellWidth: 118 },
    },
  });

  // ==================== BAB V: PENUTUP, KESIMPULAN & PENGESAHAN RESMI ====================
  doc.addPage('a4', 'portrait');
  drawSchoolHeader(doc, pageWidth, `BAB V : PENUTUP, EVALUASI & PENGESAHAN LPJ - ${def.shortLabel.toUpperCase()}`);

  const closingRaw = periodMeta.evidenceNote || buildAutoPeriodNarrative(periodSum);
  const extraShiftBlock =
    periodSum.shiftedLog.length > 0 && periodMeta.evidenceNote
      ? `\n\nCatatan Pergeseran Program (${periodSum.shiftedLog.length} Pos): ` +
        periodSum.shiftedLog
          .map((s) => `${s.kegiatan} (${s.fromMonth} -> ${s.toMonth}): ${s.reason}`)
          .join(' | ')
      : '';
  const closingNarrative = sanitizePdfText(closingRaw + extraShiftBlock);
  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  const splitClosing = doc.splitTextToSize(closingNarrative, pageWidth - 36);
  const closingBoxH = Math.max(24, splitClosing.length * 4.5 + 10);

  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(6, 95, 70);
  doc.text('A. Kesimpulan & Pernyataan Pertanggungjawaban', 14, 41);

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, 45, pageWidth - 28, closingBoxH, 2.5, 2.5, 'FD');
  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(splitClosing, 17, 51.5);

  const stmtY = 45 + closingBoxH + 8;
  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  const stmtLines = doc.splitTextToSize(
    sanitizePdfText(
      `Demikian Laporan Pertanggungjawaban (LPJ) Realisasi Dana ${BOS_SCHOOL_META.fundingSource} ${def.title} ` +
        `ini dibuat dengan sebenar-benarnya berdasarkan bukti transaksi dan dokumentasi kegiatan yang sah untuk dipergunakan sebagaimana mestinya.`
    ),
    pageWidth - 28
  );
  doc.text(stmtLines, 14, stmtY);

  drawSignatoryBlock(doc, {
    pageWidth,
    cursorY: stmtY + stmtLines.length * 4.5 + 10,
    signDateLabel,
  });

  // ==================== LAMPIRAN FOTO BUKTI (OPSIONAL/DEFAULT AKTIF) ====================
  if (includeAttachmentImages) {
    const allPeriodAttachments = [];
    periodSum.flatRows.forEach((r) => {
      if (r.isShiftedOut) return;
      r.evidenceFiles.forEach((ef, idx) => {
        if (ef?.url) {
          allPeriodAttachments.push({
            monthLabel: r.monthName,
            posNo: r.no,
            kodeProgram: r.item.kodeProgram,
            kegiatan: r.item.kegiatan,
            picName: r.picName,
            receiptNo: r.receiptNo,
            realizationDate: r.realizationDate,
            label: ef.label || `Bukti ${idx + 1}`,
            url: ef.url,
          });
        }
      });
    });

    await renderEvidenceAttachmentPages(doc, {
      pageWidth,
      headerTitle: `LAMPIRAN BUKTI SPJ - ${def.shortLabel.toUpperCase()}`,
      attachments: allPeriodAttachments,
      imageFetcher,
    });
  }

  finalizePageFooters(doc, {
    pageWidth,
    pageHeight,
    footerLeftText: `LPJ Resmi ${def.shortLabel} | ${BOS_SCHOOL_META.schoolName} (${isDraft ? 'DRAFT' : 'FINAL'})`,
    skipCoverPage: true,
  });

  if (saveFile) {
    const prefix = isDraft ? 'DRAFT_LPJ' : 'LPJ';
    doc.save(`${prefix}_BOSP_${BOS_SCHOOL_META.fiscalYear}_${def.fileSuffix}.pdf`);
  }

  return doc;
}
