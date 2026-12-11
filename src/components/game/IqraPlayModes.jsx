import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Play,
  Pause,
  Volume2,
  RefreshCw,
  CheckCircle2,
  Maximize2,
  Minimize2,
  ChevronRight,
  Star,
} from 'lucide-react';
import {
  generateBalloonQuestions,
  generateMysteryBoxRounds,
  playFeedbackChime,
} from '../../utils/murajaahGameEngine';

const ARABIC_FONT = { fontFamily: "'Amiri', 'Traditional Arabic', Georgia, serif" };

// ==================== SHELL LAYAR PENUH + GUARD TOMBOL BACK ====================
export function IqraFullscreenShell({ isFullscreen, onExit, children }) {
  const [backNotice, setBackNotice] = useState(false);
  const pushedGuardRef = useRef(false);
  const exitingViaBtnRef = useRef(false);
  const noticeTimerRef = useRef(null);

  useEffect(() => {
    if (!isFullscreen) return undefined;

    if (!pushedGuardRef.current) {
      window.history.pushState({ iqraFsLock: true }, '');
      pushedGuardRef.current = true;
    }

    const onPopState = () => {
      if (exitingViaBtnRef.current) {
        exitingViaBtnRef.current = false;
        pushedGuardRef.current = false;
        return;
      }
      // Tetap kunci di layar penuh & tampilkan notifikasi untuk menekan tombol Kecilkan
      window.history.pushState({ iqraFsLock: true }, '');
      pushedGuardRef.current = true;
      setBackNotice(true);
      clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(() => setBackNotice(false), 3400);
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      clearTimeout(noticeTimerRef.current);
    };
  }, [isFullscreen]);

  const handleMinimize = () => {
    setBackNotice(false);
    onExit();
    if (pushedGuardRef.current) {
      exitingViaBtnRef.current = true;
      window.history.back();
    }
  };

  if (!isFullscreen) {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-sky-100 via-amber-50 to-emerald-100 flex flex-col items-center justify-center p-3 sm:p-6 overflow-y-auto select-none">
      {/* Dekorasi ramah anak di latar belakang layar penuh */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <motion.div
          animate={{ x: [-15, 25, -15] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-8 right-10 text-4xl sm:text-5xl opacity-45"
        >
          ☁️
        </motion.div>
        <motion.div
          animate={{ y: [-10, 12, -10], rotate: [0, 8, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-14 left-6 text-3xl sm:text-4xl opacity-55"
        >
          ⭐
        </motion.div>
        <motion.div
          animate={{ y: [10, -10, 10] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-16 right-8 text-3xl sm:text-4xl opacity-55"
        >
          🌙
        </motion.div>
      </div>

      {/* Tombol Kecilkan (Minimize): ringkas di mobile, lebih besar & jelas di web */}
      <button
        type="button"
        onClick={handleMinimize}
        className="fixed top-3 left-3 z-[60] inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl bg-white/95 hover:bg-white text-slate-700 sm:text-primary border border-slate-200 sm:border-2 sm:border-primary/30 shadow-md sm:shadow-lg text-[11px] sm:text-sm font-bold transition-all active:scale-95"
        title="Kecilkan Layar"
      >
        <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
        <span className="sm:hidden">Kecilkan</span>
        <span className="hidden sm:inline">Kecilkan Layar</span>
      </button>

      {/* Notifikasi jika pengguna menekan tombol Back di browser/HP saat layar penuh */}
      <AnimatePresence>
        {backNotice && (
          <div className="fixed top-14 sm:top-16 inset-x-3 z-[70] flex justify-center pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              className="w-full max-w-sm px-4 py-2.5 rounded-2xl bg-slate-900/95 text-white text-xs font-bold text-center shadow-xl border border-white/20"
            >
              Ketuk tombol <span className="text-amber-300">Kecilkan</span> di pojok kiri atas untuk keluar dari layar penuh.
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="relative z-10 w-full max-w-3xl my-auto pt-8 sm:pt-4">{children}</div>
    </div>
  );
}

// ==================== 1. MODE SLIDE FULLSCREEN + ASOSIASI BENDA ====================
export function IqraSlideView({
  pack,
  letters,
  sfxEnabled,
  playIqraPromptAudio,
  stopAudio,
  onBack,
}) {
  const [slideLetterIdx, setSlideLetterIdx] = useState(0);
  const [slideRepeat, setSlideRepeat] = useState(1);
  const [slidePlaying, setSlidePlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const currentLetter = letters[slideLetterIdx % letters.length];
  const glyph = pack.useFathah ? currentLetter.fathah : currentLetter.ar;
  const label = pack.useFathah ? currentLetter.fathahRead : currentLetter.name;

  // Putar suara tuntas + jeda 2.2 detik, ulang 3x per huruf
  useEffect(() => {
    if (!letters.length || !slidePlaying) return undefined;
    let cancelled = false;
    let pauseTimer = null;
    let safetyTimer = null;

    const advance = () => {
      if (cancelled) return;
      clearTimeout(safetyTimer);
      pauseTimer = setTimeout(() => {
        if (cancelled) return;
        if (slideRepeat < 3) {
          setSlideRepeat((r) => r + 1);
        } else {
          setSlideRepeat(1);
          setSlideLetterIdx((idx) => (idx + 1) % letters.length);
        }
      }, 2200);
    };

    safetyTimer = setTimeout(advance, 5000);
    playIqraPromptAudio(currentLetter.id, label, advance);

    return () => {
      cancelled = true;
      clearTimeout(pauseTimer);
      clearTimeout(safetyTimer);
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slidePlaying, slideLetterIdx, slideRepeat, pack.id, sfxEnabled]);

  return (
    <IqraFullscreenShell isFullscreen={isFullscreen} onExit={() => setIsFullscreen(false)}>
      <div className={isFullscreen ? 'max-w-xl mx-auto space-y-4' : 'max-w-xl mx-auto space-y-3 sm:space-y-4'}>
        {/* Tombol Kontrol Jeda di pojok kanan atas saat Fullscreen */}
        {isFullscreen && (
          <div className="fixed top-3 right-3 z-[60]">
            <button
              type="button"
              onClick={() => setSlidePlaying((p) => !p)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold shadow-md ${
                slidePlaying ? 'bg-amber-500 text-white' : 'bg-primary text-white'
              }`}
            >
              {slidePlaying ? <Pause size={12} /> : <Play size={12} className="fill-white" />}
              <span>{slidePlaying ? 'Jeda' : 'Putar'}</span>
            </button>
          </div>
        )}

        {/* Toolbar Normal (non-fullscreen) */}
        {!isFullscreen && (
          <div className="bg-white rounded-2xl p-3 sm:p-4 border-2 border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block text-[10px] font-black uppercase tracking-wider text-sky-700 truncate">
                {pack.badge} &bull; Ulang 3x / Huruf
              </span>
              <h2 className="font-display text-sm sm:text-lg font-bold text-primary truncate">{pack.title}</h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold transition-all"
                title="Perbesar Layar"
              >
                <Maximize2 size={14} />
                <span className="hidden sm:inline">Perbesar</span>
              </button>

              <button
                type="button"
                onClick={() => setSlidePlaying((p) => !p)}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold shadow-sm transition-all ${
                  slidePlaying ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-primary hover:bg-primary-light text-white'
                }`}
              >
                {slidePlaying ? <Pause size={14} /> : <Play size={14} className="fill-white" />}
                <span>{slidePlaying ? 'Jeda' : 'Putar'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  onBack();
                }}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Kembali
              </button>
            </div>
          </div>
        )}

      {/* Kartu Slide Utama dengan Animasi Ramah Anak */}
      <motion.div
        key={`${currentLetter.id}-${slideRepeat}`}
        initial={{ scale: 0.9, y: 12, opacity: 0.7 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        onClick={() => playIqraPromptAudio(currentLetter.id, label)}
        className={`relative z-10 cursor-pointer w-full ${
          isFullscreen ? 'max-w-lg py-10 px-6 sm:p-12' : 'px-5 py-6 sm:p-10'
        } rounded-[2.2rem] bg-gradient-to-br ${currentLetter.color} text-white shadow-2xl border-4 border-white/80 text-center space-y-3 sm:space-y-4 select-none`}
      >
        <div className="flex items-center justify-between text-[11px] sm:text-xs font-black uppercase tracking-wider text-white/95">
          <span>Huruf {(slideLetterIdx % letters.length) + 1} / {letters.length}</span>
          <span className="px-3 py-1 rounded-full bg-white/25">Ulangan {slideRepeat} / 3</span>
        </div>

        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 0.6 }}
          dir="rtl"
          style={ARABIC_FONT}
          className={`${isFullscreen ? 'text-8xl sm:text-[10rem]' : 'text-7xl sm:text-9xl'} leading-none py-2 drop-shadow-md`}
        >
          {glyph}
        </motion.div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-block text-xl sm:text-3xl font-black tracking-wide bg-white/25 px-6 py-1.5 rounded-full">
            {label}
          </span>
          {currentLetter.assoc && (
            <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold bg-white/20 px-4 py-1.5 rounded-full">
              <span>{currentLetter.assoc.icon}</span>
              <span>{currentLetter.assoc.word}</span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 pt-1">
          {[1, 2, 3].map((r) => (
            <span
              key={r}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                r === slideRepeat ? 'w-8 bg-white shadow' : r < slideRepeat ? 'w-2.5 bg-white/80' : 'w-2.5 bg-white/30'
              }`}
            />
          ))}
        </div>
      </motion.div>

      {/* Navigasi Bawah (tampil saat non-fullscreen, atau kontrol ringkas di fullscreen) */}
      <div className={`relative z-10 w-full ${isFullscreen ? 'max-w-lg' : ''} space-y-2.5`}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSlideRepeat(1);
              setSlideLetterIdx((idx) => (idx - 1 + letters.length) % letters.length);
            }}
            className="flex-1 py-2.5 rounded-2xl bg-white/95 border-2 border-slate-200 hover:bg-white text-slate-700 text-xs font-bold shadow-sm"
          >
            &larr; Sebelumnya
          </button>
          <button
            type="button"
            onClick={() => {
              setSlideRepeat(1);
              setSlideLetterIdx((idx) => (idx + 1) % letters.length);
            }}
            className="flex-1 py-2.5 rounded-2xl bg-white/95 border-2 border-slate-200 hover:bg-white text-slate-700 text-xs font-bold shadow-sm"
          >
            Berikutnya &rarr;
          </button>
        </div>

        {!isFullscreen && (
          <div className="flex flex-wrap justify-center gap-1.5" dir="rtl">
            {letters.map((l, idx) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setSlideRepeat(1);
                  setSlideLetterIdx(idx);
                }}
                className={`w-8 h-8 rounded-xl text-sm font-bold transition-all ${
                  idx === slideLetterIdx % letters.length
                    ? 'bg-primary text-white shadow'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-primary'
                }`}
                style={ARABIC_FONT}
              >
                {pack.useFathah ? l.fathah : l.ar}
              </button>
            ))}
          </div>
        )}
      </div>
      </div>
    </IqraFullscreenShell>
  );
}

// ==================== 2. GAME TANGKAP BALON HURUF ====================
export function IqraBalloonGame({ pack, sfxEnabled, playIqraPromptAudio, stopAudio, onComplete, onBack }) {
  const [questions, setQuestions] = useState(() => generateBalloonQuestions({ packId: pack.id, count: 5 }));
  const [idx, setIdx] = useState(0);
  const [poppedId, setPoppedId] = useState(null);
  const [wiggleId, setWiggleId] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const q = questions[idx];

  useEffect(() => {
    if (!q || done) return undefined;
    const t = setTimeout(() => {
      playIqraPromptAudio(q.targetId, `Cari huruf ${q.targetLabel}`);
    }, 220);
    return () => {
      clearTimeout(t);
      if (stopAudio) stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, q?.uid, done]);

  const handleTapBalloon = (b) => {
    if (poppedId || done) return;
    if (b.isCorrect) {
      setPoppedId(b.id);
      playFeedbackChime(true, sfxEnabled);
      setScore((s) => s + 10);
      setTimeout(() => {
        setPoppedId(null);
        if (idx + 1 >= questions.length) {
          setDone(true);
          if (onComplete) onComplete(questions.length, score + 10);
        } else {
          setIdx((i) => i + 1);
        }
      }, 900);
    } else {
      setWiggleId(b.id);
      playFeedbackChime(false, sfxEnabled);
      setTimeout(() => setWiggleId(null), 500);
    }
  };

  if (done) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-[2rem] p-6 sm:p-8 border-2 border-amber-200 shadow-lg text-center space-y-4">
        <div className="text-5xl">🎈🌟</div>
        <h3 className="font-display text-2xl font-bold text-primary">Hore! Semua Balon Tertangkap!</h3>
        <p className="text-sm text-slate-600">Hebat sekali sudah menangkap {questions.length} huruf dengan benar.</p>
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              setQuestions(generateBalloonQuestions({ packId: pack.id, count: 5 }));
              setIdx(0);
              setScore(0);
              setDone(false);
            }}
            className="flex-1 py-3 rounded-2xl bg-primary text-white font-bold text-sm"
          >
            Main Lagi
          </button>
          <button
            type="button"
            onClick={onBack}
            className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 font-bold text-sm"
          >
            Kembali
          </button>
        </div>
      </div>
    );
  }

  return (
    <IqraFullscreenShell isFullscreen={isFullscreen} onExit={() => setIsFullscreen(false)}>
      <div className="max-w-xl mx-auto space-y-4">
        <div className="bg-white rounded-2xl p-3.5 border-2 border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase text-sky-700">Tangkap Balon &bull; {idx + 1}/{questions.length}</span>
            <h3 className="font-display text-lg sm:text-xl font-bold text-primary">
              Cari Balon: “{q.targetLabel}”
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            {!isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold"
                title="Perbesar Layar"
              >
                <Maximize2 size={14} />
                <span className="hidden sm:inline">Perbesar</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => playIqraPromptAudio(q.targetId, `Cari huruf ${q.targetLabel}`)}
              className="p-2.5 rounded-xl bg-primary text-white"
              title="Ucapkan lagi"
            >
              <Volume2 size={16} />
            </button>
            {!isFullscreen && (
              <button
                type="button"
                onClick={onBack}
                className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Kembali
              </button>
            )}
          </div>
        </div>

      {/* Area Langit Balon Melayang */}
      <div className="relative rounded-[2rem] bg-gradient-to-b from-sky-200/80 via-sky-50 to-emerald-50 border-4 border-white shadow-inner p-4 sm:p-6 min-h-[300px] sm:min-h-[340px] flex items-center justify-around gap-2 overflow-hidden">
        {q.balloons.map((b, bIdx) => {
          const isPopped = poppedId === b.id;
          const isWiggling = wiggleId === b.id;
          return (
            <motion.button
              key={`${q.uid}-${b.id}`}
              type="button"
              animate={
                isPopped
                  ? { scale: [1, 1.35, 0], opacity: [1, 1, 0] }
                  : isWiggling
                  ? { x: [-8, 8, -6, 6, 0] }
                  : { y: [bIdx % 2 === 0 ? -16 : 16, bIdx % 2 === 0 ? 16 : -16, bIdx % 2 === 0 ? -16 : 16] }
              }
              transition={
                isPopped || isWiggling
                  ? { duration: 0.45 }
                  : { duration: 3.2 + bIdx * 0.5, repeat: Infinity, ease: 'easeInOut' }
              }
              onClick={() => handleTapBalloon(b)}
              className="flex flex-col items-center cursor-pointer select-none focus:outline-none"
            >
              <div
                className={`w-24 h-28 sm:w-28 sm:h-32 rounded-[50%_50%_46%_46%] bg-gradient-to-br ${b.color} text-white shadow-xl border-4 border-white/70 flex items-center justify-center relative`}
              >
                <span dir="rtl" style={ARABIC_FONT} className="text-5xl sm:text-6xl leading-none drop-shadow">
                  {b.glyph}
                </span>
                <div className="w-3 h-2 bg-white/50 rounded-b-full absolute -bottom-2" />
              </div>
              <div className="w-0.5 h-10 bg-slate-400/60 mt-1" />
            </motion.button>
          );
        })}

        {poppedId && (
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1.1, opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div className="px-5 py-2.5 rounded-full bg-white/95 shadow-xl border-2 border-emerald-300 text-emerald-700 font-black text-base sm:text-lg">
              🌟 Hebat! Huruf {q.targetLabel}!
            </div>
          </motion.div>
        )}
      </div>
    </div>
    </IqraFullscreenShell>
  );
}

// ==================== 3. KOTAK KEJUTAN (MYSTERY BOX HURUF) ====================
export function IqraMysteryBoxView({ pack, sfxEnabled, playIqraPromptAudio, stopAudio, onBack }) {
  const [rounds, setRounds] = useState(() => generateMysteryBoxRounds({ packId: pack.id, count: 6 }));
  const [roundIdx, setRoundIdx] = useState(0);
  const [openedIds, setOpenedIds] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    return () => {
      if (stopAudio) stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentRound = rounds[roundIdx] || rounds[0];
  const allOpened = currentRound.boxes.every((b) => openedIds.includes(b.id));

  const handleOpenBox = (box) => {
    if (!openedIds.includes(box.id)) {
      setOpenedIds((prev) => [...prev, box.id]);
      playFeedbackChime(true, sfxEnabled);
    }
    playIqraPromptAudio(box.id, box.label);
  };

  return (
    <IqraFullscreenShell isFullscreen={isFullscreen} onExit={() => setIsFullscreen(false)}>
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 border-2 border-rose-100 shadow-sm flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase text-rose-600">Kotak Kejutan &bull; {pack.title}</span>
            <h3 className="font-display text-base sm:text-xl font-bold text-primary">
              Ketuk Kotaknya untuk Melihat Kejutan!
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold"
                title="Perbesar Layar"
              >
                <Maximize2 size={14} />
                <span className="hidden sm:inline">Perbesar</span>
              </button>
            )}
            {!isFullscreen && (
              <button
                type="button"
                onClick={onBack}
                className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Kembali
              </button>
            )}
          </div>
        </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {currentRound.boxes.map((box, i) => {
          const isOpen = openedIds.includes(box.id);
          return (
            <motion.button
              key={`${currentRound.uid}-${box.id}`}
              type="button"
              whileTap={{ scale: 0.94 }}
              animate={isOpen ? { rotateY: [0, 12, 0], scale: [0.95, 1.03, 1] } : { y: [0, -5, 0] }}
              transition={isOpen ? { duration: 0.35 } : { duration: 2.2 + i * 0.3, repeat: Infinity }}
              onClick={() => handleOpenBox(box)}
              className={`rounded-3xl p-6 min-h-[190px] sm:min-h-[230px] border-4 shadow-lg flex flex-col items-center justify-center gap-2 transition-all ${
                isOpen
                  ? `bg-gradient-to-br ${box.color} text-white border-white/80`
                  : 'bg-gradient-to-br from-rose-400 via-amber-400 to-amber-500 text-white border-white'
              }`}
            >
              {isOpen ? (
                <>
                  <span dir="rtl" style={ARABIC_FONT} className="text-6xl sm:text-7xl leading-none drop-shadow">
                    {box.glyph}
                  </span>
                  <span className="text-lg font-black bg-white/25 px-4 py-0.5 rounded-full">{box.label}</span>
                  {box.assoc && (
                    <span className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full">
                      {box.assoc.icon} {box.assoc.word}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="text-5xl sm:text-6xl drop-shadow">🎁</span>
                  <span className="text-sm font-black bg-white/25 px-4 py-1 rounded-full">Buka Kado!</span>
                </>
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={() => {
            setOpenedIds([]);
            if (roundIdx + 1 >= rounds.length) {
              setRounds(generateMysteryBoxRounds({ packId: pack.id, count: 6 }));
              setRoundIdx(0);
            } else {
              setRoundIdx((r) => r + 1);
            }
          }}
          className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm shadow-md transition-all ${
            allOpened
              ? 'bg-primary hover:bg-primary-light text-white'
              : 'bg-white border-2 border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <RefreshCw size={16} />
          <span>{allOpened ? 'Buka 3 Kado Baru!' : 'Acak Kado Lainnya'}</span>
        </button>
      </div>
    </div>
    </IqraFullscreenShell>
  );
}

// ==================== 4. JEJAK JARI / TEBALKAN HURUF (TRACING CANVAS) ====================
const INK_COLORS = [
  { id: 'emerald', label: 'Hijau', hex: '#059669' },
  { id: 'amber', label: 'Emas', hex: '#D97706' },
  { id: 'sky', label: 'Biru', hex: '#0284C7' },
  { id: 'rose', label: 'Merah', hex: '#E11D48' },
];

export function IqraTracingView({ pack, letters, playIqraPromptAudio, stopAudio, onBack }) {
  const [letterIdx, setLetterIdx] = useState(0);
  const [inkColor, setInkColor] = useState(INK_COLORS[0].hex);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);

  const currentLetter = letters[letterIdx % letters.length];
  const glyph = pack.useFathah ? currentLetter.fathah : currentLetter.ar;
  const label = pack.useFathah ? currentLetter.fathahRead : currentLetter.name;

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  useEffect(() => {
    clearCanvas();
    playIqraPromptAudio(currentLetter.id, label);
    return () => {
      if (stopAudio) stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letterIdx, pack.id]);

  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawingRef.current = true;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = inkColor;
  };

  const moveDraw = (e) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  return (
    <IqraFullscreenShell isFullscreen={isFullscreen} onExit={() => setIsFullscreen(false)}>
      <div className="max-w-lg mx-auto space-y-3.5">
        <div className="bg-white rounded-2xl p-3.5 border-2 border-purple-100 shadow-sm flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase text-purple-700">Jejak Jari &bull; {label}</span>
            <h3 className="font-display text-base sm:text-lg font-bold text-primary">
              Tebalkan Huruf dengan Jarimu!
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold"
                title="Perbesar Layar"
              >
                <Maximize2 size={14} />
                <span className="hidden sm:inline">Perbesar</span>
              </button>
            )}
            {!isFullscreen && (
              <button
                type="button"
                onClick={onBack}
                className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Kembali
              </button>
            )}
          </div>
        </div>

      {/* Papan Tulis Kanvas dengan Panduan Huruf */}
      <div className="relative bg-white rounded-[2rem] border-4 border-amber-200 shadow-md overflow-hidden aspect-square w-full max-w-[340px] mx-auto flex items-center justify-center">
        {/* Panduan huruf samar di belakang kanvas */}
        <span
          dir="rtl"
          style={ARABIC_FONT}
          className="text-[11rem] sm:text-[13rem] text-primary/15 leading-none select-none pointer-events-none"
        >
          {glyph}
        </span>

        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          onMouseDown={startDraw}
          onMouseMove={moveDraw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={moveDraw}
          onTouchEnd={endDraw}
          className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
        />

        <button
          type="button"
          onClick={() => playIqraPromptAudio(currentLetter.id, label)}
          className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-primary/90 text-white text-xs font-bold inline-flex items-center gap-1 shadow"
        >
          <Volume2 size={14} />
          <span>{label}</span>
        </button>
      </div>

      {/* Pilihan Warna & Aksi */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500">Warna:</span>
          {INK_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setInkColor(c.hex)}
              style={{ backgroundColor: c.hex }}
              className={`w-7 h-7 rounded-full border-2 transition-transform ${
                inkColor === c.hex ? 'border-slate-900 scale-110' : 'border-white shadow'
              }`}
              title={c.label}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={clearCanvas}
          className="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
        >
          Hapus Coretan
        </button>
      </div>

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setLetterIdx((i) => (i - 1 + letters.length) % letters.length)}
          className="flex-1 py-2.5 rounded-2xl bg-white border-2 border-slate-200 text-slate-700 text-xs font-bold"
        >
          &larr; Huruf Sebelumnya
        </button>
        <button
          type="button"
          onClick={() => setLetterIdx((i) => (i + 1) % letters.length)}
          className="flex-1 py-2.5 rounded-2xl bg-primary text-white text-xs font-bold inline-flex items-center justify-center gap-1"
        >
          <span>Huruf Berikutnya</span>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
    </IqraFullscreenShell>
  );
}
