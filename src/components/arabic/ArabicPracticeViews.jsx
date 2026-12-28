import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Volume2,
  Eye,
  EyeOff,
  BookmarkPlus,
  RefreshCw,
  ArrowLeft,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import {
  TASYKIL_DRILLS,
  KITAB_TEXTS,
  SHARAF_ROOTS,
  generateSharafQuiz,
  speakArabicText,
} from '../../utils/arabicMasteryEngine';

const ARABIC_FONT = { fontFamily: "'Amiri', 'Traditional Arabic', Georgia, serif" };

const HARAKAT_CHOICES = [
  { id: 'dhammah', label: 'Dhammah (ـُ)', desc: 'Rafa’' },
  { id: 'fathah', label: 'Fathah (ـَ)', desc: 'Nashab' },
  { id: 'kasrah', label: 'Kasrah (ـِ)', desc: 'Jarr' },
  { id: 'sukun', label: 'Sukun (ـْ)', desc: 'Jazm / Mabni' },
];

// ==================== 1. LATIHAN TASYKIL & ALASAN I'RAB ====================
export function TasykilDrillView({ solvedIds = [], onMarkSolved, onBack }) {
  const [idx, setIdx] = useState(0);
  const [pickedHarakat, setPickedHarakat] = useState('');
  const [pickedReason, setPickedReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const item = TASYKIL_DRILLS[idx];
  const isAllCorrect =
    pickedHarakat === item.correctHarakat && pickedReason === item.correctReason;

  const handleCheck = () => {
    if (!pickedHarakat || !pickedReason) return;
    setSubmitted(true);
    if (isAllCorrect && onMarkSolved) {
      onMarkSolved(item.id);
    }
  };

  const handleNext = () => {
    setPickedHarakat('');
    setPickedReason('');
    setSubmitted(false);
    setIdx((i) => (i + 1) % TASYKIL_DRILLS.length);
  };

  const words = item.sentenceGundul.split(' ');

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-secondary">
            Latihan Tasykil &bull; {item.level} ({idx + 1}/{TASYKIL_DRILLS.length})
          </span>
          <h2 className="font-display text-lg font-bold text-primary">Tentukan Harakat Akhir &amp; Alasan I’rab</h2>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
        >
          <ArrowLeft size={14} /> Kembali
        </button>
      </div>

      {/* Kalimat Gundul */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border-2 border-emerald-100 shadow-sm text-center space-y-3">
        <p className="text-xs font-bold text-slate-500">
          Perhatikan kata yang disorot emas pada kalimat gundul berikut:
        </p>
        <div dir="rtl" style={ARABIC_FONT} className="text-3xl sm:text-4xl leading-[2.2] flex flex-wrap justify-center gap-x-3 gap-y-2">
          {words.map((w, i) => {
            const isTarget = w === item.targetWordGundul;
            return (
              <span
                key={i}
                className={
                  isTarget
                    ? 'px-3 py-0.5 rounded-xl bg-amber-100 text-amber-900 border-2 border-amber-400 font-bold'
                    : 'text-slate-900'
                }
              >
                {w}
              </span>
            );
          })}
        </div>
        {solvedIds.includes(item.id) && (
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
            ✓ Sudah Dikuasai
          </span>
        )}
      </div>

      {/* Langkah 1 & 2 */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div>
          <p className="text-xs font-black uppercase text-slate-500 mb-2">
            1. Pilih Harakat Akhir untuk “{item.targetWordGundul}”:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {HARAKAT_CHOICES.map((h) => {
              const active = pickedHarakat === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  disabled={submitted}
                  onClick={() => setPickedHarakat(h.id)}
                  className={`p-3 rounded-2xl border-2 text-center transition-all ${
                    active
                      ? 'border-primary bg-emerald-50 text-primary'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <p className="text-sm font-black">{h.label}</p>
                  <p className="text-[10px] font-semibold opacity-75">{h.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-black uppercase text-slate-500 mb-2">
            2. Mengapa harakat akhirnya demikian? (Alasan I’rab):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {item.reasonOptions.map((r) => {
              const active = pickedReason === r;
              return (
                <button
                  key={r}
                  type="button"
                  disabled={submitted}
                  onClick={() => setPickedReason(r)}
                  className={`p-3 rounded-2xl border-2 text-left text-xs font-bold transition-all ${
                    active
                      ? 'border-primary bg-emerald-50 text-primary'
                      : 'border-slate-200 bg-white hover:border-slate-300 text-slate-700'
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>

        {!submitted ? (
          <button
            type="button"
            disabled={!pickedHarakat || !pickedReason}
            onClick={handleCheck}
            className="w-full py-3.5 rounded-2xl bg-primary hover:bg-forest text-white font-black text-sm disabled:opacity-40 shadow-md"
          >
            Periksa Jawaban
          </button>
        ) : (
          <div
            className={`p-4 rounded-2xl border-2 space-y-2 ${
              isAllCorrect ? 'bg-emerald-50 border-emerald-300' : 'bg-amber-50 border-amber-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-black">
                {isAllCorrect ? (
                  <>
                    <CheckCircle2 size={18} className="text-emerald-600" />
                    <span className="text-emerald-800">Tepat Sekali!</span>
                  </>
                ) : (
                  <>
                    <XCircle size={18} className="text-amber-600" />
                    <span className="text-amber-900">
                      Yang tepat: {item.correctHarakat.toUpperCase()} — {item.correctReason}
                    </span>
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => speakArabicText(item.sentenceHarakaat)}
                className="p-2 rounded-xl bg-white border border-slate-200 text-primary"
                title="Dengar pelafalan"
              >
                <Volume2 size={15} />
              </button>
            </div>
            <p dir="rtl" style={ARABIC_FONT} className="text-2xl text-right text-slate-900 leading-loose">
              {item.sentenceHarakaat}
            </p>
            <p className="text-xs text-slate-700 font-semibold">Artinya: “{item.translation}”</p>
            <button
              type="button"
              onClick={handleNext}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-black hover:bg-black"
            >
              Soal Tasykil Berikutnya &rarr;
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ==================== 2. BEDAH KITAB BERJENJANG (GRADED KITAB READER) ====================
export function KitabReaderView({ readIds = [], onMarkRead, onSaveToSrs, onBack }) {
  const [kitabIdx, setKitabIdx] = useState(0);
  const [showHarakat, setShowHarakat] = useState(false); // default gundul untuk latihan!
  const [showTranslation, setShowTranslation] = useState(false);
  const [selectedTokenIdx, setSelectedTokenIdx] = useState(0);
  const [savedFeedback, setSavedFeedback] = useState('');

  const kitab = KITAB_TEXTS[kitabIdx];
  const activeToken = kitab.tokens[selectedTokenIdx] || kitab.tokens[0];

  const handleSelectKitab = (i) => {
    setKitabIdx(i);
    setSelectedTokenIdx(0);
    setShowTranslation(false);
    setSavedFeedback('');
  };

  const handleAddCard = () => {
    if (!onSaveToSrs || !activeToken) return;
    onSaveToSrs({
      id: `kitab-${activeToken.gundul}`,
      ar: activeToken.harakat,
      meaning: activeToken.meaning,
      note: `${activeToken.irab} (${activeToken.wazan})`,
    });
    setSavedFeedback(`"${activeToken.harakat}" ditambahkan ke Kartu Ulasan!`);
    setTimeout(() => setSavedFeedback(''), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-secondary">
            Bedah Kitab Interaktif &bull; Klik Kata untuk Analisis I’rab
          </span>
          <h2 className="font-display text-lg sm:text-xl font-bold text-primary">{kitab.title}</h2>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
        >
          <ArrowLeft size={14} /> Kembali
        </button>
      </div>

      {/* Pilihan Teks Kitab */}
      <div className="flex flex-wrap gap-2">
        {KITAB_TEXTS.map((k, i) => (
          <button
            key={k.id}
            type="button"
            onClick={() => handleSelectKitab(i)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              i === kitabIdx
                ? 'bg-primary text-white border-primary shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:border-primary/40'
            }`}
          >
            {k.level} — {k.source}
          </button>
        ))}
      </div>

      {/* Kontrol Mode Baca Gundul / Harakat */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowHarakat((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                showHarakat
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
            >
              {showHarakat ? <Eye size={14} /> : <EyeOff size={14} />}
              <span>{showHarakat ? 'Mode Berharakat' : 'Mode Kitab Gundul'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              <BookOpen size={14} />
              <span>{showTranslation ? 'Sembunyikan Arti' : 'Lihat Terjemah'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => speakArabicText(kitab.tokens.map((t) => t.harakat).join(' '))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold"
          >
            <Volume2 size={14} />
            <span>Dengar Bacaan</span>
          </button>
        </div>

        {/* Teks Arab Interaktif (Klik Per Kata) */}
        <div dir="rtl" style={ARABIC_FONT} className="text-3xl sm:text-4xl leading-[2.4] flex flex-wrap gap-x-2.5 gap-y-2 py-2">
          {kitab.tokens.map((tok, tIdx) => {
            const active = tIdx === selectedTokenIdx;
            return (
              <button
                key={tIdx}
                type="button"
                onClick={() => setSelectedTokenIdx(tIdx)}
                className={`px-2.5 py-0.5 rounded-xl transition-all border-2 ${
                  active
                    ? 'bg-emerald-50 border-primary text-primary shadow-sm'
                    : 'bg-transparent border-transparent hover:bg-slate-100 text-slate-900'
                }`}
              >
                {showHarakat ? tok.harakat : tok.gundul}
              </button>
            );
          })}
        </div>

        {showTranslation && (
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <b>Terjemah Utuh:</b> “{kitab.translation}”
          </div>
        )}
      </div>

      {/* Panel Bedah Tarkib & Sharaf Kata Terpilih */}
      <div className="bg-gradient-to-br from-emerald-50/80 to-ivory rounded-3xl p-5 border-2 border-emerald-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span dir="rtl" style={ARABIC_FONT} className="text-3xl sm:text-4xl font-bold text-primary">
              {activeToken.harakat}
            </span>
            <div>
              <p className="text-xs font-black text-slate-900">Arti: {activeToken.meaning}</p>
              <p className="text-[11px] font-semibold text-slate-500">{activeToken.pos}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddCard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-bold"
            >
              <BookmarkPlus size={14} />
              <span>Simpan ke Ulasan</span>
            </button>
            <button
              type="button"
              onClick={() => onMarkRead && onMarkRead(kitab.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold ${
                readIds.includes(kitab.id)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-black'
              }`}
            >
              {readIds.includes(kitab.id) ? '✓ Selesai Dibaca' : 'Tandai Paham'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-white rounded-xl p-3 border border-emerald-100">
            <p className="text-[10px] font-black uppercase text-slate-400">Akar Kata</p>
            <p className="font-bold text-slate-800 mt-0.5" style={ARABIC_FONT}>{activeToken.root}</p>
          </div>
          <div className="bg-white rounded-xl p-3 border border-emerald-100">
            <p className="text-[10px] font-black uppercase text-slate-400">Wazan / Pola</p>
            <p className="font-bold text-slate-800 mt-0.5" style={ARABIC_FONT}>{activeToken.wazan}</p>
          </div>
          <div className="bg-white rounded-xl p-3 border border-emerald-100">
            <p className="text-[10px] font-black uppercase text-slate-400">Kedudukan I’rab</p>
            <p className="font-bold text-primary mt-0.5">{activeToken.irab}</p>
          </div>
        </div>

        {savedFeedback && (
          <p className="text-xs font-bold text-emerald-700">{savedFeedback}</p>
        )}
      </div>
    </div>
  );
}

// ==================== 3. DRILL SHARAF ("1 AKAR BANYAK ARTI") ====================
export function SharafDrillView({ onBack }) {
  const [rootIdx, setRootIdx] = useState(0);
  const [mode, setMode] = useState('explore'); // 'explore' | 'quiz'
  const [quiz, setQuiz] = useState(() => generateSharafQuiz(6));
  const [qIdx, setQIdx] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);

  const root = SHARAF_ROOTS[rootIdx];
  const currentQ = quiz[qIdx];

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-secondary">
            Mesin Sharaf &bull; 1 Akar Banyak Arti
          </span>
          <h2 className="font-display text-lg font-bold text-primary">Eksplorasi Wazan &amp; Kuis Makna</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode(mode === 'explore' ? 'quiz' : 'explore')}
            className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-bold"
          >
            {mode === 'explore' ? 'Uji Tebak Makna →' : '← Lihat Tabel Akar'}
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
          >
            Kembali
          </button>
        </div>
      </div>

      {mode === 'explore' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {SHARAF_ROOTS.map((r, i) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRootIdx(i)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  i === rootIdx
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <span style={ARABIC_FONT} className="text-base mr-1.5">{r.root}</span>
                <span>({r.coreMeaning})</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {root.derivatives.map((d) => (
              <div key={d.form} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase text-secondary">{d.type} &bull; {d.wazan}</span>
                  <p className="text-sm font-black text-slate-900 mt-0.5">{d.meaning}</p>
                </div>
                <span dir="rtl" style={ARABIC_FONT} className="text-3xl font-bold text-primary shrink-0">
                  {d.form}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Soal {qIdx + 1} / {quiz.length}</span>
            <span className="text-emerald-700 font-black">Skor: {score}</span>
          </div>

          <div className="text-center py-3 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase">
              Akar {currentQ.root} &bull; {currentQ.type} ({currentQ.wazan})
            </span>
            <p dir="rtl" style={ARABIC_FONT} className="text-5xl text-primary font-bold py-1">
              {currentQ.word}
            </p>
            <p className="text-xs font-bold text-slate-500">Apa arti kata di atas berdasarkan wazannya?</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQ.options.map((opt) => {
              const isPicked = picked === opt;
              const isRight = opt === currentQ.correctAnswer;
              let cls = 'border-slate-200 bg-white hover:border-primary/40';
              if (picked) {
                if (isRight) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold';
                else if (isPicked) cls = 'border-rose-400 bg-rose-50 text-rose-800';
                else cls = 'border-slate-100 opacity-60';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(picked)}
                  onClick={() => {
                    setPicked(opt);
                    if (opt === currentQ.correctAnswer) setScore((s) => s + 1);
                  }}
                  className={`p-3.5 rounded-2xl border-2 text-left text-xs sm:text-sm font-semibold transition-all ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {picked && (
            <div className="flex justify-end">
              {qIdx + 1 < quiz.length ? (
                <button
                  type="button"
                  onClick={() => {
                    setPicked(null);
                    setQIdx((i) => i + 1);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-black"
                >
                  Lanjut &rarr;
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setQuiz(generateSharafQuiz(6));
                    setQIdx(0);
                    setPicked(null);
                    setScore(0);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-secondary text-white text-xs font-black"
                >
                  <RefreshCw size={14} /> Main Kuis Sharaf Lagi
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ==================== 4. ULASAN PINTAR (SPACED REPETITION) ====================
export function SrsReviewView({ cards = [], onUpdateCards, onBack }) {
  const [revealed, setRevealed] = useState(false);
  const [idx, setIdx] = useState(0);

  const dueCards = useMemo(() => {
    const now = Date.now();
    const due = cards.filter((c) => !c.nextReviewAt || c.nextReviewAt <= now);
    return due.length ? due : cards;
  }, [cards]);

  const card = dueCards[idx % Math.max(dueCards.length, 1)];

  const handleRate = (remembered) => {
    if (!card) return;
    const nextInterval = remembered ? Math.min((card.intervalDays || 1) * 2, 30) : 1;
    const nextReviewAt = remembered ? Date.now() + nextInterval * 86400 * 1000 : Date.now() + 60 * 1000;
    const updated = cards.map((c) =>
      c.id === card.id ? { ...c, intervalDays: nextInterval, nextReviewAt } : c
    );
    onUpdateCards(updated);
    setRevealed(false);
    setIdx((i) => (i + 1) % dueCards.length);
  };

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-secondary">
            Spaced Repetition ({cards.length} Kartu Tersimpan)
          </span>
          <h2 className="font-display text-lg font-bold text-primary">Ulasan Kosakata &amp; Kaidah Kitab</h2>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
        >
          Kembali
        </button>
      </div>

      {card && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-md text-center space-y-4">
          <p className="text-[11px] font-black uppercase text-slate-400">
            Kartu {(idx % dueCards.length) + 1} / {dueCards.length} &bull; Interval: {card.intervalDays || 1} hari
          </p>
          <p dir="rtl" style={ARABIC_FONT} className="text-5xl text-primary font-bold py-2">
            {card.ar}
          </p>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="px-6 py-3 rounded-2xl bg-primary hover:bg-forest text-white text-sm font-black shadow-md"
            >
              Tampilkan Arti &amp; Catatan
            </button>
          ) : (
            <div className="space-y-4 pt-2">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                <p className="text-base font-black text-emerald-900">{card.meaning}</p>
                {card.note && <p className="text-xs text-emerald-700">{card.note}</p>}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleRate(false)}
                  className="py-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-black"
                >
                  Ulangi Lagi (1 hari)
                </button>
                <button
                  type="button"
                  onClick={() => handleRate(true)}
                  className="py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center justify-center gap-1"
                >
                  <Sparkles size={14} /> Hafal Mantap
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
