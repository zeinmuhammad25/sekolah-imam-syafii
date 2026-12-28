import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Award,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import {
  PILLARS,
  PLACEMENT_QUESTIONS,
  CURRICULUM_MODULES,
  evaluatePlacement,
} from '../../utils/arabicMasteryEngine';

const ARABIC_FONT = { fontFamily: "'Amiri', 'Traditional Arabic', Georgia, serif" };

export default function ArabicPlacementView({ existingResult, onSaveResult, onStartRecommended, onBack }) {
  const [answers, setAnswers] = useState({});
  const [idx, setIdx] = useState(0);
  const [showReport, setShowReport] = useState(Boolean(existingResult));
  const [report, setReport] = useState(existingResult || null);

  const q = PLACEMENT_QUESTIONS[idx];
  const answeredCount = Object.keys(answers).length;

  const handleSelect = (optIdx) => {
    setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
  };

  const handleFinish = () => {
    const res = evaluatePlacement(answers);
    setReport(res);
    setShowReport(true);
    onSaveResult(res);
  };

  const handleRetake = () => {
    setAnswers({});
    setIdx(0);
    setShowReport(false);
  };

  if (showReport && report) {
    const startMod = CURRICULUM_MODULES.find((m) => m.id === report.startModuleId) || CURRICULUM_MODULES[0];
    const weakPillar = PILLARS.find((p) => p.id === report.weakestPillarId);

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="bg-gradient-to-br from-primary via-primary to-forest text-ivory rounded-[2rem] p-6 sm:p-8 shadow-xl space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-white/15 text-secondary-light text-[11px] font-black uppercase tracking-wider">
              Hasil Pemetaan Kemampuan
            </span>
            <span className="text-sm font-black text-secondary-light">
              {report.totalCorrect}/{report.totalQuestions} Benar ({report.overallPct}%)
            </span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold">{report.level.title}</h2>
          <p className="text-ivory/85 text-xs sm:text-sm leading-relaxed">{report.level.desc}</p>
        </div>

        {/* Rincian 4 Pilar */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
            Analisis Kekuatan &amp; Celah per Pilar
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {PILLARS.map((p) => {
              const st = report.pillarStats[p.id] || { correct: 0, total: 5, pct: 0 };
              const barColor =
                st.pct >= 80 ? 'bg-emerald-600' : st.pct >= 50 ? 'bg-amber-500' : 'bg-rose-500';
              return (
                <div key={p.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-black text-slate-900">{p.label}</p>
                      <p className="text-[11px] text-slate-500">{p.desc}</p>
                    </div>
                    <span className="text-sm font-black text-primary">{st.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div className={`h-full ${barColor} transition-all`} style={{ width: `${st.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-950 space-y-1.5">
            <p className="font-black inline-flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-600" /> Rekomendasi Jalur Belajar Anda
            </p>
            <p>
              • <b>{report.masteredModuleIds.length} tahap awal</b> otomatis ditandai lulus karena penguasaan pilar Anda sudah ≥ 80%.
            </p>
            <p>
              • Titik start Anda: <b>{startMod.title}</b>. Prioritaskan latihan pada pilar <b>{weakPillar?.label}</b>.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => onStartRecommended(startMod.id)}
            className="flex-1 py-3.5 px-5 rounded-2xl bg-primary hover:bg-forest text-white font-black text-sm shadow-md inline-flex items-center justify-center gap-2"
          >
            <Award size={17} />
            <span>Mulai dari {startMod.title.split(':')[0]}</span>
          </button>
          <button
            type="button"
            onClick={handleRetake}
            className="py-3.5 px-5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm inline-flex items-center justify-center gap-2"
          >
            <RefreshCw size={15} />
            <span>Ulangi Ujian</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="py-3.5 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
          >
            Peta Belajar
          </button>
        </div>
      </div>
    );
  }

  const pillarInfo = PILLARS.find((p) => p.id === q.pillar);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-secondary">
            Ujian Penempatan Awal &bull; {pillarInfo?.label}
          </span>
          <h2 className="font-display text-base sm:text-lg font-bold text-primary">
            Soal {idx + 1} dari {PLACEMENT_QUESTIONS.length}
          </h2>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
        >
          Kembali
        </button>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
          style={{ width: `${((idx + 1) / PLACEMENT_QUESTIONS.length) * 100}%` }}
        />
      </div>

      {/* Soal */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-5">
        <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed" style={ARABIC_FONT}>
          {q.prompt}
        </p>

        <div className="space-y-2.5">
          {q.options.map((opt, optIdx) => {
            const picked = answers[q.id] === optIdx;
            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => handleSelect(optIdx)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                  picked
                    ? 'border-primary bg-emerald-50/70 text-primary font-bold'
                    : 'border-slate-200 bg-white hover:border-primary/40 text-slate-800 font-medium'
                }`}
              >
                <span className="text-sm leading-relaxed" style={ARABIC_FONT}>
                  {opt}
                </span>
                {picked && <CheckCircle2 size={18} className="text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigasi */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
          className="px-4 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
        >
          <ArrowLeft size={14} /> Sebelumnya
        </button>

        {idx + 1 < PLACEMENT_QUESTIONS.length ? (
          <button
            type="button"
            onClick={() => setIdx((i) => i + 1)}
            className="px-5 py-3 rounded-2xl bg-primary hover:bg-forest text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm"
          >
            <span>Berikutnya</span>
            <ArrowRight size={14} />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="px-5 py-3 rounded-2xl bg-secondary hover:brightness-95 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md"
          >
            <CheckCircle2 size={15} />
            <span>Selesai &amp; Lihat Hasil ({answeredCount}/{PLACEMENT_QUESTIONS.length})</span>
          </button>
        )}
      </div>
    </div>
  );
}
