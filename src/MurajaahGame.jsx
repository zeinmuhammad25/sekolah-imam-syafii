import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Star,
  Award,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ChevronRight,
  BookOpen,
  Layers,
  SlidersHorizontal,
  Heart,
  Maximize2,
} from 'lucide-react';
import {
  JUZ30_SURAHS,
  GAME_MODES,
  LEVEL_PACKS,
  RECITERS,
  IQRA_PACKS,
  findModeBySlug,
  getSurahDisplayName,
  getAyahAudioUrl,
  getIqraAudioUrl,
  playFeedbackChime,
  speakIqraSound,
  resolveIqraLetters,
  generateGameQuestions,
  generateIqraQuestions,
  computeStars,
  loadLocalProgress,
  saveLocalProgress,
} from './utils/murajaahGameEngine';
import {
  IqraFullscreenShell,
  IqraSlideView,
  IqraBalloonGame,
  IqraMysteryBoxView,
  IqraTracingView,
} from './components/game/IqraPlayModes';
import {
  SurahSelectorView,
  SurahSequentialPlayer,
} from './components/game/SurahPlayerView';

const QUESTION_COUNTS = [5, 8, 10];
const ARABIC_FONT = { fontFamily: "'Amiri', 'Traditional Arabic', Georgia, serif" };

const MODE_VISUALS = {
  sambung: {
    emoji: '📖',
    cardClass: 'border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-white hover:border-emerald-400',
    badgeClass: 'bg-emerald-600 text-white',
  },
  tebak_surah: {
    emoji: '🕌',
    cardClass: 'border-sky-200 bg-gradient-to-br from-sky-50/80 to-white hover:border-sky-400',
    badgeClass: 'bg-sky-600 text-white',
  },
  susun_ayat: {
    emoji: '🧩',
    cardClass: 'border-amber-200 bg-gradient-to-br from-amber-50/80 to-white hover:border-amber-400',
    badgeClass: 'bg-amber-500 text-white',
  },
  lengkapi_kata: {
    emoji: '✏️',
    cardClass: 'border-purple-200 bg-gradient-to-br from-purple-50/80 to-white hover:border-purple-400',
    badgeClass: 'bg-purple-600 text-white',
  },
  iqra: {
    emoji: '🌟',
    cardClass: 'border-rose-200 bg-gradient-to-br from-rose-50/80 via-amber-50/50 to-white hover:border-rose-400',
    badgeClass: 'bg-rose-500 text-white',
  },
  dengar_surah: {
    emoji: '🎧',
    cardClass: 'border-teal-200 bg-gradient-to-br from-teal-50/80 to-white hover:border-teal-400',
    badgeClass: 'bg-teal-600 text-white',
  },
};

export default function MurajaahGame() {
  const navigate = useNavigate();
  const { modeSlug, stage, subStage } = useParams();

  const activeModeObj = modeSlug ? findModeBySlug(modeSlug) : null;
  const isIqraMode = activeModeObj?.id === 'iqra';
  const isDengarSurahMode = activeModeObj?.id === 'dengar_surah';
  const activeIqraPack = isIqraMode && stage ? IQRA_PACKS.find((p) => p.id === stage) || null : null;

  const [progress, setProgress] = useState(() => loadLocalProgress());

  // Pengaturan tingkat / surah / paket Iqra
  const [selectedLevel, setSelectedLevel] = useState('level-1');
  const [customSurahs, setCustomSurahs] = useState([112, 113, 114]);
  const [questionCount, setQuestionCount] = useState(8);
  const [selectedIqraPack, setSelectedIqraPack] = useState('iqra-1');

  // State sesi aktif
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  // State per soal
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);

  // State khusus Mode Susun Ayat
  const [puzzlePlaced, setPuzzlePlaced] = useState([]);
  const [puzzleMistakes, setPuzzleMistakes] = useState(0);
  const [wrongCardId, setWrongCardId] = useState(null);

  // State khusus Mode Iqra Eksplorasi, Layar Penuh & Dengar Surah
  const [activeIqraCardId, setActiveIqraCardId] = useState(null);
  const [iqraExploreFullscreen, setIqraExploreFullscreen] = useState(false);
  const [iqraQuizFullscreen, setIqraQuizFullscreen] = useState(false);
  const [surahPlayerConfig, setSurahPlayerConfig] = useState(null);

  // Result state
  const [lastEarnedStars, setLastEarnedStars] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  // Audio player tunggal agar tidak tumpang tindih
  const audioRef = useRef(null);
  const iqraAudioTokenRef = useRef(0);
  const [playingAudioId, setPlayingAudioId] = useState(null);
  const [audioError, setAudioError] = useState('');

  const stopAudio = () => {
    iqraAudioTokenRef.current += 1;
    if (audioRef.current) {
      try {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {
        /* skip */
      }
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch { /* skip */ }
    }
    setPlayingAudioId(null);
  };

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, []);

  useEffect(() => {
    stopAudio();
    setAudioError('');
    setIqraExploreFullscreen(false);
    setIqraQuizFullscreen(false);
  }, [modeSlug, stage, subStage]);

  if (modeSlug && !activeModeObj) {
    return <Navigate to="/game" replace />;
  }
  if (isIqraMode && stage && !activeIqraPack) {
    return <Navigate to="/game/iqra" replace />;
  }

  const isPlayingStage = isIqraMode ? subStage === 'main' : !isDengarSurahMode && stage === 'main';
  const isResultStage = isIqraMode ? subStage === 'hasil' : !isDengarSurahMode && stage === 'hasil';
  const isExploreIqraStage = isIqraMode && Boolean(activeIqraPack) && subStage === 'eksplorasi';
  const isSlideIqraStage = isIqraMode && Boolean(activeIqraPack) && subStage === 'slide';
  const isBalonIqraStage = isIqraMode && Boolean(activeIqraPack) && subStage === 'balon';
  const isKadoIqraStage = isIqraMode && Boolean(activeIqraPack) && subStage === 'kado';
  const isJejakIqraStage = isIqraMode && Boolean(activeIqraPack) && subStage === 'jejak';
  const isDengarSurahPlayStage = isDengarSurahMode && stage === 'main';
  const effectiveIqraPackId = activeIqraPack?.id || selectedIqraPack;

  useEffect(() => {
    if ((isPlayingStage || isResultStage) && questions.length === 0 && activeModeObj) {
      navigate(
        isIqraMode && activeIqraPack
          ? `/game/iqra/${activeIqraPack.id}`
          : `/game/${activeModeObj.slug}`,
        { replace: true }
      );
    }
    if (isDengarSurahPlayStage && !surahPlayerConfig) {
      navigate('/game/dengar-surah', { replace: true });
    }
  }, [isPlayingStage, isResultStage, isDengarSurahPlayStage, surahPlayerConfig, questions.length, activeModeObj, isIqraMode, activeIqraPack, navigate]);

  const playAyahAudio = (surahNumber, ayahNumber, audioTag) => {
    setAudioError('');
    if (playingAudioId === audioTag && audioRef.current && !audioRef.current.paused) {
      stopAudio();
      return;
    }

    stopAudio();
    const url = getAyahAudioUrl(progress.reciterId, surahNumber, ayahNumber);
    try {
      const audio = new Audio(url);
      audioRef.current = audio;
      setPlayingAudioId(audioTag);

      audio.onended = () => {
        setPlayingAudioId((prev) => (prev === audioTag ? null : prev));
      };
      audio.onerror = () => {
        setPlayingAudioId(null);
        setAudioError('Audio ayat gagal dimuat. Pastikan koneksi internet aktif atau coba ganti Qari.');
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setPlayingAudioId(null);
        });
      }
    } catch {
      setPlayingAudioId(null);
      setAudioError('Browser tidak dapat memutar audio saat ini.');
    }
  };

  const updateProgressSetting = (patch) => {
    setProgress((prev) => {
      const next = { ...prev, ...patch };
      saveLocalProgress(next);
      return next;
    });
  };

  const totalCollectedStars = useMemo(() => {
    return Object.values(progress.bestStars || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }, [progress.bestStars]);

  const currentQuestion = questions[currentIdx] || null;
  const iqraExploreData = useMemo(() => resolveIqraLetters(effectiveIqraPackId), [effectiveIqraPackId]);

  // Selalu gunakan rekaman audio MP3/M4A Hijaiyah asli (bedakan Iqra 1 Fathah vs Langkah 1-4) & cegah 2 suara beradu
  const playIqraPromptAudio = (letterId, spokenText, onFinished, useFathah = iqraExploreData.pack.useFathah) => {
    stopAudio();
    const myToken = ++iqraAudioTokenRef.current;
    let finishedCalled = false;
    const notifyDone = () => {
      if (finishedCalled || iqraAudioTokenRef.current !== myToken) return;
      finishedCalled = true;
      if (typeof onFinished === 'function') onFinished();
    };

    if (!progress.sfxEnabled) {
      notifyDone();
      return;
    }

    if (letterId) {
      try {
        const audio = new Audio(getIqraAudioUrl(letterId, useFathah));
        audioRef.current = audio;
        audio.onended = () => notifyDone();
        audio.onerror = () => {
          if (iqraAudioTokenRef.current !== myToken) return;
          speakIqraSound(spokenText, true);
          setTimeout(notifyDone, 1200);
        };
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch((err) => {
            if (iqraAudioTokenRef.current !== myToken || err?.name === 'AbortError') return;
            speakIqraSound(spokenText, true);
            setTimeout(notifyDone, 1200);
          });
        }
        return;
      } catch {
        // fallback ke TTS
      }
    }
    if (iqraAudioTokenRef.current === myToken) {
      speakIqraSound(spokenText, true);
      setTimeout(notifyDone, 1200);
    }
  };

  // (Slide loop timer kini ditangani di dalam IqraSlideView)
  useEffect(() => {
    if (isDengarSurahPlayStage && !surahPlayerConfig) {
      navigate('/game/dengar-surah', { replace: true });
    }
  }, [isDengarSurahPlayStage, surahPlayerConfig, navigate]);

  // Auto-play audio saat soal baru muncul
  useEffect(() => {
    if (!isPlayingStage || !currentQuestion || !progress.autoPlayAudio) return;
    if (
      currentQuestion.mode === 'sambung' ||
      currentQuestion.mode === 'tebak_surah' ||
      currentQuestion.mode === 'lengkapi_kata'
    ) {
      const timer = setTimeout(() => {
        playAyahAudio(
          currentQuestion.surahNumber,
          currentQuestion.promptAyah.n,
          `prompt-${currentQuestion.uid}`
        );
      }, 260);
      return () => {
        clearTimeout(timer);
        stopAudio();
      };
    }
    if (currentQuestion.mode === 'iqra') {
      const timer = setTimeout(() => {
        playIqraPromptAudio(currentQuestion.targetId, `Cari huruf ${currentQuestion.targetLabel}`);
      }, 220);
      return () => {
        clearTimeout(timer);
        stopAudio();
      };
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlayingStage, currentIdx, currentQuestion?.uid]);

  const startSession = () => {
    if (!activeModeObj) return;
    stopAudio();

    const generated =
      isIqraMode
        ? generateIqraQuestions({ packId: effectiveIqraPackId, count: 5 })
        : generateGameQuestions({
            mode: activeModeObj.id,
            levelId: selectedLevel,
            customSurahNumbers: customSurahs,
            count: questionCount,
          });

    if (generated.length === 0) return;

    setQuestions(generated);
    setCurrentIdx(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setPuzzlePlaced([]);
    setPuzzleMistakes(0);
    setWrongCardId(null);
    setAudioError('');
    navigate(isIqraMode ? `/game/iqra/${effectiveIqraPackId}/main` : `/game/${activeModeObj.slug}/main`);
  };

  const finishSession = (finalCorrect, finalScore) => {
    if (!activeModeObj) return;
    stopAudio();
    const totalQ = questions.length;
    const stars = computeStars(finalCorrect, totalQ);
    const subKey = isIqraMode ? effectiveIqraPackId : selectedLevel;
    const key = `${activeModeObj.id}_${subKey}`;
    const prevBestStars = progress.bestStars?.[key] || 0;
    const prevBestScore = progress.bestScores?.[key] || 0;

    setLastEarnedStars(stars);
    setIsNewRecord(stars > prevBestStars || finalScore > prevBestScore);

    const nextProgress = {
      ...progress,
      totalSessions: (progress.totalSessions || 0) + 1,
      totalCorrect: (progress.totalCorrect || 0) + finalCorrect,
      bestStars: {
        ...progress.bestStars,
        [key]: Math.max(prevBestStars, stars),
      },
      bestScores: {
        ...progress.bestScores,
        [key]: Math.max(prevBestScore, finalScore),
      },
    };
    setProgress(nextProgress);
    saveLocalProgress(nextProgress);
    navigate(isIqraMode ? `/game/iqra/${effectiveIqraPackId}/hasil` : `/game/${activeModeObj.slug}/hasil`, { replace: true });
  };

  const handleNextQuestion = () => {
    stopAudio();
    setAudioError('');
    if (currentIdx + 1 >= questions.length) {
      finishSession(correctCount, score);
      return;
    }
    setCurrentIdx((prev) => prev + 1);
    setSelectedOption(null);
    setIsAnswered(false);
    setPuzzlePlaced([]);
    setPuzzleMistakes(0);
    setWrongCardId(null);
  };

  const handleSelectOption = (opt, idx) => {
    if (isAnswered) return;
    setSelectedOption(idx);
    setIsAnswered(true);

    const isRight = Boolean(opt.isCorrect);
    playFeedbackChime(isRight, progress.sfxEnabled);

    if (isRight) {
      const nextStreak = streak + 1;
      const bonus = nextStreak >= 3 ? 5 : 0;
      setScore((prev) => prev + 10 + bonus);
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      setCorrectCount((prev) => prev + 1);
    } else {
      setStreak(0);
    }
  };

  const handleTapPuzzleCard = (card) => {
    if (!currentQuestion || isAnswered) return;
    if (puzzlePlaced.some((p) => p.id === card.id)) return;

    const expectedAyah = currentQuestion.orderedAyahs[puzzlePlaced.length];
    if (!expectedAyah) return;

    if (card.ayahNumber === expectedAyah.ayahNumber) {
      const nextPlaced = [...puzzlePlaced, card];
      setPuzzlePlaced(nextPlaced);
      setWrongCardId(null);
      playFeedbackChime(true, progress.sfxEnabled);

      if (nextPlaced.length === currentQuestion.orderedAyahs.length) {
        setIsAnswered(true);
        if (puzzleMistakes === 0) {
          const nextStreak = streak + 1;
          setScore((prev) => prev + 15 + (nextStreak >= 3 ? 5 : 0));
          setStreak(nextStreak);
          setBestStreak((prev) => Math.max(prev, nextStreak));
          setCorrectCount((prev) => prev + 1);
        } else {
          setScore((prev) => prev + 5);
          setStreak(0);
        }
      }
    } else {
      setPuzzleMistakes((prev) => prev + 1);
      setWrongCardId(card.id);
      playFeedbackChime(false, progress.sfxEnabled);
      setTimeout(() => setWrongCardId(null), 700);
    }
  };

  const toggleCustomSurah = (num) => {
    setCustomSurahs((prev) => {
      if (prev.includes(num)) {
        return prev.length > 1 ? prev.filter((x) => x !== num) : prev;
      }
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleHeaderBack = () => {
    stopAudio();
    if (isIqraMode) {
      if (subStage && activeIqraPack) {
        navigate(`/game/iqra/${activeIqraPack.id}`);
        return;
      }
      if (activeIqraPack) {
        navigate('/game/iqra');
        return;
      }
      navigate('/game');
      return;
    }
    if (stage && activeModeObj) {
      navigate(`/game/${activeModeObj.slug}`);
      return;
    }
    if (activeModeObj) {
      navigate('/game');
      return;
    }
    navigate('/');
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-gradient-to-b from-amber-50/70 via-ivory to-emerald-50/40 text-ink flex flex-col">
      {/* Header Atas Ramah Anak & Fit Layar HP */}
      <header className="bg-gradient-to-r from-primary via-primary to-forest text-white border-b-4 border-secondary-light shadow-md sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleHeaderBack}
              className="p-2 rounded-2xl bg-white/15 hover:bg-white/25 active:scale-95 text-white transition-all shrink-0"
              title="Kembali"
            >
              <ArrowLeft size={18} />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              <img
                src="/avatars/logo-tk.png"
                alt="Logo TK"
                className="w-9 h-9 rounded-xl bg-white p-0.5 object-contain"
              />
              <img
                src="/avatars/logo.png"
                alt="Logo SD"
                className="w-9 h-9 rounded-xl bg-white p-0.5 object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.15em] text-secondary-light truncate">
                TK &amp; SD Imam Syafi’i
              </p>
              <h1 className="font-display text-sm sm:text-xl font-bold leading-tight truncate">
                {activeModeObj ? activeModeObj.title : 'Game Murajaah & Iqra'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => updateProgressSetting({ sfxEnabled: !progress.sfxEnabled })}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-2xl text-xs font-bold transition-all active:scale-95 ${
                progress.sfxEnabled
                  ? 'bg-white/15 hover:bg-white/25 text-white'
                  : 'bg-white/5 text-white/60'
              }`}
              title={progress.sfxEnabled ? 'Matikan suara' : 'Aktifkan suara'}
            >
              {progress.sfxEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              <span className="hidden sm:inline">{progress.sfxEnabled ? 'Suara' : 'Senyap'}</span>
            </button>

            <div className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl bg-amber-400/20 border border-secondary-light/60 text-secondary-light text-xs font-black">
              <Star size={14} className="fill-secondary-light shrink-0" />
              <span>{totalCollectedStars}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-7">
        <AnimatePresence mode="wait">
          {/* ==================== STEP 1 (/game): PILIH MODE PERMAINAN ==================== */}
          {!activeModeObj && (
            <motion.div
              key="step-modes"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4 sm:space-y-6"
            >
              {/* Hero Welcome Ceria + Statistik Lokal */}
              <div className="bg-white rounded-[1.75rem] p-4 sm:p-6 border-2 border-emerald-100 border-b-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-extrabold">
                    <Sparkles size={13} className="text-amber-600 shrink-0" />
                    <span>Yuk Murajaah Sambil Bermain!</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-3xl font-bold text-primary leading-snug">
                    Assalamu’alaikum, Adik-Adik! 👋
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
                    Pilih permainan seru di bawah ini untuk mengulang hafalan Juz 30 atau belajar huruf Iqra.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 shrink-0">
                  <div className="px-2.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-emerald-50 border-2 border-emerald-100 text-center">
                    <p className="text-lg sm:text-xl font-black text-emerald-700">{progress.totalSessions || 0}</p>
                    <p className="text-[10px] font-bold text-emerald-700/80 uppercase">Main</p>
                  </div>
                  <div className="px-2.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-amber-50 border-2 border-amber-100 text-center">
                    <p className="text-lg sm:text-xl font-black text-amber-600">{totalCollectedStars}</p>
                    <p className="text-[10px] font-bold text-amber-700/80 uppercase">Bintang</p>
                  </div>
                  <div className="px-2.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-sky-50 border-2 border-sky-100 text-center">
                    <p className="text-lg sm:text-xl font-black text-sky-700">{progress.totalCorrect || 0}</p>
                    <p className="text-[10px] font-bold text-sky-700/80 uppercase">Benar</p>
                  </div>
                </div>
              </div>

              {/* Pengaturan Audio & Qari (Fit Mobile & Deskripsi Jelas) */}
              {(() => {
                const activeReciter = RECITERS.find((r) => r.id === progress.reciterId) || RECITERS[0];
                return (
                  <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-slate-100 shadow-sm space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                          <Volume2 size={19} />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[11px] font-black text-primary uppercase tracking-wider">
                              Qari Murottal
                            </p>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              3 Pilihan Qari Tersedia
                            </span>
                          </div>
                          <select
                            aria-label="Pilih Qari Murottal"
                            value={progress.reciterId}
                            onChange={(e) => updateProgressSetting({ reciterId: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50/40 border-2 border-slate-200 focus:border-primary text-xs sm:text-sm font-bold text-primary outline-none cursor-pointer transition-colors"
                          >
                            {RECITERS.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} — {r.desc}
                              </option>
                            ))}
                          </select>
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            <span className="font-bold text-primary">{activeReciter.name}:</span> {activeReciter.desc}. Ketuk dropdown di atas untuk memilih salah satu dari 3 Qari murottal (Al-Husary, Alafasy, atau Al-Minshawi).
                          </p>
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 shrink-0 self-start sm:self-center">
                        <input
                          type="checkbox"
                          checked={Boolean(progress.autoPlayAudio)}
                          onChange={(e) => updateProgressSetting({ autoPlayAudio: e.target.checked })}
                          className="w-4 h-4 accent-primary rounded"
                        />
                        <span className="text-xs font-bold text-slate-700">Auto-Play Suara Ayat</span>
                      </label>
                    </div>
                  </div>
                );
              })()}

              {/* Daftar 5 Mode Permainan Ceria */}
              <section className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <BookOpen size={18} className="text-primary shrink-0" />
                  <h3 className="font-display text-base sm:text-lg font-bold text-primary">Pilih Mode Permainan</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                  {GAME_MODES.map((mode) => {
                    const visual = MODE_VISUALS[mode.id] || MODE_VISUALS.sambung;
                    const isIqra = mode.id === 'iqra';
                    return (
                      <motion.button
                        key={mode.id}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => navigate(`/game/${mode.slug}`)}
                        className={`text-left p-4 sm:p-5 rounded-[1.75rem] border-2 border-b-4 transition-all flex flex-col justify-between gap-3 shadow-sm hover:shadow-md group ${visual.cardClass}`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${visual.badgeClass}`}>
                              {mode.badge}
                            </span>
                            <span className="text-2xl leading-none">{visual.emoji}</span>
                          </div>
                          <h4 className="font-display text-lg sm:text-xl font-bold text-slate-900">{mode.title}</h4>
                          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">{mode.desc}</p>
                        </div>

                        <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between text-xs font-extrabold text-primary">
                          <span>{isIqra ? 'Buka Belajar Iqra' : 'Pilih Tingkat / Surah'}</span>
                          <ChevronRight size={17} className="group-hover:translate-x-1 transition-transform" />
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          )}

          {/* ==================== STEP 2 (/game/:modeSlug atau /game/iqra/:packId): SETUP ==================== */}
          {activeModeObj && ((!isIqraMode && !stage) || (isIqraMode && !subStage)) && (
            <motion.div
              key={`step-setup-${activeModeObj.id}-${activeIqraPack?.id || 'root'}`}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-4 sm:space-y-5"
            >
              {/* Banner Mode Terpilih */}
              <div className="bg-white rounded-[1.75rem] p-4 sm:p-5 border-2 border-emerald-100 border-b-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-3xl sm:text-4xl shrink-0">{MODE_VISUALS[activeModeObj.id]?.emoji || '📖'}</span>
                  <div className="min-w-0">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-black uppercase tracking-wider mb-1">
                      {activeIqraPack ? activeIqraPack.badge : activeModeObj.badge}
                    </span>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-primary truncate">
                      {activeIqraPack ? activeIqraPack.title : activeModeObj.title}
                    </h2>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {activeIqraPack ? activeIqraPack.subtitle : activeModeObj.desc}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(activeIqraPack ? '/game/iqra' : '/game')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0 transition-all"
                >
                  <ArrowLeft size={14} />
                  <span>{activeIqraPack ? 'Ganti Kelompok' : 'Ganti Mode'}</span>
                </button>
              </div>

              {/* Setup Khusus Mode Iqra: Langkah 2A Pilih Kelompok -> Direct ke Langkah 2B Pilih Cara Belajar */}
              {isIqraMode && !activeIqraPack ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 px-1">
                    <Layers size={18} className="text-primary shrink-0" />
                    <h3 className="font-display text-base sm:text-lg font-bold text-primary">
                      Pilih Kelompok Huruf / Iqra
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {IQRA_PACKS.map((pack) => {
                      const bestStars = progress.bestStars?.[`iqra_${pack.id}`] || 0;
                      return (
                        <motion.button
                          key={pack.id}
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setSelectedIqraPack(pack.id);
                            navigate(`/game/iqra/${pack.id}`);
                          }}
                          className="text-left p-4 sm:p-5 rounded-3xl border-2 border-b-4 border-slate-200 bg-white hover:border-amber-400 hover:bg-amber-50/40 transition-all flex flex-col justify-between gap-2 shadow-sm group"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-1.5">
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider">
                                {pack.badge}
                              </span>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3].map((s) => (
                                  <Star
                                    key={s}
                                    size={12}
                                    className={s <= bestStars ? 'text-secondary-light fill-secondary-light' : 'text-slate-200'}
                                  />
                                ))}
                              </div>
                            </div>
                            <h4 className="font-display text-base sm:text-lg font-bold text-slate-900">{pack.title}</h4>
                            <p className="text-xs text-slate-500 mt-0.5">{pack.subtitle}</p>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold text-primary">
                            <span>Pilih Cara Belajar</span>
                            <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              ) : isIqraMode && activeIqraPack ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 px-1">
                    <Sparkles size={18} className="text-amber-500 shrink-0" />
                    <h3 className="font-display text-base sm:text-lg font-bold text-primary">
                      Pilih Cara Belajarnya
                    </h3>
                  </div>

                  {/* 6 Pilihan Aktivitas Balita (Direct ke halaman masing-masing) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigate(`/game/iqra/${activeIqraPack.id}/slide`)}
                      className="p-5 rounded-3xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white text-left shadow-md border-b-4 border-indigo-800/40 transition-all space-y-1.5"
                    >
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        Layar Penuh &bull; 3x Ulang
                      </span>
                      <h4 className="font-display text-lg sm:text-xl font-bold">📺 Mode Slide</h4>
                      <p className="text-xs text-sky-50 leading-relaxed">
                        Putar otomatis dengan animasi ceria + mode layar penuh. Anak cukup melihat &amp; menirukan.
                      </p>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigate(`/game/iqra/${activeIqraPack.id}/balon`)}
                      className="p-5 rounded-3xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white text-left shadow-md border-b-4 border-teal-800/40 transition-all space-y-1.5"
                    >
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        Gerak &amp; Motorik
                      </span>
                      <h4 className="font-display text-lg sm:text-xl font-bold">🎈 Tangkap Balon Huruf</h4>
                      <p className="text-xs text-cyan-50 leading-relaxed">
                        Ketuk balon huruf melayang yang sesuai suara untuk meletuskannya dengan bintang!
                      </p>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigate(`/game/iqra/${activeIqraPack.id}/kado`)}
                      className="p-5 rounded-3xl bg-gradient-to-br from-rose-500 to-pink-600 text-white text-left shadow-md border-b-4 border-pink-800/40 transition-all space-y-1.5"
                    >
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        Kejutan Seru
                      </span>
                      <h4 className="font-display text-lg sm:text-xl font-bold">🎁 Kotak Kejutan</h4>
                      <p className="text-xs text-rose-50 leading-relaxed">
                        Buka kotak kado untuk menebak huruf &amp; benda alam tersembunyi di dalamnya.
                      </p>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigate(`/game/iqra/${activeIqraPack.id}/jejak`)}
                      className="p-5 rounded-3xl bg-gradient-to-br from-purple-500 to-violet-600 text-white text-left shadow-md border-b-4 border-violet-800/40 transition-all space-y-1.5"
                    >
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        Papan Tulis Jari
                      </span>
                      <h4 className="font-display text-lg sm:text-xl font-bold">✍️ Jejak Jari Huruf</h4>
                      <p className="text-xs text-purple-50 leading-relaxed">
                        Tebalkan bentuk huruf Hijaiyah langsung dengan jari pakai tinta warna-warni.
                      </p>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigate(`/game/iqra/${activeIqraPack.id}/eksplorasi`)}
                      className="p-5 rounded-3xl bg-gradient-to-br from-amber-500 to-orange-500 text-white text-left shadow-md border-b-4 border-orange-700/40 transition-all space-y-1.5"
                    >
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        Bebas Sentuh
                      </span>
                      <h4 className="font-display text-lg sm:text-xl font-bold">👆 Sentuh &amp; Dengar</h4>
                      <p className="text-xs text-amber-50 leading-relaxed">
                        Kartu huruf warna-warni + benda alam. Sentuh kapan saja tanpa takut salah.
                      </p>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={startSession}
                      className="p-5 rounded-3xl bg-gradient-to-br from-primary to-forest text-white text-left shadow-md border-b-4 border-emerald-950/50 transition-all space-y-1.5"
                    >
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        Kuis 2 Pilihan
                      </span>
                      <h4 className="font-display text-lg sm:text-xl font-bold">🎯 Tebak Huruf Ceria</h4>
                      <p className="text-xs text-emerald-100 leading-relaxed">
                        Dengarkan bunyinya lalu pilih 1 dari 2 kartu huruf raksasa untuk melatih ingatan.
                      </p>
                    </motion.button>
                  </div>
                </div>
              ) : isDengarSurahMode ? (
                <SurahSelectorView
                  onSelectAndPlay={(cfg) => {
                    setSurahPlayerConfig(cfg);
                    navigate('/game/dengar-surah/main');
                  }}
                  onBack={() => navigate('/game')}
                />
              ) : (
                /* Setup 4 Mode Juz 30 */
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                      <Layers size={18} className="text-primary shrink-0" />
                      <h3 className="font-display text-base sm:text-lg font-bold text-primary">Pilih Tingkat / Surah</h3>
                    </div>

                    <div className="flex items-center gap-1 bg-white px-2.5 py-1.5 rounded-2xl border-2 border-slate-200">
                      <span className="text-[11px] font-bold text-slate-500 mr-1">Soal:</span>
                      {QUESTION_COUNTS.map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setQuestionCount(cnt)}
                          className={`px-2.5 py-1 rounded-xl text-xs font-black transition-all ${
                            questionCount === cnt ? 'bg-primary text-white' : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
                    {LEVEL_PACKS.map((pack) => {
                      const active = selectedLevel === pack.id;
                      const bestStars = progress.bestStars?.[`${activeModeObj.id}_${pack.id}`] || 0;
                      return (
                        <button
                          key={pack.id}
                          type="button"
                          onClick={() => setSelectedLevel(pack.id)}
                          className={`text-left p-3.5 sm:p-4 rounded-2xl border-2 border-b-4 transition-all flex flex-col justify-between gap-1.5 ${
                            active
                              ? 'border-amber-400 bg-amber-50 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-amber-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-black uppercase tracking-wider text-secondary">
                              {pack.badge}
                            </span>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  size={12}
                                  className={s <= bestStars ? 'text-secondary-light fill-secondary-light' : 'text-slate-200'}
                                />
                              ))}
                            </div>
                          </div>
                          <h4 className="font-bold text-sm text-slate-900 leading-snug">{pack.title}</h4>
                          <p className="text-[11px] text-slate-500">{pack.subtitle}</p>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setSelectedLevel('custom')}
                      className={`text-left p-3.5 sm:p-4 rounded-2xl border-2 border-b-4 transition-all flex flex-col justify-between gap-1.5 ${
                        selectedLevel === 'custom'
                          ? 'border-amber-400 bg-amber-50 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-amber-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-primary">Kustom</span>
                        <SlidersHorizontal size={13} className="text-primary" />
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 leading-snug">Pilih Surah Sendiri</h4>
                      <p className="text-[11px] text-slate-500">{customSurahs.length} surah dipilih</p>
                    </button>
                  </div>

                  {selectedLevel === 'custom' && (
                    <div className="bg-white rounded-3xl p-3.5 sm:p-5 border-2 border-secondary/30 shadow-sm space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-700">
                          Centang surah Juz 30 ({customSurahs.length} terpilih):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setCustomSurahs(JUZ30_SURAHS.filter((s) => s.number >= 106).map((s) => s.number))}
                            className="px-2.5 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold"
                          >
                            Pendek (106–114)
                          </button>
                          <button
                            type="button"
                            onClick={() => setCustomSurahs(JUZ30_SURAHS.map((s) => s.number))}
                            className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
                          >
                            Semua 37
                          </button>
                          <button
                            type="button"
                            onClick={() => setCustomSurahs([114])}
                            className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold"
                          >
                            An-Nas Saja
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
                        {JUZ30_SURAHS.map((s) => {
                          const checked = customSurahs.includes(s.number);
                          return (
                            <button
                              key={s.number}
                              type="button"
                              onClick={() => toggleCustomSurah(s.number)}
                              className={`px-2.5 py-2 rounded-xl border text-left transition-all ${
                                checked
                                  ? 'border-primary bg-primary text-white shadow-sm'
                                  : 'border-slate-200 bg-slate-50/70 hover:border-primary/40 text-slate-700'
                              }`}
                            >
                              <div className="text-[10px] font-bold opacity-75">QS. {s.number}</div>
                              <div className="text-xs font-bold truncate">{getSurahDisplayName(s)}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="pt-1 flex justify-center">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={startSession}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-10 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-primary to-forest hover:from-primary-light hover:to-primary text-white font-bold text-base shadow-lg border-b-4 border-emerald-950/50 transition-all"
                    >
                      <Play size={20} className="fill-white" />
                      <span>Mulai {activeModeObj.title}!</span>
                    </motion.button>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* ==================== STEP 3A-SLIDE (/game/iqra/:packId/slide): SLIDE FULLSCREEN + ANIMASI ==================== */}
          {isSlideIqraStage && (
            <IqraSlideView
              pack={iqraExploreData.pack}
              letters={iqraExploreData.letters}
              sfxEnabled={progress.sfxEnabled}
              playIqraPromptAudio={playIqraPromptAudio}
              stopAudio={stopAudio}
              onBack={() => navigate(`/game/iqra/${effectiveIqraPackId}`)}
            />
          )}

          {/* ==================== STEP 3A-BALON (/game/iqra/:packId/balon) ==================== */}
          {isBalonIqraStage && (
            <IqraBalloonGame
              pack={iqraExploreData.pack}
              sfxEnabled={progress.sfxEnabled}
              playIqraPromptAudio={playIqraPromptAudio}
              stopAudio={stopAudio}
              onComplete={(total, pts) => {
                const next = {
                  ...progress,
                  totalSessions: (progress.totalSessions || 0) + 1,
                  totalCorrect: (progress.totalCorrect || 0) + total,
                };
                setProgress(next);
                saveLocalProgress(next);
              }}
              onBack={() => {
                stopAudio();
                navigate(`/game/iqra/${effectiveIqraPackId}`);
              }}
            />
          )}

          {/* ==================== STEP 3A-KADO (/game/iqra/:packId/kado) ==================== */}
          {isKadoIqraStage && (
            <IqraMysteryBoxView
              pack={iqraExploreData.pack}
              sfxEnabled={progress.sfxEnabled}
              playIqraPromptAudio={playIqraPromptAudio}
              stopAudio={stopAudio}
              onBack={() => {
                stopAudio();
                navigate(`/game/iqra/${effectiveIqraPackId}`);
              }}
            />
          )}

          {/* ==================== STEP 3A-JEJAK (/game/iqra/:packId/jejak) ==================== */}
          {isJejakIqraStage && (
            <IqraTracingView
              pack={iqraExploreData.pack}
              letters={iqraExploreData.letters}
              playIqraPromptAudio={playIqraPromptAudio}
              stopAudio={stopAudio}
              onBack={() => {
                stopAudio();
                navigate(`/game/iqra/${effectiveIqraPackId}`);
              }}
            />
          )}

          {/* ==================== STEP 3D (/game/dengar-surah/main): PUTAR SURAH BERURUTAN ==================== */}
          {isDengarSurahPlayStage && surahPlayerConfig && (
            <SurahSequentialPlayer
              config={surahPlayerConfig}
              reciterId={progress.reciterId}
              onBack={() => navigate('/game/dengar-surah')}
            />
          )}

          {/* ==================== STEP 3A (/game/iqra/eksplorasi): KARTU KENAL HURUF BALITA ==================== */}
          {isExploreIqraStage && (
            <IqraFullscreenShell isFullscreen={iqraExploreFullscreen} onExit={() => setIqraExploreFullscreen(false)}>
              <motion.div
                key="iqra-explore"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="bg-white rounded-2xl p-3.5 sm:p-5 border-2 border-amber-200 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-secondary">
                      {iqraExploreData.pack.badge} &bull; Sentuh &amp; Dengar
                    </span>
                    <h2 className="font-display text-base sm:text-xl font-bold text-primary truncate">{iqraExploreData.pack.title}</h2>
                  </div>

                  {!iqraExploreFullscreen && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setIqraExploreFullscreen(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold"
                        title="Perbesar Layar"
                      >
                        <Maximize2 size={14} />
                        <span className="hidden sm:inline">Perbesar</span>
                      </button>
                      <button
                        type="button"
                        onClick={startSession}
                        className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-light text-white text-xs font-bold shadow-sm transition-all"
                      >
                        Coba Kuis &rarr;
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/game/iqra/${effectiveIqraPackId}`)}
                        className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                      >
                        Kembali
                      </button>
                    </div>
                  )}
                </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4" dir="rtl">
                {iqraExploreData.letters.map((letter) => {
                  const glyph = iqraExploreData.pack.useFathah ? letter.fathah : letter.ar;
                  const label = iqraExploreData.pack.useFathah ? letter.fathahRead : letter.name;
                  const isBouncing = activeIqraCardId === letter.id;

                  return (
                    <motion.button
                      key={letter.id}
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      animate={isBouncing ? { scale: [1, 1.06, 1] } : {}}
                      onClick={() => {
                        setActiveIqraCardId(letter.id);
                        playIqraPromptAudio(letter.id, label);
                        setTimeout(() => setActiveIqraCardId((prev) => (prev === letter.id ? null : prev)), 650);
                      }}
                      className={`rounded-3xl p-4 sm:p-6 bg-gradient-to-br ${letter.color} text-white shadow-md flex flex-col items-center justify-center gap-1.5 border-4 ${
                        isBouncing ? 'border-yellow-200 ring-4 ring-yellow-300/60' : 'border-white/50'
                      }`}
                    >
                      <span style={ARABIC_FONT} className="text-5xl sm:text-7xl leading-none py-1 drop-shadow-sm">
                        {glyph}
                      </span>
                      <span dir="ltr" className="text-base sm:text-xl font-black tracking-wide bg-white/20 px-3.5 py-0.5 rounded-full">
                        {label}
                      </span>
                      {letter.assoc && (
                        <span dir="ltr" className="text-[11px] font-bold bg-white/15 px-2.5 py-0.5 rounded-full">
                          {letter.assoc.icon} {letter.assoc.word}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
              </motion.div>
            </IqraFullscreenShell>
          )}

          {/* ==================== STEP 3B (/game/:modeSlug/main): PLAYING ==================== */}
          {isPlayingStage && currentQuestion && (
            <IqraFullscreenShell isFullscreen={isIqraMode && iqraQuizFullscreen} onExit={() => setIqraQuizFullscreen(false)}>
            <motion.div
              key={`play-${currentQuestion.uid}`}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
              className="max-w-3xl mx-auto space-y-3 sm:space-y-4"
            >
              {/* Top HUD Ringkas Fit HP */}
              <div className="bg-white rounded-2xl p-3 sm:p-4 border-2 border-emerald-100 shadow-sm space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  {!(isIqraMode && iqraQuizFullscreen) ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopAudio();
                        navigate(isIqraMode ? `/game/iqra/${effectiveIqraPackId}` : `/game/${activeModeObj.slug}`);
                      }}
                      className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors shrink-0"
                    >
                      &larr; {isIqraMode ? 'Cara Belajar' : 'Tingkat'}
                    </button>
                  ) : (
                    <span className="text-[11px] font-black text-primary px-2">Tebak Huruf</span>
                  )}

                  <div className="flex items-center gap-1.5 sm:gap-2.5">
                    {isIqraMode && !iqraQuizFullscreen && (
                      <button
                        type="button"
                        onClick={() => setIqraQuizFullscreen(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-bold"
                        title="Perbesar Layar"
                      >
                        <Maximize2 size={13} />
                        <span className="hidden sm:inline">Perbesar</span>
                      </button>
                    )}
                    {streak >= 2 && (
                      <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-black">
                        🔥 {streak}x
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-black">
                      Skor: {score}
                    </span>
                    <span className="text-slate-500 font-extrabold">
                      {currentIdx + 1}/{questions.length}
                    </span>
                  </div>
                </div>

                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-secondary-light transition-all duration-300"
                    style={{ width: `${((currentIdx + (isAnswered ? 1 : 0)) / questions.length) * 100}%` }}
                  />
                </div>
              </div>

              {audioError && (
                <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold text-center">
                  {audioError}
                </div>
              )}

              {/* ---------- MODE 1: SAMBUNG AYAT ---------- */}
              {currentQuestion.mode === 'sambung' && (
                <div className="space-y-3">
                  <div className="bg-white rounded-[1.75rem] p-4 sm:p-6 border-2 border-emerald-200 border-b-4 shadow-sm text-center space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-bold">
                        QS. {currentQuestion.surahName}: {currentQuestion.promptAyah.n}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          playAyahAudio(
                            currentQuestion.surahNumber,
                            currentQuestion.promptAyah.n,
                            `prompt-${currentQuestion.uid}`
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                          playingAudioId === `prompt-${currentQuestion.uid}`
                            ? 'bg-secondary text-white shadow'
                            : 'bg-primary text-white hover:bg-primary-light'
                        }`}
                      >
                        {playingAudioId === `prompt-${currentQuestion.uid}` ? (
                          <>
                            <Pause size={14} />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 size={14} />
                            <span>Putar Ayat</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p dir="rtl" style={ARABIC_FONT} className="text-2xl sm:text-4xl text-primary leading-[2] py-1 break-words select-none">
                      {currentQuestion.promptAyah.ar}
                    </p>

                    <p className="text-xs font-bold text-slate-500">
                      Pilih kelanjutan ayat ke-{currentQuestion.answerAyah.n}:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const isPicked = selectedOption === idx;
                      let cardStyle = 'border-slate-200 border-b-4 bg-white hover:border-primary/50';
                      if (isAnswered) {
                        if (opt.isCorrect) cardStyle = 'border-emerald-600 border-b-4 bg-emerald-50 ring-2 ring-emerald-200';
                        else if (isPicked && !opt.isCorrect) cardStyle = 'border-rose-500 border-b-4 bg-rose-50';
                        else cardStyle = 'border-slate-200 bg-slate-50/60 opacity-65';
                      }

                      const optAudioTag = `opt-${currentQuestion.uid}-${opt.id}`;
                      return (
                        <div
                          key={opt.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelectOption(opt, idx)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectOption(opt, idx);
                            }
                          }}
                          className={`rounded-2xl border-2 p-3 sm:p-4 transition-all cursor-pointer flex items-center justify-between gap-2.5 min-w-0 ${cardStyle}`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playAyahAudio(opt.surahNumber, opt.ayahNumber, optAudioTag);
                            }}
                            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                              playingAudioId === optAudioTag
                                ? 'bg-secondary text-white'
                                : 'bg-primary/10 hover:bg-primary/20 text-primary'
                            }`}
                            title="Dengarkan"
                          >
                            {playingAudioId === optAudioTag ? <Pause size={15} /> : <Volume2 size={15} />}
                          </button>

                          <p dir="rtl" style={ARABIC_FONT} className="flex-1 min-w-0 text-right text-lg sm:text-2xl text-slate-900 leading-[1.9] break-words">
                            {opt.ar}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------- MODE 2: TEBAK SURAH ---------- */}
              {currentQuestion.mode === 'tebak_surah' && (
                <div className="space-y-3">
                  <div className="bg-white rounded-[1.75rem] p-4 sm:p-6 border-2 border-sky-200 border-b-4 shadow-sm text-center space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 text-[11px] font-bold">
                        Tebak Nama Surah
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          playAyahAudio(
                            currentQuestion.surahNumber,
                            currentQuestion.promptAyah.n,
                            `prompt-${currentQuestion.uid}`
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                          playingAudioId === `prompt-${currentQuestion.uid}`
                            ? 'bg-secondary text-white shadow'
                            : 'bg-primary text-white hover:bg-primary-light'
                        }`}
                      >
                        {playingAudioId === `prompt-${currentQuestion.uid}` ? (
                          <>
                            <Pause size={14} />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 size={14} />
                            <span>Putar Ayat</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p dir="rtl" style={ARABIC_FONT} className="text-2xl sm:text-4xl text-primary leading-[2] py-1 break-words select-none">
                      {currentQuestion.promptAyah.ar}
                    </p>

                    <p className="text-xs font-bold text-slate-500">Ayat di atas terdapat pada surah apa?</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentQuestion.options.map((opt, idx) => {
                      const isPicked = selectedOption === idx;
                      let cardStyle = 'border-slate-200 border-b-4 bg-white hover:border-primary/50';
                      if (isAnswered) {
                        if (opt.isCorrect) cardStyle = 'border-emerald-600 border-b-4 bg-emerald-50 ring-2 ring-emerald-200';
                        else if (isPicked && !opt.isCorrect) cardStyle = 'border-rose-500 border-b-4 bg-rose-50';
                        else cardStyle = 'border-slate-200 bg-slate-50/60 opacity-65';
                      }

                      return (
                        <button
                          key={opt.surahNumber}
                          type="button"
                          onClick={() => handleSelectOption(opt, idx)}
                          className={`p-3.5 sm:p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-2 min-w-0 ${cardStyle}`}
                        >
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold text-slate-400">QS. {opt.surahNumber} ({opt.ayahCount} ayat)</p>
                            <p className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">{opt.nameLatin}</p>
                          </div>
                          <p dir="rtl" style={ARABIC_FONT} className="text-xl sm:text-2xl text-primary shrink-0">
                            {opt.nameArabic}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------- MODE 3: PUZZLE SUSUN AYAT ---------- */}
              {currentQuestion.mode === 'susun_ayat' && (
                <div className="space-y-3">
                  <div className="bg-white rounded-[1.75rem] p-3.5 sm:p-5 border-2 border-amber-200 border-b-4 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold">
                          Puzzle &bull; QS. {currentQuestion.surahName}
                        </span>
                        <p className="text-[11px] sm:text-xs text-slate-500 mt-1">
                          Tap kartu urut <strong>Ayat {currentQuestion.orderedAyahs[0].ayahNumber}</strong>–
                          <strong>{currentQuestion.orderedAyahs[currentQuestion.orderedAyahs.length - 1].ayahNumber}</strong>
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-primary shrink-0">
                        {puzzlePlaced.length}/{currentQuestion.orderedAyahs.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {currentQuestion.orderedAyahs.map((expected, slotIdx) => {
                        const filled = puzzlePlaced[slotIdx];
                        return (
                          <div
                            key={expected.id}
                            className={`rounded-2xl px-3 py-2.5 border-2 flex items-center justify-between gap-2.5 transition-all min-w-0 ${
                              filled
                                ? 'border-emerald-500 bg-emerald-50/70'
                                : slotIdx === puzzlePlaced.length
                                ? 'border-dashed border-amber-400 bg-amber-50/40'
                                : 'border-dashed border-slate-200 bg-slate-50/60'
                            }`}
                          >
                            <span
                              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                                filled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {expected.ayahNumber}
                            </span>

                            {filled ? (
                              <p dir="rtl" style={ARABIC_FONT} className="flex-1 min-w-0 text-right text-lg sm:text-2xl text-primary leading-[1.8] break-words">
                                {filled.ar}
                              </p>
                            ) : (
                              <p className="flex-1 text-[11px] sm:text-xs text-slate-400 font-medium text-center">
                                {slotIdx === puzzlePlaced.length
                                  ? `Pilih Ayat ${expected.ayahNumber} di bawah`
                                  : `Slot Ayat ${expected.ayahNumber}`}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {!isAnswered && (
                    <div className="grid grid-cols-1 gap-2">
                      {currentQuestion.shuffledAyahs.map((card) => {
                        const alreadyPlaced = puzzlePlaced.some((p) => p.id === card.id);
                        if (alreadyPlaced) return null;

                        const isWrongFlash = wrongCardId === card.id;
                        const cardAudioTag = `pzl-${currentQuestion.uid}-${card.id}`;

                        return (
                          <div
                            key={card.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => handleTapPuzzleCard(card)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleTapPuzzleCard(card);
                              }
                            }}
                            className={`rounded-2xl border-2 border-b-4 p-3 sm:p-4 transition-all cursor-pointer flex items-center justify-between gap-2.5 min-w-0 ${
                              isWrongFlash
                                ? 'border-rose-500 bg-rose-50'
                                : 'border-slate-200 bg-white hover:border-primary/50'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                playAyahAudio(card.surahNumber, card.ayahNumber, cardAudioTag);
                              }}
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                                playingAudioId === cardAudioTag
                                  ? 'bg-secondary text-white'
                                  : 'bg-primary/10 hover:bg-primary/20 text-primary'
                              }`}
                              title="Dengarkan"
                            >
                              {playingAudioId === cardAudioTag ? <Pause size={15} /> : <Volume2 size={15} />}
                            </button>

                            <p dir="rtl" style={ARABIC_FONT} className="flex-1 min-w-0 text-right text-lg sm:text-2xl text-slate-900 leading-[1.9] break-words">
                              {card.ar}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ---------- MODE 4: LENGKAPI KATA AYAT ---------- */}
              {currentQuestion.mode === 'lengkapi_kata' && (
                <div className="space-y-3">
                  <div className="bg-white rounded-[1.75rem] p-4 sm:p-6 border-2 border-purple-200 border-b-4 shadow-sm text-center space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-800 text-[11px] font-bold">
                        Kata {currentQuestion.positionType === 'awal' ? 'Awal' : currentQuestion.positionType === 'tengah' ? 'Tengah' : 'Akhir'} &bull; QS.{' '}
                        {currentQuestion.surahName}: {currentQuestion.promptAyah.n}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          playAyahAudio(
                            currentQuestion.surahNumber,
                            currentQuestion.promptAyah.n,
                            `prompt-${currentQuestion.uid}`
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                          playingAudioId === `prompt-${currentQuestion.uid}`
                            ? 'bg-secondary text-white shadow'
                            : 'bg-primary text-white hover:bg-primary-light'
                        }`}
                      >
                        {playingAudioId === `prompt-${currentQuestion.uid}` ? (
                          <>
                            <Pause size={14} />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 size={14} />
                            <span>Putar Ayat</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div dir="rtl" style={ARABIC_FONT} className="text-2xl sm:text-4xl text-primary leading-[2.1] py-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5">
                      {currentQuestion.words.map((word, wIdx) => {
                        if (wIdx !== currentQuestion.blankIdx) {
                          return <span key={wIdx}>{word}</span>;
                        }
                        if (isAnswered) {
                          return (
                            <span
                              key={wIdx}
                              className="px-2.5 py-0.5 rounded-xl bg-emerald-100 text-emerald-800 border-2 border-emerald-400"
                            >
                              {currentQuestion.missingWord}
                            </span>
                          );
                        }
                        return (
                          <span
                            key={wIdx}
                            className="inline-block min-w-[72px] sm:min-w-[90px] px-3 py-0.5 rounded-xl bg-amber-50 border-2 border-dashed border-secondary text-secondary text-base sm:text-xl font-sans font-bold"
                          >
                            .....
                          </span>
                        );
                      })}
                    </div>

                    <p className="text-xs font-bold text-slate-500">Pilih kata yang tepat untuk melengkapi ayat:</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5" dir="rtl">
                    {currentQuestion.options.map((opt, idx) => {
                      const isPicked = selectedOption === idx;
                      let cardStyle = 'border-slate-200 border-b-4 bg-white hover:border-primary/50';
                      if (isAnswered) {
                        if (opt.isCorrect) cardStyle = 'border-emerald-600 border-b-4 bg-emerald-50 ring-2 ring-emerald-200';
                        else if (isPicked && !opt.isCorrect) cardStyle = 'border-rose-500 border-b-4 bg-rose-50';
                        else cardStyle = 'border-slate-200 bg-slate-50/60 opacity-65';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(opt, idx)}
                          className={`p-3.5 sm:p-5 rounded-2xl border-2 text-center transition-all min-w-0 ${cardStyle}`}
                        >
                          <span style={ARABIC_FONT} className="text-xl sm:text-3xl text-slate-900 leading-normal break-words">
                            {opt.word}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ---------- MODE 5: KUIS IQRA PEMULA (ANAK 2 TAHUNAN) ---------- */}
              {currentQuestion.mode === 'iqra' && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="bg-white rounded-[1.75rem] p-4 sm:p-7 border-2 border-rose-200 border-b-4 shadow-sm text-center space-y-3">
                    <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[11px] font-black">
                      Tebak Huruf {currentQuestion.useFathah ? 'Iqra 1 (Fathah)' : 'Hijaiyah'}
                    </span>

                    <div className="space-y-1">
                      <p className="text-xs sm:text-base font-bold text-slate-600">Mana huruf yang berbunyi:</p>
                      <p className="font-display text-3xl sm:text-5xl font-black text-primary">
                        “{currentQuestion.targetLabel}”
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => playIqraPromptAudio(currentQuestion.targetId, `Cari huruf ${currentQuestion.targetLabel}`)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-primary hover:bg-primary-light text-white text-xs sm:text-sm font-bold shadow-sm transition-all"
                    >
                      <Volume2 size={15} />
                      <span>Ucapkan Lagi</span>
                    </button>
                  </div>

                  {/* 2 Pilihan Raksasa Fit Layar HP */}
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {currentQuestion.options.map((opt, idx) => {
                      const isPicked = selectedOption === idx;
                      let borderStyle = 'border-white/60';
                      if (isAnswered) {
                        if (opt.isCorrect) borderStyle = 'border-emerald-400 ring-4 ring-emerald-300 scale-[1.02]';
                        else if (isPicked && !opt.isCorrect) borderStyle = 'border-rose-400 opacity-60';
                        else borderStyle = 'border-white/30 opacity-50';
                      }

                      return (
                        <motion.button
                          key={opt.id}
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            handleSelectOption(opt, idx);
                            playIqraPromptAudio(opt.id, opt.label);
                          }}
                          className={`rounded-3xl p-5 sm:p-9 bg-gradient-to-br ${opt.color} text-white shadow-lg border-4 flex flex-col items-center justify-center gap-2 transition-all min-w-0 ${borderStyle}`}
                        >
                          <span style={ARABIC_FONT} className="text-6xl sm:text-8xl leading-none py-1 drop-shadow">
                            {opt.glyph}
                          </span>
                          {isAnswered && (
                            <span className="text-sm sm:text-lg font-black bg-white/25 px-3.5 py-0.5 rounded-full">
                              {opt.label}
                            </span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Banner Penjelasan Setelah Terjawab */}
              <AnimatePresence>
                {isAnswered && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-3xl p-4 sm:p-5 border-2 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      (currentQuestion.mode === 'susun_ayat'
                        ? puzzleMistakes === 0
                        : currentQuestion.options[selectedOption]?.isCorrect)
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-amber-50 border-amber-300'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        {(currentQuestion.mode === 'susun_ayat'
                          ? puzzleMistakes === 0
                          : currentQuestion.options[selectedOption]?.isCorrect) ? (
                          <>
                            <CheckCircle2 size={18} className="text-emerald-700 shrink-0" />
                            <span className="text-emerald-900">Maa Syaa Allah, Hebat! 🌟</span>
                          </>
                        ) : (
                          <>
                            <XCircle size={18} className="text-amber-700 shrink-0" />
                            <span className="text-amber-900">
                              {currentQuestion.mode === 'susun_ayat'
                                ? `Selesai disusun (${puzzleMistakes}x salah pilih)`
                                : currentQuestion.mode === 'iqra'
                                ? `Yang benar huruf "${currentQuestion.targetLabel}"`
                                : currentQuestion.mode === 'lengkapi_kata'
                                ? `Kata yang benar ditandai hijau`
                                : `Jawaban benar: QS. ${currentQuestion.surahName}`}
                            </span>
                          </>
                        )}
                      </div>

                      {currentQuestion.mode === 'sambung' && (
                        <p className="text-xs text-slate-700 leading-relaxed">
                          <strong>Artinya (Ayat {currentQuestion.answerAyah.n}):</strong> “{currentQuestion.answerAyah.id}”
                        </p>
                      )}
                      {(currentQuestion.mode === 'tebak_surah' || currentQuestion.mode === 'lengkapi_kata') && (
                        <p className="text-xs text-slate-700 leading-relaxed">
                          <strong>QS. {currentQuestion.surahName}: {currentQuestion.promptAyah.n}</strong> — “{currentQuestion.promptAyah.id}”
                        </p>
                      )}
                      {currentQuestion.mode === 'susun_ayat' && (
                        <p className="text-xs text-slate-700 leading-relaxed">
                          QS. {currentQuestion.surahName} ayat {currentQuestion.orderedAyahs[0].ayahNumber}–
                          {currentQuestion.orderedAyahs[currentQuestion.orderedAyahs.length - 1].ayahNumber}.
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-primary hover:bg-primary-light text-white font-bold text-sm shrink-0 shadow-md transition-all"
                    >
                      <span>{currentIdx + 1 >= questions.length ? 'Lihat Hasil' : 'Lanjut'}</span>
                      <ChevronRight size={18} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
            </IqraFullscreenShell>
          )}

          {/* ==================== STEP 3C (/game/:modeSlug/hasil): RESULT ==================== */}
          {isResultStage && activeModeObj && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-w-lg mx-auto bg-white rounded-[2rem] p-5 sm:p-9 border-2 border-secondary/30 border-b-4 shadow-xl text-center space-y-5"
            >
              <div className="flex items-center justify-center gap-2.5 sm:gap-3">
                {[1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center border-2 transition-all ${
                      s <= lastEarnedStars
                        ? 'bg-amber-50 border-secondary-light text-secondary-light shadow-md scale-105'
                        : 'bg-slate-50 border-slate-200 text-slate-300'
                    }`}
                  >
                    <Star size={26} className={s <= lastEarnedStars ? 'fill-secondary-light' : ''} />
                  </div>
                ))}
              </div>

              <div>
                {isNewRecord && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black mb-2">
                    <Award size={14} />
                    <span>Rekor Baru!</span>
                  </span>
                )}
                <h2 className="font-display text-xl sm:text-3xl font-bold text-primary">
                  {lastEarnedStars === 3
                    ? 'Mumtaz! Hafalan Sangat Kuat!'
                    : lastEarnedStars === 2
                    ? 'Bagus Sekali! Terus Semangat!'
                    : 'Barakallahu Fiik, Ayo Latihan Lagi!'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Mode: <strong>{activeModeObj.title}</strong>
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-2xl bg-ivory border border-primary/10">
                  <p className="text-xl sm:text-2xl font-black text-primary">{score}</p>
                  <p className="text-[10px] sm:text-[11px] font-bold text-slate-500">Skor</p>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <p className="text-xl sm:text-2xl font-black text-emerald-700">
                    {correctCount}/{questions.length}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-bold text-emerald-800">Benar</p>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                  <p className="text-xl sm:text-2xl font-black text-amber-700">{bestStreak}x</p>
                  <p className="text-[10px] sm:text-[11px] font-bold text-amber-800">Kombo</p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ivory border border-secondary/30 text-[11px] font-semibold text-primary">
                <Heart size={13} className="text-secondary fill-secondary shrink-0" />
                <span>Progres tersimpan di perangkat ini</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={startSession}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-primary hover:bg-primary-light text-white font-bold text-sm shadow-md transition-all"
                >
                  <RefreshCw size={16} />
                  <span>Main Lagi</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(isIqraMode ? `/game/iqra/${effectiveIqraPackId}` : `/game/${activeModeObj.slug}`)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all"
                >
                  <span>{isIqraMode ? 'Ganti Cara Belajar' : 'Ganti Tingkat / Surah'}</span>
                </button>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => navigate('/game')}
                  className="text-xs font-bold text-slate-500 hover:text-primary underline"
                >
                  Pilih Mode Lainnya
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="py-3 text-center text-[11px] text-slate-500 border-t border-primary/10 bg-white/60 px-3">
        TK &amp; SD Islam Imam Syafi’i Percut &bull; Media Murajaah Al-Qur’an &amp; Iqra
      </footer>
    </div>
  );
}
