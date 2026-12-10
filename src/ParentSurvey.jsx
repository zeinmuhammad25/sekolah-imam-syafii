import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Send,
  AlertCircle,
  Heart,
  MessageSquare,
  Building2,
  ShieldCheck,
  User,
  Users,
  GraduationCap,
  Loader2,
  PlusCircle,
} from 'lucide-react';
import { submitParentSurvey } from './services/gsheet';

const CLASS_OPTIONS = ['TK', 'SD 1', 'SD 2', 'SD 3'];

const INITIAL_FORM = {
  student_name: '',
  student_class: '',
  parent_name: '',
  keep_aspects: '',
  suggestions: '',
  attitude: '', // 'bersedia' | 'keberatan'
  objection_reason: '',
  website: '', // honeypot anti-spam
};

export default function ParentSurvey() {
  const [step, setStep] = useState(1); // 1 | 2 | 'success'
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSnapshot, setSubmittedSnapshot] = useState(null);
  const topRef = useRef(null);

  const scrollToTop = () => {
    setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === 'attitude' && value === 'bersedia' ? { objection_reason: '' } : {}),
    }));
    if (error) setError('');
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    if (form.student_name.trim().length < 2) {
      setError('Mohon isi Nama Lengkap Santri terlebih dahulu.');
      return;
    }
    if (!CLASS_OPTIONS.includes(form.student_class)) {
      setError('Mohon pilih Kelas Santri terlebih dahulu.');
      return;
    }
    if (form.parent_name.trim().length < 2) {
      setError('Mohon isi Nama Orang Tua / Wali terlebih dahulu.');
      return;
    }
    if (form.keep_aspects.trim().length < 2) {
      setError('Mohon tuliskan hal-hal baik yang perlu dipertahankan di sekolah.');
      return;
    }
    if (form.suggestions.trim().length < 2) {
      setError('Mohon tuliskan saran dan masukan untuk pengelola sekolah dan guru.');
      return;
    }
    setError('');
    setStep(2);
    scrollToTop();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!form.attitude) {
      setError('Mohon pilih salah satu tanggapan Anda terkait rencana Infak Pendidikan.');
      return;
    }
    if (form.attitude === 'keberatan' && form.objection_reason.trim().length < 3) {
      setError('Karena Anda memilih keberatan, mohon tuliskan alasannya pada kolom yang tersedia.');
      return;
    }

    setError('');
    setSubmitting(true);

    const res = await submitParentSurvey({
      student_name: form.student_name.trim(),
      student_class: form.student_class,
      parent_name: form.parent_name.trim(),
      keep_aspects: form.keep_aspects.trim(),
      suggestions: form.suggestions.trim(),
      attitude: form.attitude,
      objection_reason: form.attitude === 'keberatan' ? form.objection_reason.trim() : '',
      website: form.website,
    });

    setSubmitting(false);

    if (res?.success) {
      setSubmittedSnapshot({
        student_name: form.student_name.trim(),
        student_class: form.student_class,
        parent_name: form.parent_name.trim(),
        attitude: form.attitude,
      });
      setStep('success');
      scrollToTop();
    } else {
      setError(res?.error || 'Terjadi kendala saat mengirim angket. Silakan coba lagi.');
    }
  };

  const handleResetForAnotherChild = () => {
    setForm({
      ...INITIAL_FORM,
      parent_name: submittedSnapshot?.parent_name || '',
    });
    setError('');
    setStep(1);
    scrollToTop();
  };

  return (
    <div ref={topRef} className="min-h-screen bg-ivory text-ink flex flex-col">
      {/* Header / Banner Sekolah */}
      <header className="bg-primary text-white relative overflow-hidden border-b-4 border-secondary-light/80">
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-secondary-light via-transparent to-transparent" />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-7 sm:py-9 relative z-10 text-center">
          <div className="inline-flex items-center justify-center gap-3 mb-3">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/95 p-1.5 shadow-lg border border-secondary-light/40">
              <img
                src="/avatars/logo-tk.png"
                alt="Logo TK Qur'an Imam Syafi'i"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/95 p-1.5 shadow-lg border border-secondary-light/40">
              <img
                src="/avatars/logo.png"
                alt="Logo SD Islam Imam Syafi'i"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
          </div>
          <p className="text-[11px] sm:text-xs font-bold tracking-[0.2em] uppercase text-secondary-light mb-1">
            Yayasan Nashirus Sunnah Percut
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            TK &amp; SD Islam Imam Syafi’i
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-emerald-100/90 max-w-xl mx-auto leading-relaxed">
            Angket Evaluasi Orang Tua Santri &amp; Penjajakan Kebijakan Sekolah
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Progress Stepper (hanya tampil saat belum selesai) */}
        {step !== 'success' && (
          <div className="mb-6 bg-white rounded-2xl p-4 border border-primary/10 shadow-sm">
            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold">
              <div className={`flex items-center gap-2 ${step === 1 ? 'text-primary' : 'text-emerald-700'}`}>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    step === 1
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {step > 1 ? '✓' : '1'}
                </span>
                <span>Identitas &amp; Masukan</span>
              </div>
              <div className="flex-1 h-0.5 bg-slate-200 mx-1 sm:mx-3 overflow-hidden rounded-full">
                <div
                  className={`h-full bg-secondary-light transition-all duration-300 ${
                    step === 2 ? 'w-full' : 'w-1/2'
                  }`}
                />
              </div>
              <div className={`flex items-center gap-2 ${step === 2 ? 'text-primary' : 'text-slate-400'}`}>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                    step === 2 ? 'bg-primary text-white shadow-sm' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  2
                </span>
                <span>Informasi &amp; Tanggapan</span>
              </div>
            </div>
          </div>
        )}

        {/* Alert Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-5 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex items-start gap-3 shadow-sm"
            >
              <AlertCircle size={20} className="shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {/* ==================== STEP 1 ==================== */}
          {step === 1 && (
            <motion.form
              key="step1"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.22 }}
              onSubmit={handleNextStep}
              className="space-y-6"
            >
              {/* Salam Pembuka */}
              <div className="bg-white rounded-3xl p-5 sm:p-7 border border-primary/10 shadow-sm">
                <p className="text-sm sm:text-base font-bold text-primary mb-2">
                  Assalamu’alaikum Warahmatullahi Wabarakatuh
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Jazakumullahu khairan kepada Bapak/Ibu Wali Santri atas kepercayaan dan kerja samanya dalam mendidik putra-putri kita di{' '}
                  <strong className="text-primary">Sekolah Islam Imam Syafi’i</strong>. Mohon kesediaan Bapak/Ibu meluangkan waktu sejenak untuk mengisi angket ini demi perbaikan mutu pendidikan dan kebijakan sekolah ke depannya.
                </p>
              </div>

              {/* Identitas Santri & Wali Murid */}
              <div className="bg-white rounded-3xl p-5 sm:p-7 border border-primary/10 shadow-sm space-y-5">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <User size={18} />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-primary">1. Identitas Santri &amp; Orang Tua</h2>
                    <p className="text-xs text-slate-500">Isi data putra/putri Anda sesuai kelas saat ini.</p>
                  </div>
                </div>

                {/* Honeypot hidden field */}
                <div className="hidden" aria-hidden="true">
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website}
                    onChange={(e) => updateField('website', e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Nama Lengkap Santri <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <GraduationCap size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="Ketik nama lengkap santri"
                        value={form.student_name}
                        onChange={(e) => updateField('student_name', e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/10 outline-none text-sm transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-1.5">
                      Kelas Santri <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={form.student_class}
                      onChange={(e) => updateField('student_class', e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/10 outline-none text-sm transition-all"
                    >
                      <option value="">-- Pilih Kelas --</option>
                      {CLASS_OPTIONS.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls === 'TK' ? 'TK (Taman Kanak-Kanak)' : `Kelas ${cls}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">
                    Nama Orang Tua / Wali Santri <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Users size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Ketik nama Ayah / Ibu / Wali"
                      value={form.parent_name}
                      onChange={(e) => updateField('parent_name', e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/10 outline-none text-sm transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Evaluasi & Masukan */}
              <div className="bg-white rounded-3xl p-5 sm:p-7 border border-primary/10 shadow-sm space-y-5">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
                  <div className="w-9 h-9 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center">
                    <MessageSquare size={18} />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-primary">2. Apresiasi &amp; Masukan untuk Sekolah</h2>
                    <p className="text-xs text-slate-500">Suara Bapak/Ibu menjadi bahan evaluasi penting bagi kami.</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">
                    Hal-Hal Baik yang Perlu Dipertahankan <span className="text-rose-500">*</span>
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Menurut Bapak/Ibu, program, pembiasaan adab/ibadah, atau kegiatan belajar apa yang sudah berjalan baik dan perlu terus dipertahankan di lingkungan sekolah?
                  </p>
                  <textarea
                    required
                    rows={3}
                    placeholder="Contoh: Pembiasaan hafalan Al-Qur'an, adab sopan santun, ketelatenan guru..."
                    value={form.keep_aspects}
                    onChange={(e) => updateField('keep_aspects', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/10 outline-none text-sm transition-all resize-y"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">
                    Saran &amp; Masukan untuk Pengelola Sekolah dan Guru <span className="text-rose-500">*</span>
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Tuliskan kritik membangun, harapan, maupun saran Bapak/Ibu bagi pengelola dan dewan guru demi kemajuan kualitas sekolah ke depannya.
                  </p>
                  <textarea
                    required
                    rows={4}
                    placeholder="Tuliskan saran atau masukan Bapak/Ibu di sini..."
                    value={form.suggestions}
                    onChange={(e) => updateField('suggestions', e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/10 outline-none text-sm transition-all resize-y"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-primary hover:bg-primary-light text-white font-bold text-sm shadow-lg shadow-primary/20 transition-all"
                >
                  <span>Lanjut ke Informasi &amp; Penjajakan</span>
                  <ChevronRight size={18} />
                </button>
              </div>
            </motion.form>
          )}

          {/* ==================== STEP 2 ==================== */}
          {step === 2 && (
            <motion.form
              key="step2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.22 }}
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              {/* Narasi Kondisi & Sosialisasi Infak Pendidikan */}
              <div className="bg-white rounded-3xl p-5 sm:p-8 border-2 border-secondary/30 shadow-md relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-primary via-secondary-light to-primary" />

                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Building2 size={20} />
                  </div>
                  <div>
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-secondary mb-0.5">
                      Informasi Perkembangan Sekolah
                    </span>
                    <h2 className="font-display text-xl font-bold text-primary">
                      Perjalanan 4 Tahun &amp; Penjajakan Infak Pendidikan
                    </h2>
                  </div>
                </div>

                <div className="space-y-3.5 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                  <p>
                    Bapak/Ibu Wali Santri yang dirahmati Allah, alhamdulillah Sekolah Islam Imam Syafi’i kini telah berjalan selama{' '}
                    <strong className="text-primary">4 tahun</strong>. Selama empat tahun tersebut, seluruh proses pendidikan bagi santri dapat terselenggara dengan{' '}
                    <strong className="text-primary">uang sekolah gratis</strong> berkat gotong royong dan kebaikan para <em>muhsinin</em> (donatur) yang bahu-membahu membantu pembiayaan operasional sekolah—mulai dari honorarium guru, biaya operasional harian, hingga pembangunan fasilitas kelas.
                  </p>
                  <p>
                    Seiring bertambahnya waktu dan semakin banyaknya jumlah santri—ditambah insyaaAllah rencana penerimaan santri baru pada tahun ajaran mendatang—kebutuhan operasional sekolah pun semakin meningkat. Saat ini sekolah baru memiliki{' '}
                    <strong className="text-primary">4 ruang kelas yang tersedia</strong> (1 ruang kelas TK dan 3 ruang kelas SD), sementara{' '}
                    <strong className="text-primary">2 ruang kelas masih dalam tahap penyelesaian (finishing)</strong>, serta sekolah masih membutuhkan minimal{' '}
                    <strong className="text-primary">1 ruang kelas baru yang perlu dibangun dari awal</strong> di samping biaya operasional lainnya.
                  </p>
                  <div className="p-4 rounded-2xl bg-ivory border border-secondary/30">
                    <p className="text-slate-800">
                      Menimbang kondisi perkembangan tersebut, pihak sekolah sedang melakukan{' '}
                      <strong className="text-primary">penjajakan dan sosialisasi awal</strong> terkait rencana adanya{' '}
                      <strong className="text-primary">Infak Pendidikan sebesar Rp50.000 per bulan</strong> di waktu mendatang.
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 mt-2">
                      Perlu kami sampaikan dengan terbuka bahwa nilai Rp50.000/bulan tersebut sejatinya masih belum dapat menutupi keseluruhan biaya operasional maupun kebutuhan gaji guru, namun insyaaAllah sangat membantu meringankan kekurangan biaya operasional agar pendidikan putra-putri kita tetap berjalan optimal.
                    </p>
                  </div>
                </div>
              </div>

              {/* Pilihan Sikap Wali Murid */}
              <div className="bg-white rounded-3xl p-5 sm:p-7 border border-primary/10 shadow-sm space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-primary">
                    Tanggapan Bapak/Ibu Terkait Rencana Infak Pendidikan (Rp50.000/bulan) <span className="text-rose-500">*</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Pilih salah satu opsi yang sesuai dengan kondisi dan pandangan Bapak/Ibu.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {/* Opsi 1: Bersedia */}
                  <button
                    type="button"
                    onClick={() => updateField('attitude', 'bersedia')}
                    className={`w-full text-left p-4 sm:p-5 rounded-2xl border-2 transition-all flex items-start gap-3.5 ${
                      form.attitude === 'bersedia'
                        ? 'border-emerald-600 bg-emerald-50/70 shadow-sm'
                        : 'border-slate-200 hover:border-primary/40 bg-slate-50/50'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        form.attitude === 'bersedia' ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {form.attitude === 'bersedia' && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <div>
                      <p className="font-bold text-sm sm:text-base text-slate-800">
                        Bersedia &amp; Memaklumi
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                        InsyaaAllah memaklumi kondisi sekolah dan bersedia mendukung rencana Infak Pendidikan Rp50.000/bulan apabila diterapkan ke depannya.
                      </p>
                    </div>
                  </button>

                  {/* Opsi 2: Keberatan */}
                  <button
                    type="button"
                    onClick={() => updateField('attitude', 'keberatan')}
                    className={`w-full text-left p-4 sm:p-5 rounded-2xl border-2 transition-all flex items-start gap-3.5 ${
                      form.attitude === 'keberatan'
                        ? 'border-amber-600 bg-amber-50/70 shadow-sm'
                        : 'border-slate-200 hover:border-primary/40 bg-slate-50/50'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        form.attitude === 'keberatan' ? 'border-amber-600 bg-amber-600' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {form.attitude === 'keberatan' && <div className="w-2 h-2 rounded-full bg-white" />}
                    </div>
                    <div>
                      <p className="font-bold text-sm sm:text-base text-slate-800">
                        Keberatan
                      </p>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                        Belum dapat menyanggupi atau memiliki pertimbangan keberatan (wajib menuliskan alasannya di bawah).
                      </p>
                    </div>
                  </button>
                </div>

                {/* Kolom Alasan Keberatan (Conditional Wajib) */}
                <AnimatePresence>
                  {form.attitude === 'keberatan' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 space-y-2">
                        <label className="block text-sm font-bold text-amber-900">
                          Alasan Keberatan <span className="text-rose-600">*</span>
                        </label>
                        <textarea
                          required
                          rows={4}
                          placeholder="Mohon sampaikan alasan atau kendala Bapak/Ibu secara jujur, atau tuliskan apabila mengharapkan keringanan di bawah Rp50.000 (beserta nominal yang dirasa lebih terjangkau) agar menjadi bahan pertimbangan pihak sekolah..."
                          value={form.objection_reason}
                          onChange={(e) => updateField('objection_reason', e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-amber-50/40 border-2 border-amber-300 focus:border-amber-600 focus:bg-white outline-none text-sm transition-all resize-y"
                        />
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">
                          <ShieldCheck size={14} className="text-primary shrink-0" />
                          <span>Alasan Anda dijaga kerahasiaannya dan hanya dibaca oleh pihak sekolah sebagai bahan analisis kebijakan.</span>
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Tombol Navigasi & Submit */}
              <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setError('');
                    setStep(1);
                    scrollToTop();
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-sm transition-all"
                >
                  <ChevronLeft size={18} />
                  <span>Kembali ke Langkah 1</span>
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-primary hover:bg-primary-light disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-primary/20 transition-all"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Mengirim Tanggapan...</span>
                    </>
                  ) : (
                    <>
                      <Send size={17} />
                      <span>Kirim Angket Sekarang</span>
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          )}

          {/* ==================== SUCCESS VIEW ==================== */}
          {step === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-3xl p-7 sm:p-10 border border-emerald-200 shadow-lg text-center space-y-5"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 size={36} />
              </div>
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-primary">
                  Jazakumullahu Khairan Katsiran
                </h2>
                <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
                  Terima kasih Bapak/Ibu{' '}
                  <strong className="text-slate-800">{submittedSnapshot?.parent_name}</strong>. Tanggapan angket untuk ananda{' '}
                  <strong className="text-slate-800">{submittedSnapshot?.student_name}</strong> ({submittedSnapshot?.student_class}) telah berhasil kami terima dan simpan.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ivory border border-secondary/30 text-xs font-semibold text-primary">
                <Heart size={14} className="text-secondary fill-secondary" />
                <span>Masukan Anda sangat berarti bagi kemajuan TK &amp; SD Islam Imam Syafi’i</span>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-col items-center gap-2">
                <p className="text-xs text-slate-500">
                  Memiliki lebih dari satu putra/putri yang bersekolah di Imam Syafi’i?
                </p>
                <button
                  type="button"
                  onClick={handleResetForAnotherChild}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-all"
                >
                  <PlusCircle size={16} />
                  <span>Isi Angket untuk Santri Lainnya</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="py-5 text-center text-xs text-slate-500 border-t border-primary/10 bg-white/60">
        &copy; {new Date().getFullYear()} Yayasan Nashirus Sunnah Percut &bull; TK &amp; SD Islam Imam Syafi’i
      </footer>
    </div>
  );
}
