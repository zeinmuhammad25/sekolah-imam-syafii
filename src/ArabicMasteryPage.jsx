import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  CheckCircle2,
  Sparkles,
  Layers,
  PenTool,
  Brain,
  Award,
  ChevronRight,
  Cloud,
  Flame,
  Loader2,
  LogOut,
  User,
} from 'lucide-react';
import {
  PILLARS,
  CURRICULUM_MODULES,
  loadArabicProgress,
  saveArabicProgress,
  normalizeArabicProgress,
  fetchArabicProgressFromServer,
  saveArabicProgressToServer,
  computeMasterySummary,
  recordDailyActivity,
} from './utils/arabicMasteryEngine';
import ArabicPlacementView from './components/arabic/ArabicPlacementView';
import {
  TasykilDrillView,
  KitabReaderView,
  SharafDrillView,
  SrsReviewView,
} from './components/arabic/ArabicPracticeViews';
import {
  Stage5LabView,
  Stage6ChallengeView,
} from './components/arabic/ArabicStage56Views';

const ARABIC_FONT = { fontFamily: "'Amiri', 'Traditional Arabic', Georgia, serif" };

export default function ArabicMasteryPage() {
  const { section } = useParams();
  const navigate = useNavigate();
  const [progress, setProgress] = useState(() => loadArabicProgress());
  const [activeModuleId, setActiveModuleId] = useState(null);
  const [moduleAnswers, setModuleAnswers] = useState({});
  const [syncState, setSyncState] = useState('loading'); // loading | saving | saved | error
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('teacherUser') || 'null');
    } catch {
      return null;
    }
  });

  const syncToDb = async (nextProgress) => {
    setSyncState('saving');
    const res = await saveArabicProgressToServer(nextProgress);
    if (res.status === 401) {
      localStorage.removeItem('isTeacherAuthenticated');
      sessionStorage.removeItem('isTeacherAuthenticated');
      window.location.reload();
      return;
    }
    if (res.success) {
      setSyncState('saved');
      setLastSyncedAt(res.updatedAt || Date.now());
    } else {
      setSyncState('error');
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetchArabicProgressFromServer();
      if (cancelled) return;
      if (res.status === 401) {
        localStorage.removeItem('isTeacherAuthenticated');
        sessionStorage.removeItem('isTeacherAuthenticated');
        window.location.reload();
        return;
      }
      if (res.success) {
        if (res.user) setCurrentUser(res.user);
        if (res.progress) {
          const normalized = normalizeArabicProgress(res.progress);
          setProgress(normalized);
          saveArabicProgress(normalized);
          setLastSyncedAt(res.updatedAt || Date.now());
          setSyncState('saved');
        } else {
          // Belum ada data di D1 untuk akun ini: jika sudah ada progres lokal (mis. hasil tes tahap 5), langsung unggah ke D1
          const local = loadArabicProgress();
          const hasLocalData =
            Boolean(local.placementResult) ||
            local.completedModuleIds.length > 0 ||
            local.tasykilSolvedIds.length > 0 ||
            local.kitabReadIds.length > 0;
          if (hasLocalData) {
            await syncToDb(local);
          } else {
            setSyncState('saved');
          }
        }
      } else {
        setSyncState('error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const updateProgress = (updater) => {
    setProgress((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      saveArabicProgress(next);
      syncToDb(next);
      return next;
    });
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // ignore
    }
    localStorage.removeItem('isTeacherAuthenticated');
    localStorage.removeItem('teacherUser');
    sessionStorage.removeItem('isTeacherAuthenticated');
    sessionStorage.removeItem('teacherUser');
    window.location.reload();
  };

  const summary = useMemo(() => computeMasterySummary(progress), [progress]);

  const placement = progress.placementResult;
  const masteredSet = new Set([
    ...(placement?.masteredModuleIds || []),
    ...(progress.completedModuleIds || []),
  ]);

  const activeModule = CURRICULUM_MODULES.find((m) => m.id === activeModuleId) || null;

  const handleSaveToSrs = (card) => {
    updateProgress((prev) => {
      if (prev.srsCards.some((c) => c.id === card.id)) return prev;
      return {
        ...prev,
        srsCards: [{ ...card, intervalDays: 1, nextReviewAt: 0 }, ...prev.srsCards],
      };
    });
  };

  const openModule = (modId) => {
    setActiveModuleId(modId);
    setModuleAnswers({});
    if (section) navigate('/bahasa-arab');
  };

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-md border-b border-primary/10 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link to="/bahasa-arab" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-forest text-secondary-light flex items-center justify-center font-bold text-lg shadow-sm" style={ARABIC_FONT}>
              ع
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-secondary">
                Program Lanjutan Baca Kitab
              </p>
              <h1 className="font-display text-sm sm:text-base font-bold text-primary leading-tight">
                Mastery Bahasa Arab &amp; Nahwu–Sharaf
              </h1>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {currentUser && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                <User size={13} className="text-primary" />
                <span>{currentUser.name || currentUser.username}</span>
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${
                syncState === 'saved'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : syncState === 'saving' || syncState === 'loading'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
              title={lastSyncedAt ? `Tersimpan: ${new Date(lastSyncedAt).toLocaleString('id-ID')}` : ''}
            >
              {syncState === 'saving' || syncState === 'loading' ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Cloud size={12} />
              )}
              <span>
                {syncState === 'loading'
                  ? 'Memuat DB…'
                  : syncState === 'saving'
                  ? 'Menyimpan…'
                  : syncState === 'saved'
                  ? 'Tersimpan DB'
                  : 'Offline/Lokal'}
              </span>
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Beranda</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
              title="Keluar akun"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Sub-route Views */}
        {section === 'ujian' ? (
          <ArabicPlacementView
            existingResult={placement}
            onSaveResult={(res) => updateProgress({ placementResult: res })}
            onStartRecommended={(modId) => openModule(modId)}
            onBack={() => navigate('/bahasa-arab')}
          />
        ) : section === 'tasykil' ? (
          <TasykilDrillView
            solvedIds={progress.tasykilSolvedIds}
            onMarkSolved={(id) =>
              updateProgress((prev) =>
                recordDailyActivity({
                  ...prev,
                  tasykilSolvedIds: prev.tasykilSolvedIds.includes(id)
                    ? prev.tasykilSolvedIds
                    : [...prev.tasykilSolvedIds, id],
                })
              )
            }
            onBack={() => navigate('/bahasa-arab')}
          />
        ) : section === 'kitab' ? (
          <KitabReaderView
            readIds={progress.kitabReadIds}
            onMarkRead={(id) =>
              updateProgress((prev) =>
                recordDailyActivity({
                  ...prev,
                  kitabReadIds: prev.kitabReadIds.includes(id)
                    ? prev.kitabReadIds
                    : [...prev.kitabReadIds, id],
                })
              )
            }
            onSaveToSrs={handleSaveToSrs}
            onBack={() => navigate('/bahasa-arab')}
          />
        ) : section === 'sharaf' ? (
          <SharafDrillView onBack={() => navigate('/bahasa-arab')} />
        ) : section === 'ulasan' ? (
          <SrsReviewView
            cards={progress.srsCards}
            onUpdateCards={(nextCards) => updateProgress({ srsCards: nextCards })}
            onBack={() => navigate('/bahasa-arab')}
          />
        ) : section === 'tahap-5' ? (
          <Stage5LabView
            progress={progress}
            onToggleTabirat={(id) =>
              updateProgress((prev) => {
                const exists = prev.tabiratMasteredIds.includes(id);
                const nextIds = exists
                  ? prev.tabiratMasteredIds.filter((x) => x !== id)
                  : [...prev.tabiratMasteredIds, id];
                return recordDailyActivity({ ...prev, tabiratMasteredIds: nextIds });
              })
            }
            onSolveCloze={(id) =>
              updateProgress((prev) =>
                recordDailyActivity({
                  ...prev,
                  clozeSolvedIds: prev.clozeSolvedIds.includes(id)
                    ? prev.clozeSolvedIds
                    : [...prev.clozeSolvedIds, id],
                })
              )
            }
            onSolveDhamir={(id) =>
              updateProgress((prev) =>
                recordDailyActivity({
                  ...prev,
                  dhamirSolvedIds: prev.dhamirSolvedIds.includes(id)
                    ? prev.dhamirSolvedIds
                    : [...prev.dhamirSolvedIds, id],
                })
              )
            }
            onAddSrsItem={handleSaveToSrs}
            onBack={() => navigate('/bahasa-arab')}
          />
        ) : section === 'tahap-6' ? (
          <Stage6ChallengeView
            progress={progress}
            onSolveKitabQuiz={(id) =>
              updateProgress((prev) =>
                recordDailyActivity({
                  ...prev,
                  kitabQuizSolvedIds: prev.kitabQuizSolvedIds.includes(id)
                    ? prev.kitabQuizSolvedIds
                    : [...prev.kitabQuizSolvedIds, id],
                })
              )
            }
            onToggleKitabMastered={(id) =>
              updateProgress((prev) => {
                const exists = prev.kitabReadIds.includes(id);
                const nextIds = exists
                  ? prev.kitabReadIds.filter((x) => x !== id)
                  : [...prev.kitabReadIds, id];
                return recordDailyActivity({ ...prev, kitabReadIds: nextIds });
              })
            }
            onAddSrsItem={handleSaveToSrs}
            onBack={() => navigate('/bahasa-arab')}
          />
        ) : activeModule ? (
          /* Tampilan Detail Tahap Kurikulum + Rumus Cepat + Latihan */
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-secondary">
                  {activeModule.levelTag} &bull; Tahap {activeModule.order}/6
                </span>
                <h2 className="font-display text-lg sm:text-xl font-bold text-primary">{activeModule.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModuleId(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
              >
                <ArrowLeft size={14} /> Kembali
              </button>
            </div>

            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{activeModule.summary}</p>
              <div className="space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-primary">Rumus Praktis &amp; Contoh</h3>
                {activeModule.formulas.map((f, i) => (
                  <div key={i} className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-1.5">
                    <p className="text-xs font-black text-emerald-900">{f.title}</p>
                    <p className="text-xs text-slate-700">{f.rule}</p>
                    <p dir="rtl" style={ARABIC_FONT} className="text-2xl text-right text-primary font-bold pt-1">
                      {f.example}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Latihan Soal Tahap Ini */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-primary">Uji Pemahaman Tahap Ini</h3>
              {activeModule.practice.map((pq, pIdx) => {
                const picked = moduleAnswers[pq.id];
                const isDone = picked !== undefined;
                return (
                  <div key={pq.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <p className="text-xs sm:text-sm font-bold text-slate-900" style={ARABIC_FONT}>
                      {pIdx + 1}. {pq.prompt}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {pq.options.map((opt, oIdx) => {
                        const isPicked = picked === oIdx;
                        const isRight = oIdx === pq.correctIndex;
                        let cls = 'bg-white border-slate-200 hover:border-primary/40';
                        if (isDone) {
                          if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
                          else if (isPicked) cls = 'bg-rose-50 border-rose-400 text-rose-800';
                          else cls = 'bg-white border-slate-100 opacity-60';
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={isDone}
                            onClick={() => setModuleAnswers((prev) => ({ ...prev, [pq.id]: oIdx }))}
                            className={`p-3 rounded-xl border-2 text-left text-xs font-semibold transition-all ${cls}`}
                            style={ARABIC_FONT}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {isDone && (
                      <p className="text-xs text-emerald-800 bg-emerald-50/80 p-2.5 rounded-xl border border-emerald-200">
                        {pq.explanation}
                      </p>
                    )}
                  </div>
                );
              })}

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    updateProgress((prev) => ({
                      ...prev,
                      completedModuleIds: prev.completedModuleIds.includes(activeModule.id)
                        ? prev.completedModuleIds
                        : [...prev.completedModuleIds, activeModule.id],
                    }));
                    setActiveModuleId(null);
                  }}
                  className="flex-1 py-3 px-5 rounded-2xl bg-primary hover:bg-forest text-white text-xs font-black inline-flex items-center justify-center gap-2 shadow-md"
                >
                  <CheckCircle2 size={15} />
                  <span>Tandai Selesai &amp; Kembali ke Peta Belajar</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Dashboard Utama /bahasa-arab */
          <>
            {/* Banner Ujian Penempatan Awal / Status Level */}
            <div className="bg-gradient-to-br from-primary via-primary to-forest text-ivory rounded-[2rem] p-6 sm:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-secondary-light text-[11px] font-black uppercase tracking-wider">
                  <Compass size={13} />
                  {placement ? `Level Anda: ${placement.level.title}` : 'Langkah Pertama • Pemetaan Level'}
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                  {placement
                    ? 'Lanjutkan Belajar dari Titik Start Anda Menuju Mahir Kitab Gundul'
                    : 'Ukur Kemampuan Nahwu, Sharaf & Mufradat Anda Sebelum Mulai'}
                </h2>
                <p className="text-ivory/85 text-xs sm:text-sm leading-relaxed">
                  {placement
                    ? `${placement.level.desc} (${placement.totalCorrect}/${placement.totalQuestions} benar pada ujian awal).`
                    : 'Karena Anda tidak memulai dari nol, kerjakan Ujian Penempatan Awal (20 soal singkat) agar sistem langsung melompati materi yang sudah Anda kuasai.'}
                </p>

                {placement && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {PILLARS.map((p) => (
                      <span
                        key={p.id}
                        className="px-2.5 py-1 rounded-xl bg-white/15 text-[11px] font-bold"
                      >
                        {p.label.split(' ')[0]}: {placement.pillarStats[p.id]?.pct || 0}%
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('/bahasa-arab/ujian')}
                  className="px-5 py-3.5 rounded-2xl bg-secondary hover:bg-secondary-light text-forest font-black text-xs sm:text-sm shadow-lg inline-flex items-center justify-center gap-2"
                >
                  <Award size={17} />
                  <span>{placement ? 'Lihat Hasil / Ulangi Ujian' : 'Mulai Ujian Penempatan Awal'}</span>
                </button>
                {placement?.startModuleId && (
                  <button
                    type="button"
                    onClick={() => openModule(placement.startModuleId)}
                    className="px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <span>Lanjut ke Rekomendasi Tahap</span>
                    <ChevronRight size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Ringkasan Progres Terpadu (Tersimpan di D1) */}
            <section className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Progres Belajar Anda ({currentUser?.name || currentUser?.username || 'Akun Aktif'})
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-primary">
                    Fokus saat ini: {summary.currentStageTitle}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black">
                    <Flame size={13} className="text-amber-600" />
                    {summary.streakDays} Hari Streak &bull; {summary.dailyCountToday} Hari Ini
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-black">
                    Total Penguasaan: {summary.overallMasteryPct}%
                  </span>
                </div>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
                  style={{ width: `${summary.overallMasteryPct}%` }}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-black uppercase text-slate-400">Kurikulum</p>
                  <p className="text-base font-black text-slate-900">{summary.modulesDone}/{summary.totalModules} Tahap</p>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-100">
                  <p className="text-[10px] font-black uppercase text-amber-700">Lab Tahap 5</p>
                  <p className="text-base font-black text-amber-950">{summary.stage5Done}/{summary.stage5Total} Item</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-black uppercase text-slate-400">Latihan Tasykil</p>
                  <p className="text-base font-black text-slate-900">{summary.tasykilDone}/{summary.totalTasykil} Soal</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-black uppercase text-slate-400">Bedah Kitab</p>
                  <p className="text-base font-black text-slate-900">{summary.kitabDone}/{summary.totalKitab} Kitab</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 col-span-2 sm:col-span-1">
                  <p className="text-[10px] font-black uppercase text-slate-400">Kartu SRS</p>
                  <p className="text-base font-black text-slate-900">{summary.srsCount} Kartu</p>
                </div>
              </div>
            </section>

            {/* Fokus Khusus Tahap 5 & Tahap 6 */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Compass size={17} className="text-primary" />
                <h3 className="font-display text-lg font-bold text-primary">
                  Fokus Penguasaan Kitab: Tahap 5 &amp; Tahap 6
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('/bahasa-arab/tahap-5')}
                  className="bg-gradient-to-br from-amber-50 to-white rounded-3xl p-5 border border-amber-200 hover:border-amber-400 text-left shadow-sm hover:shadow-md transition-all flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase">
                      Tahap 5 &bull; {summary.stage5Done}/{summary.stage5Total} Selesai
                    </span>
                    <h4 className="font-display text-base sm:text-lg font-bold text-primary">
                      Laboratorium Kata Kunci &amp; Pola Kitab
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Kamus 16 Ta&apos;birat Kitab Ulama, Cloze Logika, Lacak Dhamir (Marji&apos;), dan Tarkib Blok Warna.
                    </p>
                  </div>
                  <ChevronRight size={18} className="text-amber-700 shrink-0 mt-1" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/bahasa-arab/tahap-6')}
                  className="bg-gradient-to-br from-emerald-50 to-white rounded-3xl p-5 border border-emerald-200 hover:border-emerald-400 text-left shadow-sm hover:shadow-md transition-all flex items-start justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black uppercase">
                      Tahap 6 &bull; {(progress.kitabQuizSolvedIds || []).length}/6 Paragraf Lulus
                    </span>
                    <h4 className="font-display text-base sm:text-lg font-bold text-primary">
                      Simulasi Uji Baca 1 Paragraf Kitab Gundul
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Uji 3 langkah (Tasykil 3 kata, Pemahaman makna, &amp; Bedah Kata SRS) pada 6 teks kitab klasik.
                    </p>
                  </div>
                  <ChevronRight size={18} className="text-emerald-700 shrink-0 mt-1" />
                </button>
              </div>
            </section>

            {/* 4 Mode Latihan Praktis Sehari-hari */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <Sparkles size={17} className="text-secondary" />
                <h3 className="font-display text-lg font-bold text-primary">4 Mode Latihan Praktis Baca Kitab</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    slug: 'tasykil',
                    title: 'Latihan Tasykil',
                    sub: 'Tentukan harakat akhir kata gundul + alasan I’rabnya.',
                    stat: `${progress.tasykilSolvedIds.length} selesai`,
                    icon: PenTool,
                    cls: 'border-emerald-200 hover:border-emerald-400',
                  },
                  {
                    slug: 'kitab',
                    title: 'Bedah Kitab Gundul',
                    sub: 'Klik setiap kata pada matan & hadits untuk lihat Wazan & I’rab.',
                    stat: `${progress.kitabReadIds.length} kitab`,
                    icon: BookOpen,
                    cls: 'border-amber-200 hover:border-amber-400',
                  },
                  {
                    slug: 'sharaf',
                    title: 'Mesin Sharaf',
                    sub: '1 akar kata jadi puluhan makna + kuis wazan mazid.',
                    stat: '4 keluarga akar',
                    icon: Layers,
                    cls: 'border-sky-200 hover:border-sky-400',
                  },
                  {
                    slug: 'ulasan',
                    title: 'Ulasan Pintar (SRS)',
                    sub: 'Flashcard kosakata kitab & kata simpanan Anda.',
                    stat: `${progress.srsCards.length} kartu`,
                    icon: Brain,
                    cls: 'border-purple-200 hover:border-purple-400',
                  },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.slug}
                      type="button"
                      onClick={() => navigate(`/bahasa-arab/${m.slug}`)}
                      className={`bg-white rounded-3xl p-4 sm:p-5 border-2 ${m.cls} shadow-sm text-left flex flex-col justify-between gap-3 transition-all hover:-translate-y-0.5`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                            <Icon size={18} />
                          </div>
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {m.stat}
                          </span>
                        </div>
                        <h4 className="font-display text-base font-bold text-primary">{m.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{m.sub}</p>
                      </div>
                      <span className="text-xs font-black text-secondary inline-flex items-center gap-1">
                        Buka Latihan <ChevronRight size={14} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Peta Kurikulum 6 Tahap */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="font-display text-lg font-bold text-primary">
                  Peta Kurikulum 6 Tahap Menuju Mahir Kitab
                </h3>
                <span className="text-xs font-bold text-slate-500">
                  {masteredSet.size}/{CURRICULUM_MODULES.length} Dikuasai
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {CURRICULUM_MODULES.map((mod) => {
                  const isMastered = masteredSet.has(mod.id);
                  const isRecommendedStart = placement?.startModuleId === mod.id;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => openModule(mod.id)}
                      className={`bg-white rounded-3xl p-4 sm:p-5 border-2 text-left transition-all flex items-start justify-between gap-3 ${
                        isRecommendedStart
                          ? 'border-secondary bg-amber-50/40 shadow-md'
                          : isMastered
                          ? 'border-emerald-200 bg-emerald-50/20'
                          : 'border-slate-200 hover:border-primary/40'
                      }`}
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black uppercase">
                            {mod.levelTag}
                          </span>
                          {isRecommendedStart && (
                            <span className="px-2 py-0.5 rounded-full bg-secondary text-white text-[10px] font-black uppercase">
                              Mulai di Sini
                            </span>
                          )}
                          {isMastered && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                              ✓ Dikuasai
                            </span>
                          )}
                        </div>
                        <h4 className="font-display text-base font-bold text-primary">{mod.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{mod.summary}</p>
                      </div>
                      <ChevronRight size={18} className="text-slate-400 shrink-0 mt-1" />
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
