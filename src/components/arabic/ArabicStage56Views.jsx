import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Link2,
  PlusCircle,
  Puzzle,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  CLOZE_LOGIC_DRILLS,
  DHAMIR_DRILLS,
  KITAB_TEXTS,
  TABIRAT_GROUPS,
  TARKIB_BLOCKS,
  speakArabicText,
} from '../../utils/arabicMasteryEngine';

const BLOCK_COLORS = {
  amber: {
    wrap: 'bg-amber-50 border-amber-200 text-amber-950',
    badge: 'bg-amber-200/80 text-amber-900',
  },
  emerald: {
    wrap: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    badge: 'bg-emerald-200/80 text-emerald-900',
  },
  sky: {
    wrap: 'bg-sky-50 border-sky-200 text-sky-950',
    badge: 'bg-sky-200/80 text-sky-900',
  },
  rose: {
    wrap: 'bg-rose-50 border-rose-200 text-rose-950',
    badge: 'bg-rose-200/80 text-rose-900',
  },
  purple: {
    wrap: 'bg-purple-50 border-purple-200 text-purple-950',
    badge: 'bg-purple-200/80 text-purple-900',
  },
};

const HARAKAT_CHOICES = [
  { id: 'dhammah', label: 'Dhammah ( ـُ )', symbol: 'ـُ' },
  { id: 'fathah', label: 'Fathah ( ـَ )', symbol: 'ـَ' },
  { id: 'kasrah', label: 'Kasrah ( ـِ )', symbol: 'ـِ' },
  { id: 'sukun', label: 'Sukun ( ـْ )', symbol: 'ـْ' },
];

export function Stage5LabView({
  progress,
  onToggleTabirat,
  onSolveCloze,
  onSolveDhamir,
  onAddSrsItem,
  onBack,
}) {
  const [activeTab, setActiveTab] = useState('tabirat');

  // Tab 1: Ta'birat Kitab
  const [selectedCategory, setSelectedCategory] = useState(
    TABIRAT_GROUPS[0]?.category || ''
  );
  const [showTabiratHarakat, setShowTabiratHarakat] = useState(true);

  // Tab 2: Cloze Logika
  const [clozeIdx, setClozeIdx] = useState(0);
  const [clozePicked, setClozePicked] = useState(null);

  // Tab 3: Lacak Dhamir
  const [dhamirIdx, setDhamirIdx] = useState(0);
  const [dhamirPicked, setDhamirPicked] = useState(null);

  // Tab 4: Tarkib Blok Warna
  const [tarkibIdx, setTarkibIdx] = useState(0);
  const [showTarkibHarakat, setShowTarkibHarakat] = useState(false);

  const tabiratMastered = progress?.tabiratMasteredIds || [];
  const clozeSolved = progress?.clozeSolvedIds || [];
  const dhamirSolved = progress?.dhamirSolvedIds || [];
  const srsIds = useMemo(
    () => new Set((progress?.srsCards || []).map((item) => item.id)),
    [progress?.srsCards]
  );

  const currentGroup =
    TABIRAT_GROUPS.find((g) => g.category === selectedCategory) || TABIRAT_GROUPS[0];
  const currentCloze = CLOZE_LOGIC_DRILLS[clozeIdx] || CLOZE_LOGIC_DRILLS[0];
  const currentDhamir = DHAMIR_DRILLS[dhamirIdx] || DHAMIR_DRILLS[0];
  const currentTarkib = TARKIB_BLOCKS[tarkibIdx] || TARKIB_BLOCKS[0];

  const handlePickCloze = (opt) => {
    if (!currentCloze) return;
    setClozePicked(opt);
    if (opt === currentCloze.correct) {
      onSolveCloze?.(currentCloze.id);
    }
  };

  const handlePickDhamir = (idx) => {
    if (!currentDhamir) return;
    setDhamirPicked(idx);
    if (idx === currentDhamir.correctIndex) {
      onSolveDhamir?.(currentDhamir.id);
    }
  };

  const tabs = [
    {
      id: 'tabirat',
      label: "Ta'birat Kitab",
      badge: `${tabiratMastered.length}/16`,
      icon: BookOpen,
    },
    {
      id: 'cloze',
      label: 'Cloze Logika',
      badge: `${clozeSolved.length}/${CLOZE_LOGIC_DRILLS.length}`,
      icon: Puzzle,
    },
    {
      id: 'dhamir',
      label: 'Lacak Dhamir',
      badge: `${dhamirSolved.length}/${DHAMIR_DRILLS.length}`,
      icon: Link2,
    },
    {
      id: 'tarkib',
      label: 'Tarkib Blok Warna',
      badge: `${TARKIB_BLOCKS.length} pola`,
      icon: Layers,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Peta Penguasaan
        </button>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          Laboratorium Tahap 5: Kata Kunci & Pola Kalimat Ulama
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl border text-left transition-all ${
                active
                  ? 'bg-primary text-white border-primary shadow-md'
                  : 'bg-white text-ink border-primary/15 hover:border-primary/40'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-xs sm:text-sm font-bold truncate">{tab.label}</span>
              </span>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                  active ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TA'BIRAT KITAB */}
      {activeTab === 'tabirat' && currentGroup && (
        <div className="bg-white rounded-3xl border border-primary/15 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-primary">
                Kamus Taktis Ta&apos;birat Kitab Ulama
              </h2>
              <p className="text-xs sm:text-sm text-ink/70 mt-0.5">
                Kuasai ungkapan pengikat yang paling sering muncul di kitab fikih, akidah, dan syarah hadits.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTabiratHarakat((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary/20 text-xs font-semibold text-primary hover:bg-primary/5"
            >
              {showTabiratHarakat ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showTabiratHarakat ? 'Uji Mode Gundul' : 'Tampilkan Harakat'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {TABIRAT_GROUPS.map((grp) => {
              const active = grp.category === currentGroup.category;
              return (
                <button
                  key={grp.category}
                  type="button"
                  onClick={() => setSelectedCategory(grp.category)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-ivory/70 text-ink/80 border-primary/15 hover:border-primary/40'
                  }`}
                >
                  {grp.category}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentGroup.items.map((item) => {
              const mastered = tabiratMastered.includes(item.id);
              const inSrs = srsIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 space-y-3 transition-all ${
                    mastered
                      ? 'bg-emerald-50/60 border-emerald-300'
                      : 'bg-ivory/40 border-primary/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-right flex-1" dir="rtl">
                      <p className="font-serif text-2xl sm:text-3xl font-bold text-primary leading-relaxed">
                        {showTabiratHarakat ? item.harakat : item.ar}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakArabicText(item.harakat)}
                      className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 shrink-0"
                      title="Dengarkan pelafalan"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-ink">{item.meaning}</p>
                    <p className="text-xs text-ink/70 mt-1">{item.note}</p>
                  </div>

                  <div className="rounded-xl bg-white border border-primary/10 p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-primary/60">
                        Contoh dalam Kitab
                      </span>
                      <button
                        type="button"
                        onClick={() => speakArabicText(item.exampleHarakat)}
                        className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Putar
                      </button>
                    </div>
                    <p dir="rtl" className="font-serif text-lg text-ink leading-loose">
                      {showTabiratHarakat ? item.exampleHarakat : item.exampleGundul}
                    </p>
                    <p className="text-xs text-ink/75 italic">{item.exampleId}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onToggleTabirat?.(item.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        mastered
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white border border-primary/20 text-primary hover:bg-primary/5'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {mastered ? 'Sudah Dikuasai' : 'Tandai Dikuasai'}
                    </button>
                    <button
                      type="button"
                      disabled={inSrs}
                      onClick={() =>
                        onAddSrsItem?.({
                          id: item.id,
                          ar: item.ar,
                          harakat: item.harakat,
                          meaning: item.meaning,
                          note: item.note,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        inSrs
                          ? 'bg-amber-100 text-amber-800 cursor-default'
                          : 'bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      {inSrs ? 'Tersimpan di SRS' : 'Simpan ke SRS'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CLOZE LOGIKA */}
      {activeTab === 'cloze' && currentCloze && (
        <div className="bg-white rounded-3xl border border-primary/15 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-primary">
                Isi Kata Pengikat Kitab (Cloze Logic Drill)
              </h2>
              <p className="text-xs sm:text-sm text-ink/70 mt-0.5">
                Pilih kata penghubung yang paling tepat agar alur logika kalimat kitab menjadi utuh.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
              Soal {clozeIdx + 1} / {CLOZE_LOGIC_DRILLS.length}
            </span>
          </div>

          <div className="rounded-2xl bg-ivory/60 border border-primary/15 p-5 text-right" dir="rtl">
            <p className="font-serif text-2xl sm:text-3xl text-ink leading-loose">
              {currentCloze.promptGundul}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentCloze.options.map((opt) => {
              const isPicked = clozePicked === opt;
              const isCorrect = opt === currentCloze.correct;
              let cls =
                'bg-white border-primary/20 text-ink hover:border-primary hover:bg-primary/5';
              if (clozePicked !== null) {
                if (isCorrect) {
                  cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                } else if (isPicked) {
                  cls = 'bg-rose-50 border-rose-400 text-rose-900';
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePickCloze(opt)}
                  className={`p-4 rounded-2xl border-2 text-right font-serif text-xl font-bold transition-all flex items-center justify-between gap-3 ${cls}`}
                  dir="rtl"
                >
                  <span>{opt}</span>
                  {clozePicked !== null && isCorrect && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                  {clozePicked !== null && isPicked && !isCorrect && (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {clozePicked !== null && (
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Kalimat Lengkap & Penjelasan
                </span>
                <button
                  type="button"
                  onClick={() => speakArabicText(currentCloze.harakatFull)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
                >
                  <Volume2 className="w-4 h-4" />
                  Dengarkan
                </button>
              </div>
              <p dir="rtl" className="font-serif text-xl text-emerald-950 leading-loose">
                {currentCloze.harakatFull}
              </p>
              <p className="text-sm font-semibold text-ink">{currentCloze.translation}</p>
              <p className="text-xs text-ink/80">{currentCloze.explanation}</p>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={clozeIdx === 0}
              onClick={() => {
                setClozeIdx((i) => Math.max(0, i - 1));
                setClozePicked(null);
              }}
              className="px-4 py-2 rounded-xl border border-primary/20 text-xs font-bold text-primary disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => {
                setClozeIdx((i) => (i + 1) % CLOZE_LOGIC_DRILLS.length);
                setClozePicked(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90"
            >
              Soal Berikutnya
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: LACAK DHAMIR */}
      {activeTab === 'dhamir' && currentDhamir && (
        <div className="bg-white rounded-3xl border border-primary/15 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-primary">
                Pelacakan Marji&apos;ud-Dhamir (Rujukan Kata Ganti)
              </h2>
              <p className="text-xs sm:text-sm text-ink/70 mt-0.5">
                Kesalahan paling umum saat membaca kitab gundul adalah salah merujuk kata ganti (-هُ / -هَا / -هُمْ).
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
              Latihan {dhamirIdx + 1} / {DHAMIR_DRILLS.length}
            </span>
          </div>

          <div className="rounded-2xl bg-ivory/60 border border-primary/15 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                Fokus Dhamir: {currentDhamir.highlightedDhamir}
              </span>
              <button
                type="button"
                onClick={() => speakArabicText(currentDhamir.sentenceGundul)}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                <Volume2 className="w-4 h-4" />
                Putar Kalimat
              </button>
            </div>
            <p dir="rtl" className="font-serif text-2xl sm:text-3xl text-ink leading-loose">
              {currentDhamir.sentenceGundul}
            </p>
            <p className="text-sm font-bold text-primary">{currentDhamir.question}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentDhamir.options.map((opt, idx) => {
              const isPicked = dhamirPicked === idx;
              const isCorrect = idx === currentDhamir.correctIndex;
              let cls =
                'bg-white border-primary/20 text-ink hover:border-primary hover:bg-primary/5';
              if (dhamirPicked !== null) {
                if (isCorrect) {
                  cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                } else if (isPicked) {
                  cls = 'bg-rose-50 border-rose-400 text-rose-900';
                }
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePickDhamir(idx)}
                  className={`p-3.5 rounded-2xl border-2 text-left text-sm font-bold transition-all flex items-center justify-between gap-2 ${cls}`}
                >
                  <span>{opt}</span>
                  {dhamirPicked !== null && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  {dhamirPicked !== null && isPicked && !isCorrect && (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {dhamirPicked !== null && (
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 text-xs sm:text-sm text-sky-950">
              <span className="font-bold">Analisis Rujukan: </span>
              {currentDhamir.explanation}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={dhamirIdx === 0}
              onClick={() => {
                setDhamirIdx((i) => Math.max(0, i - 1));
                setDhamirPicked(null);
              }}
              className="px-4 py-2 rounded-xl border border-primary/20 text-xs font-bold text-primary disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              onClick={() => {
                setDhamirIdx((i) => (i + 1) % DHAMIR_DRILLS.length);
                setDhamirPicked(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90"
            >
              Latihan Berikutnya
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: TARKIB BLOK WARNA */}
      {activeTab === 'tarkib' && currentTarkib && (
        <div className="bg-white rounded-3xl border border-primary/15 p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-xl font-bold text-primary">
                Pemecah Kalimat Panjang (Tarkib Blok Warna)
              </h2>
              <p className="text-xs sm:text-sm text-ink/70 mt-0.5">
                Pecah jumlah panjang menjadi blok peran gramatikal (Fi&apos;il, Fa&apos;il, Syarat, Jawab, Mudhaf) agar struktur maknanya langsung terbaca.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowTarkibHarakat((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-primary/20 text-xs font-semibold text-primary hover:bg-primary/5"
            >
              {showTarkibHarakat ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showTarkibHarakat ? 'Mode Gundul' : 'Tampilkan Harakat'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {TARKIB_BLOCKS.map((tb, idx) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTarkibIdx(idx)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                  idx === tarkibIdx
                    ? 'bg-primary text-white border-primary'
                    : 'bg-ivory/60 text-ink border-primary/15 hover:border-primary/40'
                }`}
              >
                {tb.title}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ivory/60 border border-primary/15 p-4">
            <p className="text-sm font-bold text-primary">{currentTarkib.title}</p>
            <button
              type="button"
              onClick={() =>
                speakArabicText(currentTarkib.blocks.map((b) => b.harakat).join(' '))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Putar Seluruh Kalimat
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" dir="rtl">
            {currentTarkib.blocks.map((blk, i) => {
              const style = BLOCK_COLORS[blk.color] || BLOCK_COLORS.amber;
              return (
                <div
                  key={`${currentTarkib.id}-${i}`}
                  className={`rounded-2xl border p-4 space-y-2 ${style.wrap}`}
                >
                  <div className="flex items-center justify-between gap-2" dir="ltr">
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${style.badge}`}>
                      {blk.role}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakArabicText(blk.harakat)}
                      className="p-1 rounded-lg hover:bg-black/5"
                      title="Dengarkan blok"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-serif text-xl sm:text-2xl font-bold leading-loose">
                    {showTarkibHarakat ? blk.harakat : blk.gundul}
                  </p>
                  <p dir="ltr" className="text-xs font-medium opacity-85">
                    {blk.id}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function Stage6ChallengeView({
  progress,
  onSolveKitabQuiz,
  onToggleKitabMastered,
  onAddSrsItem,
  onBack,
}) {
  const challengeTexts = useMemo(
    () => KITAB_TEXTS.filter((k) => Array.isArray(k.multiTasykil) && k.comprehension),
    []
  );

  const [kitabIdx, setKitabIdx] = useState(0);
  const [step, setStep] = useState(1); // 1: Multi-Tasykil, 2: Pemahaman, 3: Bedah Kata & SRS
  const [tasykilAnswers, setTasykilAnswers] = useState({});
  const [tasykilChecked, setTasykilChecked] = useState(false);
  const [compPicked, setCompPicked] = useState(null);
  const [selectedTokenIdx, setSelectedTokenIdx] = useState(null);

  const currentKitab = challengeTexts[kitabIdx] || challengeTexts[0];
  const quizSolvedIds = progress?.kitabQuizSolvedIds || [];
  const masteredIds = progress?.kitabReadIds || [];
  const srsIds = useMemo(
    () => new Set((progress?.srsCards || []).map((item) => item.id)),
    [progress?.srsCards]
  );

  if (!currentKitab) return null;

  const targetMap = new Map(
    currentKitab.multiTasykil.map((mt) => [mt.tokenIdx, mt])
  );
  const allTasykilAnswered = currentKitab.multiTasykil.every(
    (mt) => Boolean(tasykilAnswers[mt.tokenIdx])
  );
  const tasykilScore = currentKitab.multiTasykil.filter(
    (mt) => tasykilAnswers[mt.tokenIdx] === mt.correct
  ).length;

  const switchKitab = (nextIdx) => {
    setKitabIdx(nextIdx);
    setStep(1);
    setTasykilAnswers({});
    setTasykilChecked(false);
    setCompPicked(null);
    setSelectedTokenIdx(null);
  };

  const handlePickComprehension = (idx) => {
    setCompPicked(idx);
    if (idx === currentKitab.comprehension.correctIndex) {
      onSolveKitabQuiz?.(currentKitab.id);
    }
  };

  const selectedToken =
    selectedTokenIdx !== null ? currentKitab.tokens?.[selectedTokenIdx] : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Peta Penguasaan
        </button>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          <Flame className="w-3.5 h-3.5 text-emerald-600" />
          Uji Kitab Tahap 6: {quizSolvedIds.length}/{challengeTexts.length} Paragraf Lulus
        </div>
      </div>

      {/* Kitab Selector */}
      <div className="flex flex-wrap gap-2">
        {challengeTexts.map((kitab, idx) => {
          const solved = quizSolvedIds.includes(kitab.id);
          const active = idx === kitabIdx;
          return (
            <button
              key={kitab.id}
              type="button"
              onClick={() => switchKitab(idx)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all inline-flex items-center gap-1.5 ${
                active
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : solved
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-white text-ink border-primary/15 hover:border-primary/40'
              }`}
            >
              {solved && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              <span>{kitab.title}</span>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-3xl border border-primary/15 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
              {currentKitab.level} • {currentKitab.source}
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary mt-2">
              {currentKitab.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => speakArabicText((currentKitab.tokens || []).map((t) => t.harakat).join(' '))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20"
          >
            <Volume2 className="w-4 h-4" />
            Dengarkan Paragraf
          </button>
        </div>

        {/* 3-Step Indicator */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { n: 1, title: '1. Tasykil 3 Kata' },
            { n: 2, title: '2. Uji Pemahaman' },
            { n: 3, title: '3. Bedah & SRS' },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n)}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold border text-center transition-all ${
                step === s.n
                  ? 'bg-primary text-white border-primary'
                  : 'bg-ivory/50 text-ink/75 border-primary/15 hover:border-primary/40'
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>

        {/* STEP 1: MULTI-TASYKIL */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-ivory/60 border border-primary/15 p-5" dir="rtl">
              <div className="flex flex-wrap gap-x-2.5 gap-y-3 font-serif text-2xl sm:text-3xl leading-loose">
                {(currentKitab.tokens || []).map((tok, idx) => {
                  const target = targetMap.get(idx);
                  if (!target) {
                    return (
                      <span key={idx} className="text-ink">
                        {tok.gundul}
                      </span>
                    );
                  }
                  const picked = tasykilAnswers[idx];
                  const correct = picked === target.correct;
                  let highlight = 'bg-amber-100 border-amber-400 text-amber-950';
                  if (tasykilChecked) {
                    highlight = correct
                      ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                      : 'bg-rose-100 border-rose-500 text-rose-950';
                  }
                  return (
                    <span
                      key={idx}
                      className={`px-2 py-0.5 rounded-xl border-b-2 font-bold ${highlight}`}
                    >
                      {tok.gundul}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              {currentKitab.multiTasykil.map((mt, idx) => {
                const picked = tasykilAnswers[mt.tokenIdx];
                const isCorrect = picked === mt.correct;
                return (
                  <div
                    key={mt.tokenIdx}
                    className="rounded-2xl border border-primary/15 p-4 space-y-2.5 bg-ivory/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-primary">
                        Kata Target #{idx + 1}
                      </span>
                      <span dir="rtl" className="font-serif text-2xl font-bold text-ink">
                        {mt.word}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {HARAKAT_CHOICES.map((ch) => {
                        const active = picked === ch.id;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => {
                              setTasykilAnswers((prev) => ({
                                ...prev,
                                [mt.tokenIdx]: ch.id,
                              }));
                              setTasykilChecked(false);
                            }}
                            className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                              active
                                ? 'bg-primary text-white border-primary'
                                : 'bg-white text-ink border-primary/15 hover:border-primary/40'
                            }`}
                          >
                            {ch.label}
                          </button>
                        );
                      })}
                    </div>
                    {tasykilChecked && (
                      <p
                        className={`text-xs font-semibold ${
                          isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isCorrect ? 'Benar! ' : `Kurang tepat (jawaban: ${mt.correct}). `}
                        {mt.reason}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={!allTasykilAnswered}
                onClick={() => setTasykilChecked(true)}
                className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold disabled:opacity-40 hover:bg-amber-700"
              >
                Periksa Tasykil ({tasykilScore}/{currentKitab.multiTasykil.length})
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90"
              >
                Lanjut ke Uji Pemahaman
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: UJI PEMAHAMAN */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-ivory/60 border border-primary/15 p-5" dir="rtl">
              <p className="font-serif text-2xl sm:text-3xl text-ink leading-loose">
                {(currentKitab.tokens || []).map((t) => t.gundul).join(' ')}
              </p>
            </div>

            <p className="text-sm font-bold text-primary">
              {currentKitab.comprehension.prompt}
            </p>

            <div className="space-y-2.5">
              {currentKitab.comprehension.options.map((opt, idx) => {
                const isPicked = compPicked === idx;
                const isCorrect = idx === currentKitab.comprehension.correctIndex;
                let cls =
                  'bg-white border-primary/20 text-ink hover:border-primary hover:bg-primary/5';
                if (compPicked !== null) {
                  if (isCorrect) {
                    cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                  } else if (isPicked) {
                    cls = 'bg-rose-50 border-rose-400 text-rose-950';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handlePickComprehension(idx)}
                    className={`w-full p-4 rounded-2xl border-2 text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-3 ${cls}`}
                  >
                    <span>{opt}</span>
                    {compPicked !== null && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    )}
                    {compPicked !== null && isPicked && !isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 rounded-xl border border-primary/20 text-xs font-bold text-primary"
              >
                Kembali ke Tasykil
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90"
              >
                Buka Bedah Kata & Harakat Lengkap
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: BEDAH KATA & SRS */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-emerald-50/50 border border-emerald-200 p-5 space-y-3">
              <p className="text-xs font-bold text-emerald-800">
                Klik salah satu kata berharakat di bawah untuk membedah Tarkib & Wazan-nya:
              </p>
              <div className="flex flex-wrap gap-2" dir="rtl">
                {(currentKitab.tokens || []).map((tok, idx) => {
                  const active = selectedTokenIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedTokenIdx(idx)}
                      className={`px-2.5 py-1 rounded-xl font-serif text-xl sm:text-2xl transition-all ${
                        active
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-white border border-emerald-200 text-ink hover:border-primary'
                      }`}
                    >
                      {tok.harakat}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs sm:text-sm text-ink/85 pt-2 border-t border-emerald-200/70">
                <span className="font-bold">Terjemah Utuh: </span>
                {currentKitab.translation}
              </p>
            </div>

            {selectedToken && (
              <div className="rounded-2xl bg-ivory/70 border border-primary/20 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span dir="rtl" className="font-serif text-2xl font-bold text-primary">
                      {selectedToken.harakat}
                    </span>
                    <span className="text-sm font-bold text-ink">{selectedToken.meaning}</span>
                  </div>
                  <button
                    type="button"
                    disabled={srsIds.has(`tok-${currentKitab.id}-${selectedTokenIdx}`)}
                    onClick={() =>
                      onAddSrsItem?.({
                        id: `tok-${currentKitab.id}-${selectedTokenIdx}`,
                        ar: selectedToken.gundul,
                        harakat: selectedToken.harakat,
                        meaning: selectedToken.meaning,
                        note: `${selectedToken.irab} • ${selectedToken.wazan}`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold disabled:opacity-50"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    {srsIds.has(`tok-${currentKitab.id}-${selectedTokenIdx}`)
                      ? 'Sudah di SRS'
                      : 'Simpan Kata ke SRS'}
                  </button>
                </div>
                <p className="text-xs text-ink/80">
                  <span className="font-bold">Tarkib / I&apos;rab:</span> {selectedToken.irab} •{' '}
                  <span className="font-bold">Sharaf/Wazan:</span> {selectedToken.wazan}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => onToggleKitabMastered?.(currentKitab.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  masteredIds.includes(currentKitab.id)
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 border border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {masteredIds.includes(currentKitab.id)
                  ? 'Paragraf Dikuasai'
                  : 'Tandai Paragraf Dikuasai'}
              </button>
              <button
                type="button"
                onClick={() => switchKitab((kitabIdx + 1) % challengeTexts.length)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary/90"
              >
                Paragraf Berikutnya
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
