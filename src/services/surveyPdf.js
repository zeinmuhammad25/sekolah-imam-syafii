import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

function sanitizePdfText(str) {
  if (str == null) return '-';
  const cleaned = String(str)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    // Hapus emoji / karakter non-WinAnsi agar font Times jsPDF tidak tercetak rusak
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .trim();
  return cleaned || '-';
}

function formatDateTimeWib(epochMs) {
  if (!epochMs) return '-';
  try {
    return new Date(Number(epochMs)).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export function exportParentSurveyPdf({
  surveys = [],
  filterClass = 'ALL',
  filterAttitude = 'ALL',
  stats = { total: 0, bersedia: 0, keberatan: 0, bersediaPct: 0, keberatanPct: 0, byClass: {} },
}) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // ==================== 1. KOP SURAT RESMI SEKOLAH ====================
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('YAYASAN NASHIRUS SUNNAH PERCUT', pageWidth / 2, 12, { align: 'center' });

  doc.setFontSize(14);
  doc.setTextColor(6, 95, 70);
  doc.text('TK & SD ISLAM IMAM SYAFI’I', pageWidth / 2, 18, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Alamat: Jalan Lembaga Dusun II, Kelurahan Tanjung Rejo, Kecamatan Percut Sei Tuan, Deli Serdang - 20371',
    pageWidth / 2,
    22.5,
    { align: 'center' }
  );
  doc.text(
    'Email: nashirussunnahpercut@gmail.com | NPSN SD: 70059421 | NPSN TK: 70015344',
    pageWidth / 2,
    26,
    { align: 'center' }
  );

  doc.setLineWidth(0.8);
  doc.setDrawColor(6, 95, 70);
  doc.line(14, 28.5, pageWidth - 14, 28.5);

  doc.setLineWidth(0.2);
  doc.setDrawColor(100, 116, 139);
  doc.line(14, 29.5, pageWidth - 14, 29.5);

  // ==================== 2. JUDUL & RINGKASAN ====================
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('LAPORAN HASIL ANGKET ORANG TUA & PENJAJAKAN INFAK PENDIDIKAN', pageWidth / 2, 36, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const filterLabel = `Filter Kelas: ${filterClass === 'ALL' ? 'Semua Kelas' : filterClass}  |  Filter Sikap: ${
    filterAttitude === 'ALL' ? 'Semua' : filterAttitude === 'bersedia' ? 'Bersedia' : 'Keberatan'
  }  |  Dicetak: ${formatDateTimeWib(Date.now())} WIB`;
  doc.text(filterLabel, pageWidth / 2, 41, { align: 'center' });

  // Box Ringkasan Statistik (Sesuai data yang ditampilkan / total keseluruhan)
  const classSummaryStr = ['TK', 'SD 1', 'SD 2', 'SD 3']
    .map((cls) => {
      const c = stats.byClass?.[cls] || { total: 0, bersedia: 0, keberatan: 0 };
      return `${cls}: ${c.total} (${c.bersedia} Setuju, ${c.keberatan} Keberatan)`;
    })
    .join('   |   ');

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, 44.5, pageWidth - 28, 13, 2, 2, 'FD');

  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Total Keseluruhan Responden: ${stats.total}   |   Bersedia: ${stats.bersedia} (${stats.bersediaPct}%)   |   Keberatan: ${stats.keberatan} (${stats.keberatanPct}%)`,
    18,
    50
  );

  doc.setFont('times', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Sebaran per Kelas: ${classSummaryStr}`, 18, 55);

  // ==================== 3. TABEL DATA RESPONDEN ====================
  const rows = surveys.map((s, idx) => [
    String(idx + 1),
    sanitizePdfText(s.student_class),
    `${sanitizePdfText(s.student_name)}\nWali: ${sanitizePdfText(s.parent_name)}`,
    s.attitude === 'bersedia' ? 'Bersedia' : 'Keberatan',
    s.attitude === 'keberatan' ? sanitizePdfText(s.objection_reason) : '-',
    sanitizePdfText(s.keep_aspects),
    sanitizePdfText(s.suggestions),
    formatDateTimeWib(s.created_at),
  ]);

  autoTable(doc, {
    startY: 61,
    head: [[
      'No',
      'Kelas',
      'Nama Santri & Wali',
      'Sikap Infak',
      'Alasan Keberatan',
      'Hal Dipertahankan',
      'Saran & Masukan',
      'Waktu Kirim',
    ]],
    body: rows.length > 0 ? rows : [['-', '-', 'Belum ada data responden sesuai filter.', '-', '-', '-', '-', '-']],
    theme: 'grid',
    margin: { left: 14, right: 14 },
    styles: {
      font: 'times',
      fontSize: 8,
      cellPadding: 2.2,
      valign: 'top',
      overflow: 'linebreak',
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [11, 61, 46],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 15, halign: 'center', fontStyle: 'bold' },
      2: { cellWidth: 38 },
      3: { cellWidth: 23, halign: 'center', fontStyle: 'bold' },
      7: { cellWidth: 27, halign: 'center' },
    },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 3) {
        const val = String(data.cell.raw || '');
        if (val === 'Bersedia') {
          data.cell.styles.textColor = [6, 95, 70];
          data.cell.styles.fillColor = [236, 253, 245];
        } else if (val === 'Keberatan') {
          data.cell.styles.textColor = [180, 83, 9];
          data.cell.styles.fillColor = [255, 251, 235];
        }
      }
    },
    didDrawPage(data) {
      doc.setFont('times', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Dokumen Internal Yayasan Nashirus Sunnah Percut - Halaman ${data.pageNumber}`,
        pageWidth / 2,
        pageHeight - 7,
        { align: 'center' }
      );
    },
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  doc.save(`Rekap_Angket_Orang_Tua_${dateTag}.pdf`);
}

async function fetchLogoDataUrl(url) {
  if (typeof window === 'undefined' || typeof fetch !== 'function' || typeof FileReader === 'undefined') {
    return null;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/**
 * Ekspor Formulir Angket Kosong Siap Cetak / Fotokopi (1 Halaman A4 Portrait)
 * - Logo TK & SD di bagian paling atas
 * - Ramah fotokopi hitam-putih (high contrast, minimal toner)
 * - Tanpa kolom tanggal dan tanda tangan
 */
export async function exportBlankSurveyFormPdf() {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210 mm
  const margin = 13;
  const contentWidth = pageWidth - margin * 2; // 184 mm

  const [logoTk, logoSd] = await Promise.all([
    fetchLogoDataUrl('/avatars/logo-tk.png'),
    fetchLogoDataUrl('/avatars/logo.png'),
  ]);

  // ==================== 1. KOP SURAT RESMI (LOGO TK KIRI, LOGO SD KANAN) ====================
  const logoSize = 15.5;
  if (logoTk) {
    try { doc.addImage(logoTk, 'PNG', margin, 7.5, logoSize, logoSize); } catch { /* skip */ }
  }
  if (logoSd) {
    try { doc.addImage(logoSd, 'PNG', pageWidth - margin - logoSize, 7.5, logoSize, logoSize); } catch { /* skip */ }
  }

  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('YAYASAN NASHIRUS SUNNAH PERCUT', pageWidth / 2, 11.8, { align: 'center' });

  doc.setFontSize(14);
  doc.setTextColor(6, 95, 70);
  doc.text('TK & SD ISLAM IMAM SYAFI’I', pageWidth / 2, 17.5, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Alamat: Jl. Lembaga Dusun II, Desa Tanjung Rejo, Kec. Percut Sei Tuan, Deli Serdang - 20371',
    pageWidth / 2,
    21.8,
    { align: 'center' }
  );

  // Garis Kop Ganda
  doc.setLineWidth(0.7);
  doc.setDrawColor(6, 95, 70);
  doc.line(margin, 24.5, pageWidth - margin, 24.5);
  doc.setLineWidth(0.2);
  doc.setDrawColor(100, 116, 139);
  doc.line(margin, 25.5, pageWidth - margin, 25.5);

  doc.setLineHeightFactor(1.25);

  // ==================== 2. JUDUL & SALAM PENGANTAR ====================
  let y = 31;
  doc.setFont('times', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('ANGKET EVALUASI ORANG TUA SANTRI & PENJAJAKAN KEBIJAKAN SEKOLAH', pageWidth / 2, y, { align: 'center' });

  y += 5.5;
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Assalamu’alaikum Warahmatullahi Wabarakatuh.', margin, y);

  y += 4.5;
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const introText =
    'Jazakumullahu khairan kepada Bapak/Ibu Wali Santri atas kepercayaan dan kerja samanya dalam mendidik putra-putri kita di Sekolah Islam Imam Syafi’i. Mohon kesediaan Bapak/Ibu meluangkan waktu untuk mengisi angket ini demi perbaikan mutu pendidikan dan kebijakan sekolah ke depannya.';
  const introLines = doc.splitTextToSize(introText, contentWidth);
  doc.text(introText, margin, y, { align: 'justify', maxWidth: contentWidth });
  const introLh = 10 * 0.352778 * 1.25;
  y += introLines.length * introLh + 2.5;

  // Helper Section Bar
  const drawSectionBar = (title) => {
    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.rect(margin, y, contentWidth, 6, 'FD');
    doc.setFont('times', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin + 2.5, y + 4.3);
    y += 6;
  };

  // Helper Dotted Writing Lines
  const drawDottedLines = (count, spacing = 7.0) => {
    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([0.9, 0.9], 0);
    for (let i = 0; i < count; i++) {
      y += spacing;
      doc.line(margin, y, pageWidth - margin, y);
    }
    doc.setLineDashPattern([], 0);
  };

  // ==================== 3. IDENTITAS SANTRI & ORANG TUA ====================
  drawSectionBar('1. IDENTITAS SANTRI & ORANG TUA / WALI');
  y += 6.2;

  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Nama Santri :', margin, y);

  // Garis isi nama santri
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([0.9, 0.9], 0);
  doc.line(margin + 24, y + 0.6, margin + 101, y + 0.6);
  doc.setLineDashPattern([], 0);

  // Checkbox Kelas di sebelah kanan
  doc.text('Kelas :', margin + 104, y);
  const classOptions = ['TK', 'SD 1', 'SD 2', 'SD 3'];
  let cx = margin + 117.5;
  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  classOptions.forEach((cls) => {
    doc.setDrawColor(51, 65, 85);
    doc.setLineWidth(0.35);
    doc.rect(cx, y - 3.1, 3.4, 3.4);
    doc.text(cls, cx + 4.4, y);
    cx += cls === 'TK' ? 13.5 : 17.2;
  });

  y += 7;
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.text('Nama Orang Tua / Wali :', margin, y);
  doc.setDrawColor(148, 163, 184);
  doc.setLineDashPattern([0.9, 0.9], 0);
  doc.line(margin + 41, y + 0.6, pageWidth - margin, y + 0.6);
  doc.setLineDashPattern([], 0);
  y += 4.5;

  // ==================== 4. APRESIASI & SARAN ====================
  drawSectionBar('2. APRESIASI & MASUKAN UNTUK SEKOLAH');
  y += 5.5;

  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('a. Hal-hal baik apa yang sudah berjalan di sekolah dan perlu terus dipertahankan?', margin, y);
  drawDottedLines(2, 7.2);

  y += 6.2;
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('b. Apa saran dan masukan Bapak/Ibu bagi pengelola sekolah dan dewan guru ke depannya?', margin, y);
  drawDottedLines(2, 7.2);
  // Beri ruang tulis tambahan yang lapang di bawah bagian saran sebelum masuk ke bagian 3
  y += 16;

  // ==================== 5. INFORMASI PERKEMBANGAN SEKOLAH ====================
  drawSectionBar('3. INFORMASI PERKEMBANGAN SEKOLAH & PENJAJAKAN INFAK PENDIDIKAN');
  y += 2.5;

  const boxInnerPad = 4;
  const textWidth = contentWidth - boxInnerPad * 2;
  const boxFontSize = 10;
  const boxLh = boxFontSize * 0.352778 * 1.25;

  const p1Text =
    'Bapak/Ibu Wali Santri yang dirahmati Allah, alhamdulillah Sekolah Islam Imam Syafi’i kini telah berjalan selama 4 tahun. Selama empat tahun tersebut, seluruh proses pendidikan bagi santri dapat terselenggara dengan uang sekolah gratis berkat gotong royong dan kebaikan para muhsinin (donatur) yang bahu-membahu membantu pembiayaan operasional sekolah—mulai dari honorarium guru, biaya operasional harian, hingga pembangunan fasilitas kelas.';
  const p2Text =
    'Seiring bertambahnya waktu dan semakin banyaknya jumlah santri—ditambah insyaaAllah rencana penerimaan santri baru pada tahun ajaran mendatang—kebutuhan operasional sekolah pun semakin meningkat. Saat ini sekolah baru memiliki 4 ruang kelas yang tersedia (1 ruang kelas TK dan 3 ruang kelas SD), sementara 2 ruang kelas masih dalam tahap penyelesaian (finishing), serta sekolah masih membutuhkan minimal 1 ruang kelas baru yang perlu dibangun dari awal di samping biaya operasional lainnya.';
  const p3Text =
    'Menimbang kondisi perkembangan tersebut, pihak sekolah sedang melakukan penjajakan dan sosialisasi awal terkait rencana adanya Infak Pendidikan sebesar Rp50.000 per bulan di waktu mendatang. Perlu kami sampaikan dengan terbuka bahwa nilai Rp50.000/bulan tersebut sejatinya masih belum dapat menutupi keseluruhan biaya operasional maupun kebutuhan gaji guru, namun insyaaAllah sangat membantu meringankan kekurangan biaya operasional agar pendidikan putra-putri kita tetap berjalan optimal.';

  doc.setFont('times', 'normal');
  doc.setFontSize(boxFontSize);
  const p1Lines = doc.splitTextToSize(p1Text, textWidth);
  const p2Lines = doc.splitTextToSize(p2Text, textWidth);
  const p3Lines = doc.splitTextToSize(p3Text, textWidth);

  const paraGap = 2.6;
  const boxHeight = (p1Lines.length + p2Lines.length + p3Lines.length) * boxLh + paraGap * 2 + 7.5;

  doc.setFillColor(250, 250, 249);
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, y, contentWidth, boxHeight, 1.5, 1.5, 'FD');

  let ty = y + 5.2;
  doc.setFont('times', 'normal');
  doc.setFontSize(boxFontSize);
  doc.setTextColor(30, 41, 59);
  doc.text(p1Text, margin + boxInnerPad, ty, { align: 'justify', maxWidth: textWidth });

  ty += p1Lines.length * boxLh + paraGap;
  doc.text(p2Text, margin + boxInnerPad, ty, { align: 'justify', maxWidth: textWidth });

  ty += p2Lines.length * boxLh + paraGap;
  doc.text(p3Text, margin + boxInnerPad, ty, { align: 'justify', maxWidth: textWidth });

  y += boxHeight + 5.5;

  // ==================== 6. TANGGAPAN WALI MURID ====================
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Tanggapan Bapak/Ibu Terkait Rencana Infak Pendidikan (Rp50.000/bulan) [beri tanda centang]:', margin, y);

  y += 5.2;
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.35);
  doc.rect(margin + 1, y - 3.3, 3.8, 3.8);
  doc.setFont('times', 'bold');
  doc.setFontSize(9.8);
  doc.text('Bersedia & Memaklumi', margin + 6.8, y);
  doc.setFont('times', 'normal');
  doc.setFontSize(9.3);
  doc.text('— Memaklumi & siap mendukung Rp50.000/bln apabila diterapkan ke depannya.', margin + 44, y);

  y += 5.8;
  doc.setDrawColor(30, 41, 59);
  doc.rect(margin + 1, y - 3.3, 3.8, 3.8);
  doc.setFont('times', 'bold');
  doc.setFontSize(9.8);
  doc.text('Keberatan', margin + 6.8, y);
  doc.setFont('times', 'normal');
  doc.setFontSize(9.3);
  doc.text('— Belum menyanggupi / mengharapkan keringanan di bawah Rp50.000 (isi alasan di bawah).', margin + 25, y);

  y += 6.2;
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('Alasan Keberatan / Permohonan Keringanan:', margin, y);

  y += 4.2;
  doc.setFont('times', 'italic');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Mohon sampaikan alasan/kendala secara jujur, atau tuliskan apabila mengharapkan keringanan di bawah Rp50.000.',
    margin,
    y
  );

  drawDottedLines(2, 7.2);

  const pageHeight = doc.internal.pageSize.getHeight();
  const footerY = Math.max(y + 6, pageHeight - 10);
  doc.setFont('times', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    '* Keterangan Bapak/Ibu dijaga kerahasiaannya dan hanya dibaca oleh pihak pengelola sekolah sebagai bahan pertimbangan kebijakan.',
    margin,
    footerY
  );

  doc.save('Formulir_Angket_Orang_Tua_Imam_Syafii.pdf');
  return { finalY: footerY, pages: doc.getNumberOfPages() };
}
