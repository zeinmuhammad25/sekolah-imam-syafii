import React, { useState } from 'react';
import { X, Send, CheckCircle2, AlertCircle, GraduationCap, MessageCircle, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { submitPPDBForm } from '../services/gsheet';

const INITIAL_FORM = {
  jenjang: 'SD',
  student_name: '',
  birth_date: '',
  parent_name: '',
  phone: '',
  address: '',
  previous_school: '',
};

export default function PPDBForm({ isOpen = true, onClose, inline = false }) {
  const [step, setStep] = useState('form'); // form | loading | success
  const [errorMessage, setErrorMessage] = useState('');
  const [formData, setFormData] = useState(INITIAL_FORM);

  const handleSelectJenjang = (jenjang) => {
    setFormData((prev) => ({
      ...prev,
      jenjang,
      previous_school: jenjang === 'TK' ? '' : prev.previous_school,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStep('loading');

    const payload = {
      ...formData,
      previous_school: formData.jenjang === 'TK' ? '' : formData.previous_school.trim(),
    };

    const result = await submitPPDBForm(payload);

    if (result.success) {
      setStep('success');
    } else {
      setErrorMessage(result.error || 'Terjadi kesalahan saat mengirim formulir. Silakan coba lagi.');
      setStep('form');
    }
  };

  const resetForm = () => {
    setFormData(INITIAL_FORM);
    setErrorMessage('');
    setStep('form');
  };

  if (!inline && !isOpen) return null;

  const content = (
    <div className={inline ? 'p-6 sm:p-8 md:p-10' : 'p-7 sm:p-10'}>
      {step === 'form' && (
        <>
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-primary text-[11px] font-black uppercase tracking-wider mb-2">
              <GraduationCap size={14} /> Formulir Pendaftaran Online
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-primary mb-1.5">Pendaftaran PPDB</h2>
            <p className="text-slate-500 text-sm font-medium">
              Silakan pilih jenjang pendidikan dan lengkapi data calon santri dengan benar.
            </p>
          </div>

          {errorMessage && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2.5">
              <AlertCircle size={18} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Pilihan Jenjang TK / SD */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Pilihan Jenjang <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'TK', title: 'TK Islam', sub: 'Imam Syafi’i' },
                  { id: 'SD', title: 'SD Islam', sub: 'Imam Syafi’i' },
                ].map((opt) => {
                  const active = formData.jenjang === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectJenjang(opt.id)}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                        active
                          ? 'border-primary bg-emerald-50/70 shadow-sm'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <p className={`text-sm font-black ${active ? 'text-primary' : 'text-slate-800'}`}>
                        {opt.title}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500">{opt.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Nama Calon Siswa <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-secondary focus:bg-white transition-all outline-none text-sm font-medium"
                  placeholder="Nama lengkap anak"
                  value={formData.student_name}
                  onChange={(e) => setFormData({ ...formData, student_name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Tanggal Lahir <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  type="date"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-secondary focus:bg-white transition-all outline-none text-sm font-medium"
                  value={formData.birth_date}
                  onChange={(e) => setFormData({ ...formData, birth_date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Nama Orang Tua / Wali <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-secondary focus:bg-white transition-all outline-none text-sm font-medium"
                  placeholder="Contoh: Ahmad Reza"
                  value={formData.parent_name}
                  onChange={(e) => setFormData({ ...formData, parent_name: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  No. WhatsApp Aktif <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  type="tel"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-secondary focus:bg-white transition-all outline-none text-sm font-medium"
                  placeholder="0812xxxxxxxx"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
            </div>

            {/* Asal Sekolah hanya tampil untuk jenjang SD */}
            {formData.jenjang === 'SD' && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Asal Sekolah (TK / PAUD sebelumnya)
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-secondary focus:bg-white transition-all outline-none text-sm font-medium"
                  placeholder="Contoh: TK Islam Imam Syafi’i / Belum pernah sekolah"
                  value={formData.previous_school}
                  onChange={(e) => setFormData({ ...formData, previous_school: e.target.value })}
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">
                Alamat Lengkap <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={3}
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-secondary focus:bg-white transition-all outline-none text-sm font-medium resize-none"
                placeholder="Jalan / Dusun, Desa / Kelurahan, Kecamatan"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <button
              type="submit"
              className="w-full bg-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-forest transition-all shadow-xl shadow-primary/20 group"
            >
              <span>Kirim Pendaftaran ({formData.jenjang})</span>
              <Send size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
            </button>
          </form>
        </>
      )}

      {step === 'loading' && (
        <div className="py-20 text-center">
          <div className="w-16 h-16 border-4 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
          <p className="text-lg font-bold text-slate-700">Mengirim data pendaftaran…</p>
        </div>
      )}

      {step === 'success' && (
        <div className="py-8 sm:py-12 text-center space-y-4">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 size={46} />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-primary">Alhamdulillah, Terkirim!</h2>
          <p className="text-slate-600 text-sm max-w-md mx-auto leading-relaxed">
            Data pendaftaran <b>{formData.student_name}</b> untuk jenjang <b>{formData.jenjang} Islam Imam Syafi’i</b> telah diterima. Panitia PPDB akan segera menghubungi Bapak/Ibu melalui WhatsApp.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a
              href={`https://wa.me/6283125755134?text=${encodeURIComponent(
                `Assalamu'alaikum Panitia PPDB, saya baru saja mendaftarkan ananda ${formData.student_name} (${formData.jenjang}) atas nama orang tua ${formData.parent_name}.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md"
            >
              <MessageCircle size={17} />
              <span>Konfirmasi ke Panitia WA</span>
            </a>
            <button
              type="button"
              onClick={resetForm}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
            >
              <RefreshCw size={15} />
              <span>Daftarkan Anak Lainnya</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (inline) {
    return (
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl overflow-hidden">
        {content}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-primary/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="bg-white rounded-[2.5rem] w-full max-w-xl relative z-10 shadow-2xl overflow-y-auto max-h-[92vh]"
      >
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 hover:bg-slate-100 rounded-full transition-colors"
        >
          <X size={24} />
        </button>
        {content}
      </motion.div>
    </div>
  );
}
