import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, MessageCircle, School, BookOpen, Award, ExternalLink } from 'lucide-react';
import PPDBForm from './components/PPDBForm';
import { DEFAULT_PPDB_SETTINGS, getPpdbSettings } from './services/gsheet';

export default function PPDBPage() {
  const [ppdbSettings, setPpdbSettings] = useState(DEFAULT_PPDB_SETTINGS);

  useEffect(() => {
    let cancelled = false;
    getPpdbSettings().then((res) => {
      if (!cancelled && res?.settings) {
        setPpdbSettings(res.settings);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const { academicYear, openTk, openSd } = ppdbSettings;

  const statusDescription =
    openTk && openSd ? (
      <>
        Pendaftaran online Tahun Ajaran <b>{academicYear}</b> dibuka untuk jenjang <b>TK Islam</b> dan <b>SD Islam</b>.
      </>
    ) : openTk && !openSd ? (
      <>
        Pendaftaran online Tahun Ajaran <b>{academicYear}</b> saat ini dibuka untuk jenjang <b>TK Islam</b> (jenjang <b>SD Islam</b> sudah ditutup).
      </>
    ) : !openTk && openSd ? (
      <>
        Pendaftaran online Tahun Ajaran <b>{academicYear}</b> saat ini dibuka untuk jenjang <b>SD Islam</b> (jenjang <b>TK Islam</b> sudah ditutup).
      </>
    ) : (
      <>
        Pendaftaran online Tahun Ajaran <b>{academicYear}</b> untuk jenjang <b>TK &amp; SD Islam</b> saat ini telah ditutup.
      </>
    );

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      {/* Header Ringkas */}
      <header className="bg-white/90 backdrop-blur-md border-b border-primary/10 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src="/avatars/logo-sd.png"
              alt="Logo Sekolah Islam Imam Syafi'i"
              className="w-10 h-10 object-contain"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-secondary">
                Yayasan Nashirus Sunnah Percut
              </p>
              <h1 className="font-display text-sm sm:text-base font-bold text-primary leading-tight">
                PPDB TK &amp; SD Islam Imam Syafi’i ({academicYear})
              </h1>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Beranda</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Info Ringkas Kiri */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-gradient-to-br from-primary via-primary to-forest text-ivory rounded-[2rem] p-6 sm:p-7 shadow-xl space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-secondary-light text-[11px] font-black uppercase tracking-wider">
                Penerimaan Siswa Baru &bull; TA {academicYear}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                Bergabung Bersama Keluarga Besar Imam Syafi’i
              </h2>
              <p className="text-ivory/85 text-xs sm:text-sm leading-relaxed">
                Membina generasi Qur’ani berakhlak mulia untuk jenjang <b>TK Islam</b> dan <b>SD Islam Imam Syafi’i</b>.
              </p>

              <div className="space-y-2.5 pt-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <School size={16} className="text-secondary-light shrink-0 mt-0.5" />
                  <span>{statusDescription}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="text-secondary-light shrink-0 mt-0.5" />
                  <span>Pendaftaran mudah &amp; cepat — tanpa perlu membuat akun.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin size={16} className="text-secondary-light shrink-0 mt-0.5" />
                  <span>Jl. Lembaga Dusun II, Desa Tanjung Rejo, Kec. Percut Sei Tuan.</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black uppercase tracking-wider text-primary">Profil Singkat Sekolah</p>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-secondary hover:underline"
                >
                  <span>Profil Lengkap</span>
                  <ExternalLink size={11} />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
                  <p className="font-black text-amber-900 inline-flex items-center gap-1">
                    <BookOpen size={12} /> TK Qur’an
                  </p>
                  <p className="text-slate-600 mt-0.5">Hafalan surat pendek, adab harian, &amp; calistung ceria.</p>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <p className="font-black text-emerald-900 inline-flex items-center gap-1">
                    <Award size={12} /> SD Islam
                  </p>
                  <p className="text-slate-600 mt-0.5">Kurikulum Merdeka, Tahfidz 3 Juz, Bahasa Arab &amp; Adab.</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Jika ada yang ingin ditanyakan seputar pendaftaran TK/SD, jadwal observasi, atau syarat berkas, silakan hubungi kontak WhatsApp Panitia PPDB: <b>0831-2575-5134</b>.
              </p>
              <a
                href="https://wa.me/6283125755134?text=Assalamu'alaikum%2C%20saya%20ingin%20bertanya%20seputar%20PPDB%20Sekolah%20Islam%20Imam%20Syafi'i"
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-colors"
              >
                <MessageCircle size={15} />
                <span>Chat WhatsApp (0831-2575-5134)</span>
              </a>
            </div>
          </div>

          {/* Form PPDB Kanan */}
          <div className="lg:col-span-7">
            <PPDBForm inline ppdbSettings={ppdbSettings} />
          </div>
        </div>
      </main>
    </div>
  );
}
