import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  Volume2,
  RefreshCw,
  ArrowLeft,
  ArrowUp,
  Search,
  ChevronRight,
} from 'lucide-react';
import {
  JUZ30_SURAHS,
  getSurahDisplayName,
  getAyahAudioUrl,
} from '../../utils/murajaahGameEngine';

const ARABIC_FONT = { fontFamily: "'Amiri', 'Traditional Arabic', Georgia, serif" };

export function SurahSelectorView({ onSelectAndPlay, onBack }) {
  const [filterGroup, setFilterGroup] = useState('ALL'); // 'ALL' | 'short' | 'mid' | 'long'
  const [search, setSearch] = useState('');
  const [chosenSurah, setChosenSurah] = useState(JUZ30_SURAHS[JUZ30_SURAHS.length - 1]); // default An-Nas
  const [startAyah, setStartAyah] = useState(1);
  const [endAyah, setEndAyah] = useState(JUZ30_SURAHS[JUZ30_SURAHS.length - 1].ayahCount);

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return JUZ30_SURAHS.filter((s) => {
      if (filterGroup === 'short' && s.number < 106) return false;
      if (filterGroup === 'mid' && (s.number < 94 || s.number > 105)) return false;
      if (filterGroup === 'long' && s.number > 93) return false;
      if (q) {
        const name = getSurahDisplayName(s).toLowerCase();
        if (!name.includes(q) && !String(s.number).includes(q)) return false;
      }
      return true;
    });
  }, [filterGroup, search]);

  const handleChooseSurah = (s) => {
    setChosenSurah(s);
    setStartAyah(1);
    setEndAyah(s.ayahCount);
  };

  return (
    <div className="space-y-4">
      {/* Banner Header */}
      <div className="bg-white rounded-[1.75rem] p-4 sm:p-5 border-2 border-teal-100 border-b-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[10px] font-black uppercase tracking-wider mb-1">
            Murajaah Audio Berurutan
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-primary">
            Dengar &amp; Ikuti Surah
          </h2>
          <p className="text-xs text-slate-600">
            Pilih surah &amp; rentang ayat, lalu Qari akan membacakan otomatis dari awal hingga selesai.
          </p>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0"
        >
          <ArrowLeft size={14} />
          <span>Ganti Mode</span>
        </button>
      </div>

      {/* Pengaturan Surah Terpilih & Rentang Ayat */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-secondary/30 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase">Surah Dipilih</p>
            <h3 className="font-display text-lg sm:text-xl font-bold text-primary">
              QS. {chosenSurah.number}. {getSurahDisplayName(chosenSurah)} ({chosenSurah.ayahCount} Ayat)
            </h3>
          </div>

          <button
            type="button"
            onClick={() =>
              onSelectAndPlay({
                surah: chosenSurah,
                startAyah: Math.min(startAyah, endAyah),
                endAyah: Math.max(startAyah, endAyah),
              })
            }
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-primary hover:bg-primary-light text-white font-bold text-sm shadow-md transition-all"
          >
            <Play size={16} className="fill-white" />
            <span>Putar Bacaan Surah</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Dari Ayat:</label>
            <select
              value={startAyah}
              onChange={(e) => {
                const v = Number(e.target.value);
                setStartAyah(v);
                if (v > endAyah) setEndAyah(v);
              }}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-primary outline-none"
            >
              {chosenSurah.ayahs.map((a) => (
                <option key={a.n} value={a.n}>
                  Ayat {a.n}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Sampai Ayat:</label>
            <select
              value={endAyah}
              onChange={(e) => setEndAyah(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-primary outline-none"
            >
              {chosenSurah.ayahs
                .filter((a) => a.n >= startAyah)
                .map((a) => (
                  <option key={a.n} value={a.n}>
                    Ayat {a.n}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Filter & Daftar 37 Surah */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'Semua (37)' },
              { id: 'short', label: 'Pendek (106–114)' },
              { id: 'mid', label: 'Menengah (94–105)' },
              { id: 'long', label: 'Panjang (78–93)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterGroup(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  filterGroup === tab.id ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari surah..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-44 pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-72 overflow-y-auto pr-1">
          {filteredSurahs.map((s) => {
            const active = chosenSurah.number === s.number;
            return (
              <button
                key={s.number}
                type="button"
                onClick={() => handleChooseSurah(s)}
                className={`p-3 rounded-2xl border-2 text-left transition-all ${
                  active
                    ? 'border-primary bg-emerald-50/70 shadow-sm'
                    : 'border-slate-200 bg-slate-50/60 hover:border-primary/40'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                  <span>QS. {s.number}</span>
                  <span>{s.ayahCount} ayat</span>
                </div>
                <p className="font-bold text-xs sm:text-sm text-slate-900 truncate mt-0.5">
                  {getSurahDisplayName(s)}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SurahSequentialPlayer({ config, reciterId, onBack }) {
  const { surah, startAyah, endAyah } = config;
  const ayahsToPlay = useMemo(
    () => surah.ayahs.filter((a) => a.n >= startAyah && a.n <= endAyah),
    [surah, startAyah, endAyah]
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [loopSurah, setLoopSurah] = useState(false);
  const [audioError, setAudioError] = useState('');
  const audioRef = useRef(null);
  const activeCardRef = useRef(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  useEffect(() => {
    return () => stopAudio();
  }, []);

  useEffect(() => {
    if (activeCardRef.current) {
      activeCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIdx]);

  useEffect(() => {
    stopAudio();
    setAudioError('');
    if (!isPlaying) return undefined;

    const currentAyah = ayahsToPlay[activeIdx];
    if (!currentAyah) return undefined;

    let cancelled = false;
    const url = getAyahAudioUrl(reciterId, surah.number, currentAyah.n);
    const audio = new Audio(url);
    audioRef.current = audio;

    audio.onended = () => {
      if (cancelled) return;
      if (activeIdx + 1 < ayahsToPlay.length) {
        setActiveIdx((i) => i + 1);
      } else {
        setActiveIdx(0);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (!loopSurah) {
          setIsPlaying(false);
        }
      }
    };

    audio.onerror = () => {
      if (!cancelled) {
        setIsPlaying(false);
        setAudioError('Audio gagal dimuat. Periksa koneksi internet Anda.');
      }
    };

    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (!cancelled) setIsPlaying(false);
      });
    }

    return () => {
      cancelled = true;
      audio.pause();
    };
  }, [isPlaying, activeIdx, reciterId, surah.number, ayahsToPlay, loopSurah]);

  const currentAyah = ayahsToPlay[activeIdx] || ayahsToPlay[0];

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Player Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-teal-200 shadow-sm space-y-3 sticky top-16 z-20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-teal-700">
              Sedang Membaca &bull; Ayat {currentAyah?.n} dari {endAyah}
            </span>
            <h2 className="font-display text-lg sm:text-xl font-bold text-primary">
              QS. {surah.number}. {getSurahDisplayName(surah)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm ${
                isPlaying ? 'bg-amber-500 hover:bg-amber-600' : 'bg-primary hover:bg-primary-light'
              }`}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} className="fill-white" />}
              <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLoopSurah((l) => !l)}
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border ${
                loopSurah ? 'bg-emerald-50 border-emerald-400 text-emerald-800' : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
              title="Ulangi otomatis setelah selesai"
            >
              <RefreshCw size={13} />
              <span>Ulangi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopAudio();
                onBack();
              }}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              Ganti Surah
            </button>
          </div>
        </div>

        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary to-secondary-light transition-all duration-300"
            style={{ width: `${((activeIdx + 1) / ayahsToPlay.length) * 100}%` }}
          />
        </div>

        {audioError && <p className="text-xs text-rose-600 font-semibold">{audioError}</p>}
      </div>

      {/* Daftar Ayat yang Dibaca */}
      <div className="space-y-2.5 pb-6">
        {ayahsToPlay.map((a, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={a.n}
              ref={isActive ? activeCardRef : null}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                setIsPlaying(true);
              }}
              className={`w-full text-left rounded-3xl p-4 sm:p-5 border-2 transition-all space-y-2 ${
                isActive
                  ? 'border-primary bg-emerald-50/70 shadow-md ring-2 ring-emerald-200'
                  : 'border-slate-200 bg-white hover:border-primary/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                    isActive ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Ayat {a.n}
                </span>
                {isActive && isPlaying && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary">
                    <Volume2 size={13} />
                    <span>Membaca...</span>
                  </span>
                )}
              </div>

              <p dir="rtl" style={ARABIC_FONT} className="text-2xl sm:text-3xl text-right text-slate-900 leading-[2.1]">
                {a.ar}
              </p>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{a.id}</p>
            </button>
          );
        })}

        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white hover:bg-emerald-50 text-primary border-2 border-primary/25 shadow-sm text-xs sm:text-sm font-bold transition-all active:scale-95"
          >
            <ArrowUp size={15} />
            <span>Kembali ke Atas</span>
          </button>
        </div>
      </div>
    </div>
  );
}
