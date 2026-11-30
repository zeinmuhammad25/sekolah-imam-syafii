import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const BULAN_INDO = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function formatTanggalIndo(dateStr) {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const y = parts[0];
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  return `${d} ${BULAN_INDO[m] || ''} ${y}`;
}

function drawPdfHeader(doc, { unitFilter = 'ALL', title, startDate, endDate, rightInfo, summaryText }) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const unit = String(unitFilter || 'ALL').toUpperCase();
  const schoolHeading =
    unit === 'TK'
      ? 'TK ISLAM IMAM SYAFI’I'
      : unit === 'SD'
      ? 'SD ISLAM IMAM SYAFI’I'
      : 'TK & SD ISLAM IMAM SYAFI’I';
  const npsnLine =
    unit === 'TK'
      ? 'Email: nashirussunnahpercut@gmail.com | NPSN TK: 70015344'
      : unit === 'SD'
      ? 'Email: nashirussunnahpercut@gmail.com | NPSN SD: 70059421'
      : 'Email: nashirussunnahpercut@gmail.com | NPSN SD: 70059421 | NPSN TK: 70015344';

  // ==================== 1. KOP SURAT RESMI SEKOLAH ====================
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text('YAYASAN NASHIRUS SUNNAH PERCUT', pageWidth / 2, 13, { align: 'center' });

  doc.setFontSize(15);
  doc.setTextColor(6, 95, 70); // Emerald Forest
  doc.text(schoolHeading, pageWidth / 2, 19, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Alamat: Jalan Lembaga Dusun II, Kelurahan Tanjung Rejo, Kecamatan Percut Sei Tuan, Deli Serdang - 20371',
    pageWidth / 2,
    24,
    { align: 'center' }
  );
  doc.text(npsnLine, pageWidth / 2, 28, { align: 'center' });

  // Garis Kop Ganda
  doc.setLineWidth(0.8);
  doc.setDrawColor(6, 95, 70);
  doc.line(14, 31, pageWidth - 14, 31);

  doc.setLineWidth(0.2);
  doc.setDrawColor(100, 116, 139);
  doc.line(14, 32, pageWidth - 14, 32);
  doc.line(14, 33, pageWidth - 14, 33);

  // ==================== 2. JUDUL LAPORAN & INFORMASI FILTER ====================
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  doc.text(title, pageWidth / 2, 41, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);

  const periodeText = `Periode: ${formatTanggalIndo(startDate)} s/d ${formatTanggalIndo(endDate)}`;
  doc.text(periodeText, 14, 48);
  if (rightInfo) {
    doc.text(rightInfo, pageWidth - 14, 48, { align: 'right' });
  }

  if (summaryText) {
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(summaryText, 14, 53);
  }
}

function drawPdfSignatures(doc, startY, unitFilter = 'ALL') {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const unit = String(unitFilter || 'ALL').toUpperCase();

  let signY = startY;
  if (signY + 42 > pageHeight - 10) {
    doc.addPage();
    signY = 20;
  }

  const signX_TK = 65;
  const signX_Right = pageWidth - 65;
  const tglCetak = formatTanggalIndo(new Date().toISOString().slice(0, 10));

  const drawSingleSign = (x, titleText, nameText) => {
    doc.setFont('times', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(titleText, x, signY + 6, { align: 'center' });

    doc.setFont('times', 'bold');
    doc.text(nameText, x, signY + 28, { align: 'center' });
    const nameW = doc.getTextWidth(nameText);
    doc.setLineWidth(0.3);
    doc.setDrawColor(30, 41, 59);
    doc.line(x - nameW / 2, signY + 29.5, x + nameW / 2, signY + 29.5);

    doc.setFont('times', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('NIP: ', x - nameW / 2, signY + 34);
  };

  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(`Deli Serdang, ${tglCetak}`, signX_Right, signY, { align: 'center' });

  if (unit === 'TK') {
    drawSingleSign(signX_Right, 'Kepala Sekolah TK Islam Imam Syafi’i,', 'Abdul Rahman, S.Hum.');
  } else if (unit === 'SD') {
    drawSingleSign(signX_Right, 'Kepala Sekolah SD Islam Imam Syafi’i,', 'Muhammad Khaidir, S.Pd.');
  } else {
    drawSingleSign(signX_TK, 'Kepala Sekolah TK Islam Imam Syafi’i,', 'Abdul Rahman, S.Hum.');
    drawSingleSign(signX_Right, 'Kepala Sekolah SD Islam Imam Syafi’i,', 'Muhammad Khaidir, S.Pd.');
  }
}

export function exportAttendancePdf({
  attendances = [],
  startDate = '',
  endDate = '',
  teacherName = 'Semua Guru',
  unitFilter = 'ALL',
  stats = { total: 0, tepatWaktu: 0, terlambat: 0, izinSakitDinas: 0, pulangCepat: 0 },
}) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const tidakTapText = stats.tidakTapPulang ? `  |  Tidak Tap Pulang: ${stats.tidakTapPulang}` : '';
  const ringkasanText = `Ringkasan: Hadir: ${stats.hadirTotal || (stats.tepatWaktu || 0) + (stats.terlambat || 0)}  |  Tepat Waktu: ${stats.tepatWaktu || 0}  |  Terlambat: ${stats.terlambat || 0}${tidakTapText}  |  Izin/Sakit: ${stats.izinSakitDinas || 0}  |  Alpha: ${stats.alpha || 0}`;
  const unitLabel = unitFilter === 'ALL' ? 'Semua Unit (TK & SD)' : `Unit ${unitFilter}`;

  drawPdfHeader(doc, {
    unitFilter,
    title: 'LAPORAN REKAPITULASI PRESENSI GURU & PEGAWAI',
    startDate,
    endDate,
    rightInfo: `Unit: ${unitLabel}  |  Guru: ${teacherName}`,
    summaryText: ringkasanText,
  });

  // ==================== 3. TABEL DATA PRESENSI (AUTOTABLE) ====================
  const tableData = attendances.map((item, idx) => {
    const isLate = item.check_in_status === 'terlambat';
    const isEarly = item.check_out_status === 'pulang_cepat' || (item.early_minutes && Number(item.early_minutes) > 0);
    const isMissingOut = Boolean(item.isMissingOut);

    const statusMasuk = item.check_in_time
      ? isLate
        ? `Telat (${item.late_minutes || 0}m)`
        : 'Tepat Waktu'
      : '-';

    const statusPulang = item.check_out_time
      ? isEarly
        ? `Cepat (${item.early_minutes || 0}m)`
        : 'Tepat Waktu (OK)'
      : isMissingOut
      ? 'Tidak Tap Pulang'
      : '-';

    const jamPulang = item.check_out_time
      ? item.check_out_time.slice(0, 5)
      : isMissingOut
      ? 'Tidak Tap'
      : '-';

    const noteText = isMissingOut
      ? (item.notes ? `[Tidak tap pulang] ${item.notes}` : 'Tidak melakukan presensi pulang')
      : (item.notes || '-');

    return [
      idx + 1,
      item.date || '-',
      item.teacher_name || '-',
      (item.status || 'hadir').replace(/_/g, ' ').toUpperCase(),
      item.check_in_time ? item.check_in_time.slice(0, 5) : '-',
      statusMasuk,
      jamPulang,
      statusPulang,
      noteText,
    ];
  });

  autoTable(doc, {
    startY: 57,
    head: [[
      'No', 'Tanggal', 'Nama Guru', 'Status',
      'Jam Masuk', 'Ket. Masuk', 'Jam Pulang', 'Ket. Pulang', 'Catatan'
    ]],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [6, 95, 70], // Emerald Forest
      textColor: 255,
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 8.5,
      cellPadding: 2.2,
    },
    bodyStyles: {
      fontSize: 8,
      cellPadding: 2,
      textColor: [30, 41, 59],
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'center', cellWidth: 24 },
      2: { halign: 'left', cellWidth: 55 },
      3: { halign: 'center', cellWidth: 18 },
      4: { halign: 'center', cellWidth: 20 },
      5: { halign: 'center', cellWidth: 28 },
      6: { halign: 'center', cellWidth: 20 },
      7: { halign: 'center', cellWidth: 32 },
      8: { halign: 'left' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      // Footer Nomor Halaman
      const pageCount = doc.internal.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Halaman ${data.pageNumber} dari ${pageCount}  •  Dicetak pada: ${new Date().toLocaleString('id-ID')}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 8,
        { align: 'center' }
      );
    },
  });

  // ==================== 4. LEMBAR TANDA TANGAN KEPALA SEKOLAH (SESUAI UNIT) ====================
  drawPdfSignatures(doc, doc.lastAutoTable.finalY + 10, unitFilter);

  // Simpan / Unduh Dokumen PDF
  const cleanStart = startDate.replace(/-/g, '');
  const cleanEnd = endDate.replace(/-/g, '');
  const cleanUnit = unitFilter && unitFilter !== 'ALL' ? `${unitFilter}_` : '';
  const cleanName = teacherName.replace(/[^\w]/g, '_');
  const fileName = `Rekap_Presensi_${cleanUnit}${cleanName}_${cleanStart}_sd_${cleanEnd}.pdf`;

  doc.save(fileName);
}

// Helper gambar sektor lingkaran (pie wedge) vektor untuk diagram bulat
function drawPieSector(doc, cx, cy, r, startAngleDeg, endAngleDeg, rgb) {
  const sweep = endAngleDeg - startAngleDeg;
  if (sweep <= 0.1) return;
  const steps = Math.max(8, Math.ceil(sweep / 4));
  const toRad = (deg) => (deg * Math.PI) / 180;
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);

  if (sweep >= 359.9) {
    doc.circle(cx, cy, r, 'F');
    return;
  }

  for (let i = 0; i < steps; i++) {
    const a1 = toRad(startAngleDeg + (sweep * i) / steps);
    const a2 = toRad(startAngleDeg + (sweep * (i + 1)) / steps);
    doc.triangle(
      cx,
      cy,
      cx + r * Math.cos(a1),
      cy + r * Math.sin(a1),
      cx + r * Math.cos(a2),
      cy + r * Math.sin(a2),
      'F'
    );
  }
}

// ==================== LAPORAN KHUSUS DIAGRAM BULAT PER GURU ====================
export function exportTeacherPieChartsPdf({
  teacherSummaries = [],
  startDate = '',
  endDate = '',
  unitFilter = 'ALL',
}) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const unitLabel = unitFilter === 'ALL' ? 'Semua Unit (TK & SD)' : `Unit ${unitFilter}`;

  drawPdfHeader(doc, {
    unitFilter,
    title: 'LAPORAN DIAGRAM BULAT REKAP PRESENSI PER GURU',
    startDate,
    endDate,
    rightInfo: `Unit: ${unitLabel}  |  Jumlah Guru: ${teacherSummaries.length}`,
    summaryText: 'Kategori: Tepat Waktu (Hijau)  |  Terlambat (Oranye)  |  Izin / Sakit (Biru)  |  Alpha (Merah)',
  });

  const cols = 3;
  const gapX = 5;
  const gapY = 5;
  const marginX = 14;
  const cardW = (pageWidth - marginX * 2 - gapX * (cols - 1)) / cols; // ~86.3 mm
  const cardH = 54;
  const firstPageStartY = 58;
  const nextPageStartY = 18;

  const categories = [
    { key: 'tepatWaktu', label: 'Tepat Waktu', color: [16, 185, 129] },
    { key: 'terlambat', label: 'Terlambat', color: [245, 158, 11] },
    { key: 'izinSakit', label: 'Izin / Sakit', color: [59, 130, 246] },
    { key: 'alpha', label: 'Alpha', color: [239, 68, 68] },
  ];

  let curY = firstPageStartY;
  teacherSummaries.forEach((t, idx) => {
    const col = idx % cols;
    if (idx > 0 && col === 0) {
      curY += cardH + gapY;
      if (curY + cardH > pageHeight - 16) {
        doc.addPage();
        curY = nextPageStartY;
      }
    }

    const x = marginX + col * (cardW + gapX);
    const y = curY;

    // Card frame
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');

    // Header nama guru + badge unit
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const nameLines = doc.splitTextToSize(String(t.name || '-'), cardW - 18).slice(0, 2);
    doc.text(nameLines, x + 4, y + 6.5);

    const badgeColor = t.unit === 'TK' ? [217, 119, 6] : [6, 95, 70];
    doc.setFillColor(badgeColor[0], badgeColor[1], badgeColor[2]);
    doc.roundedRect(x + cardW - 12, y + 3, 8.5, 4.5, 1, 1, 'F');
    doc.setFontSize(6.5);
    doc.setTextColor(255, 255, 255);
    doc.text(t.unit || 'SD', x + cardW - 7.75, y + 6.1, { align: 'center' });

    // Donut chart di kiri bawah kartu
    const cx = x + 19;
    const cy = y + 32;
    const r = 13.5;
    const total = categories.reduce((sum, c) => sum + (Number(t[c.key]) || 0), 0);

    if (total === 0) {
      doc.setFillColor(226, 232, 240);
      doc.circle(cx, cy, r, 'F');
    } else {
      let angle = -90;
      categories.forEach((cat) => {
        const val = Number(t[cat.key]) || 0;
        if (val <= 0) return;
        const sweep = (val / total) * 360;
        drawPieSector(doc, cx, cy, r, angle, angle + sweep, cat.color);
        angle += sweep;
      });
    }

    // Lubang tengah donut
    doc.setFillColor(255, 255, 255);
    doc.circle(cx, cy, 6.8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(15, 23, 42);
    doc.text(String(total), cx, cy + 0.8, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.2);
    doc.setTextColor(100, 116, 139);
    doc.text('hari', cx, cy + 3.6, { align: 'center' });

    // Legenda 4 kategori di kanan
    const legX = x + 37;
    let legY = y + 20.5;
    categories.forEach((cat) => {
      const val = Number(t[cat.key]) || 0;
      const pct = total > 0 ? Math.round((val / total) * 100) : 0;

      doc.setFillColor(cat.color[0], cat.color[1], cat.color[2]);
      doc.circle(legX + 1.5, legY - 1, 1.4, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(51, 65, 85);
      doc.text(cat.label, legX + 4.5, legY);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      const lateSuffix = cat.key === 'terlambat' && Number(t.lateMinutes) > 0 ? ` • ${t.lateMinutes}m` : '';
      doc.text(`${val} (${pct}%)${lateSuffix}`, x + cardW - 4, legY, { align: 'right' });

      legY += 7.2;
    });
  });

  // Footer nomor halaman di semua halaman
  const pageCount = doc.internal.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Halaman ${p} dari ${pageCount}  •  Dicetak pada: ${new Date().toLocaleString('id-ID')}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  // Tanda tangan sesuai Unit (TK / SD / Semua)
  doc.setPage(pageCount);
  const lastRowEndY = (teacherSummaries.length > 0 ? curY + cardH : firstPageStartY) + 8;
  drawPdfSignatures(doc, lastRowEndY, unitFilter);

  const cleanStart = startDate.replace(/-/g, '');
  const cleanEnd = endDate.replace(/-/g, '');
  const cleanUnit = unitFilter && unitFilter !== 'ALL' ? `${unitFilter}_` : '';
  doc.save(`Diagram_Presensi_Guru_${cleanUnit}${cleanStart}_sd_${cleanEnd}.pdf`);
}

