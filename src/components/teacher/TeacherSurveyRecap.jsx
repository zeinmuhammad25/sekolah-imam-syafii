import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardList,
  Copy,
  Check,
  RefreshCw,
  Download,
  FileSpreadsheet,
  Search,
  CheckCircle2,
  AlertTriangle,
  Users,
  MessageSquare,
  Heart,
  Trash2,
  ExternalLink,
  Filter,
  Printer,
} from 'lucide-react';
import { getParentSurveys, deleteParentSurvey } from '../../services/gsheet';
import { ConfirmDialog, ToastNotification } from './ModalKit';

const CLASS_LIST = ['TK', 'SD 1', 'SD 2', 'SD 3'];

function formatDateTime(epochMs) {
  if (!epochMs) return '-';
  try {
    return new Date(Number(epochMs)).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export default function TeacherSurveyRecap() {
  const [surveys, setSurveys] = useState([]);
  const [canDelete, setCanDelete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & UI
  const [filterClass, setFilterClass] = useState('ALL');
  const [filterAttitude, setFilterAttitude] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeView, setActiveView] = useState('all'); // 'all' | 'objections' | 'feedback'
  const [copiedLink, setCopiedLink] = useState(false);

  // Delete & Toast
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success', title: '' });

  const showToast = (message, type = 'success', title = '') => {
    setToast({ show: true, message, type, title });
  };

  const loadData = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);

    const res = await getParentSurveys();
    if (res?.success) {
      setSurveys(Array.isArray(res.surveys) ? res.surveys : []);
      setCanDelete(Boolean(res.canDelete));
    } else {
      showToast(res?.error || 'Gagal memuat data angket.', 'error', 'Gagal Memuat');
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    loadData(false);
  }, []);

  // Statistik Keseluruhan (Independent of filters)
  const stats = useMemo(() => {
    const total = surveys.length;
    const bersedia = surveys.filter((s) => s.attitude === 'bersedia').length;
    const keberatan = surveys.filter((s) => s.attitude === 'keberatan').length;
    const bersediaPct = total > 0 ? Math.round((bersedia / total) * 100) : 0;
    const keberatanPct = total > 0 ? Math.round((keberatan / total) * 100) : 0;

    const byClass = {};
    CLASS_LIST.forEach((cls) => {
      const items = surveys.filter((s) => s.student_class === cls);
      byClass[cls] = {
        total: items.length,
        bersedia: items.filter((s) => s.attitude === 'bersedia').length,
        keberatan: items.filter((s) => s.attitude === 'keberatan').length,
      };
    });

    return { total, bersedia, keberatan, bersediaPct, keberatanPct, byClass };
  }, [surveys]);

  // Data Terfilter
  const filteredSurveys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return surveys.filter((s) => {
      if (filterClass !== 'ALL' && s.student_class !== filterClass) return false;
      if (activeView === 'objections') {
        if (s.attitude !== 'keberatan') return false;
      } else if (filterAttitude !== 'ALL' && s.attitude !== filterAttitude) {
        return false;
      }
      if (q) {
        const hay = [
          s.student_name,
          s.parent_name,
          s.student_class,
          s.keep_aspects,
          s.suggestions,
          s.objection_reason,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [surveys, filterClass, filterAttitude, searchQuery, activeView]);

  const publicSurveyUrl = typeof window !== 'undefined' ? `${window.location.origin}/angket` : '/angket';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicSurveyUrl);
      setCopiedLink(true);
      showToast('Link angket orang tua berhasil disalin ke clipboard.', 'success', 'Link Disalin');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showToast(`Silakan salin manual: ${publicSurveyUrl}`, 'info', 'Info Link');
    }
  };

  const handleExportPdf = async () => {
    try {
      const { exportParentSurveyPdf } = await import('../../services/surveyPdf');
      exportParentSurveyPdf({
        surveys: filteredSurveys,
        filterClass,
        filterAttitude: activeView === 'objections' ? 'keberatan' : filterAttitude,
        stats,
      });
      showToast('Laporan PDF angket orang tua berhasil diunduh.', 'success', 'PDF Siap');
    } catch (err) {
      showToast('Gagal mengekspor PDF: ' + (err?.message || 'Error'), 'error', 'Gagal Ekspor');
    }
  };

  const handleDownloadBlankFormPdf = async () => {
    try {
      const { exportBlankSurveyFormPdf } = await import('../../services/surveyPdf');
      await exportBlankSurveyFormPdf();
      showToast('Formulir cetak angket (1 halaman PDF) berhasil diunduh.', 'success', 'Form Cetak Siap');
    } catch (err) {
      showToast('Gagal membuat formulir PDF: ' + (err?.message || 'Error'), 'error', 'Gagal Ekspor');
    }
  };

  const handleExportExcel = async () => {
    try {
      const XLSX = await import('xlsx');
      const rows = filteredSurveys.map((s, i) => ({
        No: i + 1,
        'Nama Santri': s.student_name || '',
        Kelas: s.student_class || '',
        'Nama Orang Tua / Wali': s.parent_name || '',
        'Sikap Infak Pendidikan (Rp50.000/bln)': s.attitude === 'bersedia' ? 'Bersedia' : 'Keberatan',
        'Alasan Keberatan': s.attitude === 'keberatan' ? (s.objection_reason || '') : '',
        'Hal yang Perlu Dipertahankan': s.keep_aspects || '',
        'Saran & Masukan': s.suggestions || '',
        'Waktu Pengisian (WIB)': formatDateTime(s.created_at),
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Rekap Angket');
      const dateTag = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `Rekap_Angket_Orang_Tua_${dateTag}.xlsx`);
      showToast('File Excel (.xlsx) berhasil diunduh.', 'success', 'Excel Siap');
    } catch (err) {
      showToast('Gagal mengekspor Excel: ' + (err?.message || 'Error'), 'error', 'Gagal Ekspor');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteParentSurvey(deleteTarget.id);
    setDeleting(false);

    if (res?.success) {
      setSurveys((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Data responden berhasil dihapus.', 'success', 'Terhapus');
    } else {
      showToast(res?.error || 'Gagal menghapus data responden.', 'error', 'Gagal');
    }
  };

  // Parameter Donut SVG (radius 42 -> circumference ~ 263.89)
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const bersediaStroke = stats.total > 0 ? (stats.bersedia / stats.total) * circumference : 0;

  return (
    <div className="space-y-6 pb-10">
      <ToastNotification toast={toast} setToast={setToast} />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Hapus Data Angket?"
        message={`Hapus tanggapan atas nama santri "${deleteTarget?.student_name}" (${deleteTarget?.student_class})? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Header & Link Khusus Orang Tua */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ClipboardList size={24} />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              Rekap Angket Orang Tua &amp; Penjajakan Infak Pendidikan
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Pantau persentase kesiapan wali murid, alasan keberatan, serta saran masukan untuk kemajuan sekolah.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-light text-white text-xs sm:text-sm font-bold shadow-sm transition-all"
          >
            {copiedLink ? <Check size={16} /> : <Copy size={16} />}
            <span>{copiedLink ? 'Link Tersalin!' : 'Salin Link Angket Ortu'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadBlankFormPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary hover:brightness-95 text-white text-xs sm:text-sm font-bold shadow-sm transition-all"
            title="Unduh formulir angket kosong 1 halaman PDF siap cetak/fotokopi"
          >
            <Printer size={16} />
            <span>Cetak Form Kosong (PDF)</span>
          </button>

          <a
            href="/angket"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition-all"
            title="Pratinjau halaman angket orang tua"
          >
            <ExternalLink size={15} />
            <span className="hidden sm:inline">Pratinjau</span>
          </a>

          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold transition-all disabled:opacity-60"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Ringkasan Eksekutif & Grafik */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* KPI + Donut Chart */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center gap-6">
          {/* Donut SVG */}
          <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke={stats.total > 0 ? '#F59E0B' : '#E2E8F0'}
                strokeWidth="12"
              />
              {stats.total > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="#059669"
                  strokeWidth="12"
                  strokeDasharray={`${bersediaStroke} ${circumference}`}
                  strokeLinecap="round"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-black text-slate-800 leading-none">{stats.total}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mt-1">Respon</span>
            </div>
          </div>

          {/* 3 Mini Cards */}
          <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/80">
              <div className="flex items-center justify-between text-emerald-800 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider">Bersedia</span>
                <CheckCircle2 size={17} />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-emerald-900">{stats.bersedia}</span>
                <span className="text-xs font-bold text-emerald-700">({stats.bersediaPct}%)</span>
              </div>
              <p className="text-[11px] text-emerald-700/80 mt-1">Mendukung Infak Pendidikan Rp50rb/bln</p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80">
              <div className="flex items-center justify-between text-amber-800 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider">Keberatan</span>
                <AlertTriangle size={17} />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-amber-900">{stats.keberatan}</span>
                <span className="text-xs font-bold text-amber-700">({stats.keberatanPct}%)</span>
              </div>
              <p className="text-[11px] text-amber-800/80 mt-1">Mengajukan keberatan beserta alasan</p>
            </div>

            <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5 font-semibold">
                <Users size={15} className="text-primary" />
                Total Masukan Terkumpul
              </span>
              <span className="font-bold text-slate-800">{stats.total} Wali Santri</span>
            </div>
          </div>
        </div>

        {/* Sebaran per Kelas */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-slate-800 text-base">Sebaran Responden per Kelas</h2>
            <span className="text-[11px] font-semibold text-slate-400">TK – SD 3</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {CLASS_LIST.map((cls) => {
              const item = stats.byClass[cls] || { total: 0, bersedia: 0, keberatan: 0 };
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setFilterClass((prev) => (prev === cls ? 'ALL' : cls))}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    filterClass === cls
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/15'
                      : 'border-slate-200/80 bg-slate-50/70 hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-primary">{cls}</span>
                    <span className="text-sm font-black text-slate-800">{item.total}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold">
                    <span className="text-emerald-700">{item.bersedia} Setuju</span>
                    <span className="text-slate-300">&bull;</span>
                    <span className="text-amber-700">{item.keberatan} Keberatan</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Toolbar Filter, Tabs & Ekspor */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* View Tabs */}
          <div className="inline-flex flex-wrap p-1 rounded-2xl bg-slate-100 gap-1">
            {[
              { id: 'all', label: `Semua Respon (${surveys.length})` },
              { id: 'objections', label: `Fokus Keberatan (${stats.keberatan})` },
              { id: 'feedback', label: 'Apresiasi & Saran' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeView === tab.id
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Export Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all"
            >
              <Download size={15} />
              <span>Unduh Laporan PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all"
            >
              <FileSpreadsheet size={15} />
              <span>Ekspor Excel</span>
            </button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
          <div className="sm:col-span-6 relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama santri, nama orang tua, alasan, atau saran..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:bg-white outline-none text-xs sm:text-sm"
            />
          </div>

          <div className="sm:col-span-3">
            <div className="relative">
              <Filter size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={filterClass}
                onChange={(e) => setFilterClass(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:bg-white outline-none text-xs sm:text-sm font-medium"
              >
                <option value="ALL">Semua Kelas</option>
                {CLASS_LIST.map((cls) => (
                  <option key={cls} value={cls}>
                    Kelas {cls}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sm:col-span-3">
            <select
              value={activeView === 'objections' ? 'keberatan' : filterAttitude}
              disabled={activeView === 'objections'}
              onChange={(e) => setFilterAttitude(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:border-primary focus:bg-white outline-none text-xs sm:text-sm font-medium disabled:opacity-60"
            >
              <option value="ALL">Semua Sikap</option>
              <option value="bersedia">Bersedia</option>
              <option value="keberatan">Keberatan</option>
            </select>
          </div>
        </div>
      </div>

      {/* Daftar Responden */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
          <div className="w-9 h-9 rounded-full border-2 border-primary/20 border-t-primary animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500 font-medium">Memuat data angket orang tua...</p>
        </div>
      ) : filteredSurveys.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center space-y-2">
          <ClipboardList size={34} className="mx-auto text-slate-300" />
          <p className="font-bold text-slate-700">Belum ada data tanggapan</p>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            {surveys.length === 0
              ? 'Bagikan link angket (/angket) ke grup WhatsApp wali murid untuk mulai mengumpulkan tanggapan.'
              : 'Tidak ada data yang cocok dengan filter atau kata kunci pencarian saat ini.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSurveys.map((item, idx) => {
            const isKeberatan = item.attitude === 'keberatan';
            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow space-y-4"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary text-xs font-black">
                        {item.student_class}
                      </span>
                      <h3 className="font-bold text-slate-900 text-base">{item.student_name}</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Orang Tua/Wali: <strong className="text-slate-700">{item.parent_name}</strong> &bull;{' '}
                      <span>{formatDateTime(item.created_at)} WIB</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                        isKeberatan
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {isKeberatan ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                      <span>{isKeberatan ? 'Keberatan' : 'Bersedia'}</span>
                    </span>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Hapus data ini"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Alasan Keberatan (Jika Keberatan) */}
                {isKeberatan && activeView !== 'feedback' && (
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-800 mb-1">
                      Alasan Keberatan Infak Pendidikan:
                    </p>
                    <p className="text-sm text-amber-950 whitespace-pre-line leading-relaxed">
                      {item.objection_reason || '-'}
                    </p>
                  </div>
                )}

                {/* Apresiasi & Saran */}
                {activeView !== 'objections' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-100">
                      <p className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 mb-1.5">
                        <Heart size={14} className="text-emerald-600" />
                        <span>Hal Baik yang Perlu Dipertahankan</span>
                      </p>
                      <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                        {item.keep_aspects}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                      <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                        <MessageSquare size={14} className="text-primary" />
                        <span>Saran &amp; Masukan (Pengelola &amp; Guru)</span>
                      </p>
                      <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                        {item.suggestions}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
