import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X, Download, Printer, Sparkles, CheckCircle2,
  ChevronLeft, ChevronRight, Loader2, Layers, ShieldCheck
} from 'lucide-react';
import {
  IDCARD_BG_PATHS,
  fetchCircularImageAsDataUrl,
  generateStudentQrCode,
  generateSingleCardPdf,
  generateBatchA4Pdf,
  pickRandomSampleStudents,
  getStudentQrPayload,
  analyzeStudentQrReadiness,
  SCHOOL_INFO
} from '../../services/studentIdCardPdf';

export default function StudentIdCardModal({
  isOpen,
  onClose,
  initialStudent,
  students = [],
  allStudents = [],
  activeGrade = 'SD 1',
  selectedStudents = []
}) {
  const [currentStudent, setCurrentStudent] = useState(initialStudent);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [circularPhotoUrl, setCircularPhotoUrl] = useState('');
  const [themeMode, setThemeMode] = useState('auto'); // 'auto' | 'sd' | 'tk'
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState('');
  const [isZoomQr, setIsZoomQr] = useState(false);

  // Sinkronisasi siswa saat modal dibuka
  useEffect(() => {
    if (initialStudent) {
      setCurrentStudent(initialStudent);
    } else if (students.length > 0) {
      setCurrentStudent(students[0]);
    }
  }, [initialStudent, students, isOpen]);

  // Generate QR Code & Circular Photo saat siswa berganti (agar 100% identik dengan hasil PDF)
  useEffect(() => {
    let isMounted = true;
    setCircularPhotoUrl('');
    if (currentStudent) {
      generateStudentQrCode(currentStudent).then((url) => {
        if (isMounted) setQrDataUrl(url || '');
      });
      const isP = String(currentStudent.jenis_kelamin || '').toLowerCase().includes('p');
      const fb = isP ? '/avatars/akhwat.webp' : '/avatars/ikhwan.webp';
      fetchCircularImageAsDataUrl(currentStudent.foto_siswa, fb).then((url) => {
        if (isMounted && url) setCircularPhotoUrl(url);
      });
    }
    return () => { isMounted = false; };
  }, [currentStudent]);

  if (!isOpen || !currentStudent) return null;

  // Tentukan apakah TK atau SD
  const isTk = themeMode === 'tk'
    ? true
    : themeMode === 'sd'
    ? false
    : String(currentStudent.kelas || activeGrade || '').toUpperCase().includes('TK');

  const cfg = isTk ? SCHOOL_INFO.tk : SCHOOL_INFO.sd;
  const qrReadiness = analyzeStudentQrReadiness(students);
  const currentQrPayload = getStudentQrPayload(currentStudent);
  const isAkhwat = String(currentStudent.jenis_kelamin || '').toLowerCase().includes('p');
  const fallbackAvatar = isAkhwat ? '/avatars/akhwat.webp' : '/avatars/ikhwan.webp';
  const photoSrc = currentStudent.foto_siswa || fallbackAvatar;

  // Navigasi siswa (toleran perbandingan string vs number id)
  const currentIndex = students.findIndex((s) => String(s.id) === String(currentStudent.id));
  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentStudent(students[currentIndex - 1]);
    }
  };
  const handleNext = () => {
    if (currentIndex < students.length - 1) {
      setCurrentStudent(students[currentIndex + 1]);
    }
  };

  // Handler Download Single Card PDF (1 Halaman ISO CR-80)
  const handleDownloadSingle = async () => {
    try {
      setGeneratingPdf(true);
      setPdfProgress('Menyiapkan file PDF kartu pelajar (1 Sisi)...');
      await generateSingleCardPdf(currentStudent, isTk);
    } catch (err) {
      alert('Gagal membuat PDF: ' + err.message);
    } finally {
      setGeneratingPdf(false);
      setPdfProgress('');
    }
  };

  // Handler Download Batch Class A4 PDF (9 Kartu per Lembar A4 Portrait)
  const handleDownloadBatch = async (batchList, label, themeOverrideParam = undefined) => {
    try {
      setGeneratingPdf(true);
      setPdfProgress(`Memproses ${batchList.length} kartu siswa ke format A4 (9 kartu/lembar)...`);
      const overrideVal = themeOverrideParam !== undefined ? themeOverrideParam : (themeMode === 'auto' ? null : isTk);
      await generateBatchA4Pdf(batchList, label, overrideVal);
    } catch (err) {
      alert('Gagal membuat PDF Massal: ' + err.message);
    } finally {
      setGeneratingPdf(false);
      setPdfProgress('');
    }
  };

  // Handler Sample Testing Print (Acak 40 siswa TK & SD = 5 Lembar A4)
  const handleDownloadSampleTesting = async () => {
    const pool = allStudents.length > 0 ? allStudents : students;
    const sampleList = pickRandomSampleStudents(pool, 40);
    if (sampleList.length === 0) {
      alert('Tidak ada siswa aktif untuk dijadikan sample testing.');
      return;
    }
    await handleDownloadBatch(sampleList, 'Sample_Testing_5Lembar_TK_SD', null);
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header Modal */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-xs">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-base sm:text-lg leading-tight">
                Kartu Pelajar & Presensi Digital (ID Card)
              </h3>
              <p className="text-slate-400 font-bold text-xs">
                Desain Fisik Resmi Standar 9 x 6 cm (60 x 90 mm) • Single-Sided dengan QR Presensi Tahan Gores Level H
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body Modal (2 Kolom: Kiri Mockup Fisik Lanyard, Kanan Kontrol & Cetak) */}
        <div className="flex-grow p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Kolom Kiri: Visual Realistis ID Card + Lanyard Hook (5 Kolom) */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            {/* Navigasi Siswa */}
            <div className="flex items-center justify-between w-full max-w-[270px] mb-2 text-xs font-bold text-slate-500">
              <button
                onClick={handlePrev}
                disabled={currentIndex <= 0}
                className="flex items-center gap-1 p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none"
              >
                <ChevronLeft size={16} /> Sebelumnya
              </button>
              <span className="text-[11px] font-black text-slate-700">
                {currentIndex >= 0 ? `${currentIndex + 1} / ${students.length}` : ''}
              </span>
              <button
                onClick={handleNext}
                disabled={currentIndex >= students.length - 1}
                className="flex items-center gap-1 p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none"
              >
                Berikut <ChevronRight size={16} />
              </button>
            </div>

            {/* CONTAINER KARTU FISIK EKSKLUSIF (Rasio 60 x 90 mm -> 270px x 405px, 1:1 Sama Dengan PDF) */}
            <div className="relative w-[270px] h-[405px] rounded-[13px] overflow-hidden shadow-2xl select-none bg-[#fbf8f0]">
              <img
                src={isTk ? IDCARD_BG_PATHS.tk : IDCARD_BG_PATHS.sd}
                alt="Latar Kartu Pelajar"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
              />

              {/* 1. Logo Sekolah (4.2 mm -> 19px, ukuran 10.4 mm -> 47px) */}
              <img
                src={cfg.logo}
                alt={isTk ? 'Logo TK' : 'Logo SD'}
                className="absolute left-1/2 -translate-x-1/2 top-[19px] w-[47px] h-[47px] object-contain drop-shadow-xs z-10 pointer-events-none"
              />

              {/* 2. Header Judul (Emerald Tua di atas Cream Pearl) */}
              <div className="absolute inset-x-3 top-[74px] text-center z-10 pointer-events-none">
                <h4 className="text-[#053e29] font-black text-[16px] leading-none tracking-tight uppercase">
                  KARTU PELAJAR
                </h4>
                <p className="text-[#08593c] font-extrabold text-[10.5px] leading-tight tracking-tight uppercase mt-1">
                  {isTk ? "TK QUR'AN IMAM SYAFI'I" : "SD ISLAM IMAM SYAFI'I"}
                </p>
              </div>

              {/* 3. Pas Foto Bulat (center y = 39.9 mm -> 179.5px, outer 111px, ring emerald + hairline putih) */}
              <div className="absolute left-1/2 -translate-x-1/2 top-[124px] w-[111px] h-[111px] rounded-full bg-gradient-to-br from-[#06573a] to-[#0a7a50] p-[2.5px] shadow-md z-10">
                <div className="w-full h-full rounded-full overflow-hidden border-[1.5px] border-white bg-white flex items-center justify-center">
                  <img
                    src={circularPhotoUrl || photoSrc}
                    alt={currentStudent.nama_siswa}
                    className={`w-full h-full rounded-full object-cover ${circularPhotoUrl ? '' : 'object-top'}`}
                  />
                </div>
              </div>

              {/* 4. Identitas Siswa (56..60 mm -> top 244px, Teks Gelap Kontras Tinggi) */}
              <div className="absolute inset-x-0 top-[244px] pl-[48px] pr-[18px] text-[#112a1f] font-extrabold text-[9.6px] leading-tight z-10">
                <div className="flex items-start">
                  <span className="w-[40px] shrink-0">NAMA</span>
                  <span className="mx-1">:</span>
                  <span className="uppercase line-clamp-2 flex-grow">
                    {currentStudent.nama_siswa || 'NAMA SISWA'}
                  </span>
                </div>
                <div className="flex items-center mt-1">
                  <span className="w-[40px] shrink-0">
                    {String(currentStudent.nisn || '').trim() && String(currentStudent.nisn || '').trim() !== '-'
                      ? 'NISN'
                      : String(currentStudent.nis || '').trim() && String(currentStudent.nis || '').trim() !== '-'
                      ? 'NIS'
                      : 'NISN'}
                  </span>
                  <span className="mx-1">:</span>
                  <span className="font-mono tracking-wide">
                    {(String(currentStudent.nisn || '').trim() && String(currentStudent.nisn || '').trim() !== '-'
                      ? String(currentStudent.nisn).trim()
                      : String(currentStudent.nis || '').trim() && String(currentStudent.nis || '').trim() !== '-'
                      ? String(currentStudent.nis).trim()
                      : currentStudent.id || '-')}
                  </span>
                </div>
              </div>

              {/* 5. Kotak QR Mengapung (64.4 mm -> top 290px, 18.6 mm -> 84px, border cream hangat) */}
              <div
                onClick={(e) => { e.stopPropagation(); setIsZoomQr(true); }}
                title="Klik untuk memperbesar QR Code agar mudah di-scan dari HP lain"
                className="absolute left-1/2 -translate-x-1/2 top-[290px] w-[84px] h-[84px] bg-white rounded-[9px] p-[7px] shadow-md border border-[#dccba3] flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all z-20"
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="QR" className="w-[68px] h-[68px] object-contain" />
                ) : (
                  <div className="w-[68px] h-[68px] flex items-center justify-center">
                    <Loader2 className="animate-spin text-slate-400" size={20} />
                  </div>
                )}
              </div>
            </div>

            <p className="text-[11px] font-bold text-slate-400 mt-2.5">
              1 Sisi Saja (Single-Sided • Blank Back)
            </p>
          </div>

          {/* Kolom Kanan: Pengaturan & Cetak (7 Kolom) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Status Siswa Terpilih */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Data Siswa
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  <CheckCircle2 size={11} /> {currentStudent.foto_siswa ? 'Pas Foto Ada' : 'Avatar Standar'}
                </span>
              </div>
              <h4 className="font-black text-lg text-slate-900 leading-tight">
                {currentStudent.nama_siswa}
              </h4>
              <p className="text-xs text-slate-500 font-bold mt-0.5">
                Kelas: <span className="text-emerald-700">{currentStudent.kelas || activeGrade}</span> • NISN: {currentStudent.nisn || '-'} • NIS (QR ID): <span className="font-mono text-slate-800">{currentQrPayload || '-'}</span>
              </p>
              {qrReadiness.total > 0 && (
                <div className={`mt-2.5 px-3 py-2 rounded-xl border text-[11px] font-bold ${
                  qrReadiness.isReady
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  {qrReadiness.isReady ? (
                    <span>
                      QR/NIS Terverifikasi: {qrReadiness.uniqueNisCount}/{qrReadiness.total} siswa memiliki NIS unik siap scan absensi.
                    </span>
                  ) : (
                    <span>
                      Peringatan sebelum cetak: {qrReadiness.duplicateNis.length > 0 ? `${qrReadiness.duplicateNis.length} NIS ganda (${qrReadiness.duplicateNis.map((d) => d.nis).join(', ')}). ` : ''}
                      {qrReadiness.missingNis.length > 0 ? `${qrReadiness.missingNis.length} siswa belum punya NIS (${qrReadiness.missingNis.map((s) => s.nama_siswa).join(', ')}).` : ''}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Pilihan Tema Desain */}
            <div>
              <label className="block text-xs font-black text-slate-700 uppercase tracking-wider mb-2">
                Pilih Tema Desain ID Card
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setThemeMode('auto')}
                  className={`p-3 rounded-2xl border text-left font-black text-xs transition-all ${
                    themeMode === 'auto'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <p className="font-black">Otomatis</p>
                  <p className="text-[10px] font-normal text-slate-500 mt-0.5">Sesuai kelas siswa</p>
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode('sd')}
                  className={`p-3 rounded-2xl border text-left font-black text-xs transition-all ${
                    themeMode === 'sd'
                      ? 'border-emerald-600 bg-emerald-900 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <p className="font-black">Tema SD Islam</p>
                  <p className="text-[10px] font-normal text-slate-300 mt-0.5">Cream Pearl &amp; Silk Curve</p>
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode('tk')}
                  className={`p-3 rounded-2xl border text-left font-black text-xs transition-all ${
                    themeMode === 'tk'
                      ? 'border-amber-500 bg-emerald-600 text-amber-200 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <p className="font-black">Tema TK Qur&apos;an</p>
                  <p className="text-[10px] font-normal text-emerald-100 mt-0.5">Cream Pearl &amp; Forest Wave</p>
                </button>
              </div>
            </div>

            {/* Opsi Unduh / Cetak */}
            <div className="space-y-3 pt-1">
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                Aksi Ekspor & Cetak Siap Pakai
              </h4>

              {/* Tombol 1: Cetak Satuan Siswa Ini (1 Halaman 9 x 6 cm) */}
              <button
                type="button"
                onClick={handleDownloadSingle}
                disabled={generatingPdf}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-slate-900 text-white font-black text-sm hover:bg-black transition-all shadow-md active:scale-98 disabled:opacity-50"
              >
                <div className="flex items-center gap-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Download size={18} />
                  </div>
                  <div>
                    <p className="font-black">Download PDF Kartu Ini (9 x 6 cm)</p>
                    <p className="text-xs text-slate-400 font-normal">Ukuran 60 x 90 mm • 1 Sisi Siap Cetak</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-400 shrink-0">Satuan</span>
              </button>

              {/* Tombol 2: Cetak Lembar Massal A4 (9 Kartu per Lembar) */}
              <button
                type="button"
                onClick={() => handleDownloadBatch(students, activeGrade)}
                disabled={generatingPdf || students.length === 0}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-emerald-700 text-white font-black text-sm hover:bg-emerald-800 transition-all shadow-md active:scale-98 disabled:opacity-50"
              >
                <div className="flex items-center gap-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Printer size={18} />
                  </div>
                  <div>
                    <p className="font-black">Cetak Massal 1 Kelas (A4 • 9 Kartu / Lembar)</p>
                    <p className="text-xs text-emerald-200 font-normal">
                      {students.length} siswa kelas {activeGrade} • Grid 3x3 Portrait + Jarak Potong 5 mm
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-full shrink-0">A4 Massal</span>
              </button>

              {/* Tombol 3: Cetak Sample Testing Acak TK & SD (5 Lembar A4 • 40 ID Card) */}
              <button
                type="button"
                onClick={handleDownloadSampleTesting}
                disabled={generatingPdf || (allStudents.length === 0 && students.length === 0)}
                className="w-full flex items-center justify-between p-4 rounded-2xl bg-indigo-700 text-white font-black text-sm hover:bg-indigo-800 transition-all shadow-md active:scale-98 disabled:opacity-50"
              >
                <div className="flex items-center gap-3 text-left">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <p className="font-black">Cetak Sample Testing (5 Lembar • 40 Kartu Acak TK &amp; SD)</p>
                    <p className="text-xs text-indigo-200 font-normal">
                      Mengambil acak hingga 40 siswa aktif TK + SD untuk uji hasil cetak sebelum serah pihak print
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-full shrink-0">Sample 5 Hal</span>
              </button>

              {/* Tombol 4: Cetak Siswa Terpilih (jika ada centang) */}
              {selectedStudents.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDownloadBatch(selectedStudents, `${activeGrade}_Terpilih`)}
                  disabled={generatingPdf}
                  className="w-full flex items-center justify-between p-4 rounded-2xl bg-amber-600 text-white font-black text-sm hover:bg-amber-700 transition-all shadow-md active:scale-98 disabled:opacity-50"
                >
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                      <Layers size={18} />
                    </div>
                    <div>
                      <p className="font-black">Cetak {selectedStudents.length} Siswa Terpilih (A4)</p>
                      <p className="text-xs text-amber-200 font-normal">9 kartu per lembar A4 portrait dengan jarak potong</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-full shrink-0">Terpilih</span>
                </button>
              )}
            </div>

            {/* Status Progress PDF */}
            {generatingPdf && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800">
                <Loader2 className="animate-spin text-emerald-600 shrink-0" size={20} />
                <p className="text-xs font-bold">{pdfProgress || 'Sedang memproses PDF kartu pelajar...'}</p>
              </div>
            )}

            {/* Petunjuk Cetak & Bahan */}
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs text-slate-600 leading-relaxed space-y-1">
              <p className="font-black text-slate-800 flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-600" /> Tips Cetak & Penggunaan:
              </p>
              <p>
                Gunakan <b>kertas foto tebal (210–260 gsm)</b> atau <b>kartu PVC inkjet</b>. Desain ini dibuat 1 sisi (single-sided). Untuk lembar A4, 9 kartu langsung dapat dipotong rapi mengikuti garis panduan putus-putus dengan jarak aman 5 mm antar kartu, lalu dimasukkan ke dalam <i>casing card holder lanyard (9 x 6 cm)</i>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL ZOOM QR CODE (Untuk kemudahan pengujian scan antar layar smartphone) */}
      {isZoomQr && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setIsZoomQr(false)}
        >
          <div
            className="bg-white rounded-3xl p-6 shadow-2xl max-w-sm w-full flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between w-full mb-3">
              <span className="text-xs font-black text-slate-400 uppercase tracking-wider">
                Mode Uji Scan Presensi
              </span>
              <button
                onClick={() => setIsZoomQr(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4 bg-white border-2 border-slate-200 rounded-2xl shadow-inner my-2">
              <img
                src={qrDataUrl}
                alt="Zoomed QR"
                className="w-56 h-56 object-contain"
              />
            </div>

            <h4 className="font-black text-slate-900 text-base mt-2 uppercase">
              {currentStudent.nama_siswa}
            </h4>
            <p className="text-xs font-mono font-bold text-emerald-700 mt-0.5">
              KODE QR: {currentQrPayload}
            </p>
            <p className="text-[11px] text-slate-400 mt-2">
              Arahkan kamera scanner ke layar ini dari jarak 15–20 cm.
            </p>

            <button
              onClick={() => setIsZoomQr(false)}
              className="mt-4 w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-black"
            >
              Tutup Tampilan QR
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
