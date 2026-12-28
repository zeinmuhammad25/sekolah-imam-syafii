import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  UserPlus,
  Search,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  Pencil,
  Trash2,
  Plus,
  MessageCircle,
  Loader2,
  FileSpreadsheet,
  Phone,
  MapPin,
  Calendar,
  School,
  SlidersHorizontal,
  Save,
  Lock,
  Unlock,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  DEFAULT_PPDB_SETTINGS,
  fetchSchoolData,
  getPpdbSettings,
  mutateRow,
  parsePpdbSettings,
  updatePpdbSettings,
} from '../../services/gsheet';
import { Modal, ModalFooter, ConfirmDialog, ToastNotification } from './ModalKit';

const STATUS_META = {
  baru: { label: 'Baru', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  dihubungi: { label: 'Dihubungi', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  diterima: { label: 'Diterima', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ditolak: { label: 'Ditolak', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const PRESET_ACADEMIC_YEARS = ['2025/2026', '2026/2027', '2027/2028', '2028/2029', '2029/2030', '2030/2031'];

const EMPTY_FORM = {
  jenjang: 'TK',
  academic_year: DEFAULT_PPDB_SETTINGS.academicYear,
  student_name: '',
  birth_date: '',
  parent_name: '',
  phone: '',
  address: '',
  previous_school: '',
  status: 'baru',
  notes: '',
};

const YEAR_FORMAT_REGEX = /^\d{4}\/\d{4}$/;

const formatYearInput = (val) => {
  const cleaned = String(val || '').replace(/[^0-9/]/g, '');
  const digits = cleaned.replace(/\//g, '').slice(0, 8);
  if (digits.length > 4) {
    return `${digits.slice(0, 4)}/${digits.slice(4)}`;
  }
  return cleaned.slice(0, 9);
};

const getRowAcademicYear = (row) =>
  String(row?.academic_year || '').trim() || DEFAULT_PPDB_SETTINGS.academicYear;

const toWaUrl = (phone, studentName, jenjang) => {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  if (!digits) return null;
  const text = `Assalamu'alaikum Bapak/Ibu wali dari ananda ${studentName || ''} (pendaftar PPDB ${jenjang || ''} Sekolah Islam Imam Syafi'i)...`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

const fmtDate = (ts) => {
  if (!ts) return '-';
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function TeacherPPDB() {
  const [rows, setRows] = useState(null);
  const [ppdbSettings, setPpdbSettings] = useState(DEFAULT_PPDB_SETTINGS);
  const [settingsDraft, setSettingsDraft] = useState(DEFAULT_PPDB_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  const [academicYearFilter, setAcademicYearFilter] = useState(DEFAULT_PPDB_SETTINGS.academicYear);
  const userTouchedYearFilterRef = useRef(false);
  const [jenjangFilter, setJenjangFilter] = useState('ALL'); // ALL | TK | SD
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deletingRow, setDeletingRow] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success', title = '') => setToast({ message, type, title });

  const load = async () => {
    const [data, settingsRes] = await Promise.all([fetchSchoolData(), getPpdbSettings()]);
    const list = [...((data && data.PPDB) || [])];
    list.sort((a, b) => (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
    setRows(list);

    const resolvedSettings = settingsRes?.success
      ? settingsRes.settings
      : parsePpdbSettings(data?.Settings);
    setPpdbSettings(resolvedSettings);
    setSettingsDraft(resolvedSettings);
    if (!userTouchedYearFilterRef.current) {
      setAcademicYearFilter(resolvedSettings.academicYear);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const cleanedYear = String(settingsDraft.academicYear || '').trim();
    if (!YEAR_FORMAT_REGEX.test(cleanedYear)) {
      showToast('Format Tahun Ajaran harus YYYY/YYYY (contoh: 2026/2027).', 'warning', 'Validasi Format');
      return;
    }
    setSavingSettings(true);
    const res = await updatePpdbSettings({
      academicYear: cleanedYear,
      openTk: Boolean(settingsDraft.openTk),
      openSd: Boolean(settingsDraft.openSd),
    });
    setSavingSettings(false);
    if (!res?.success) {
      showToast(res?.error || 'Gagal menyimpan pengaturan PPDB.', 'error', 'Gagal');
      return;
    }
    const nextSettings = res.settings || { ...settingsDraft, academicYear: cleanedYear };
    setPpdbSettings(nextSettings);
    setSettingsDraft(nextSettings);
    setAcademicYearFilter(nextSettings.academicYear);
    userTouchedYearFilterRef.current = false;
    showToast(
      `Pengaturan PPDB disimpan (TA ${nextSettings.academicYear} • TK: ${nextSettings.openTk ? 'Dibuka' : 'Tutup'}, SD: ${nextSettings.openSd ? 'Dibuka' : 'Tutup'}).`,
      'success',
      'Pengaturan Aktif'
    );
  };

  const settingsDirty =
    settingsDraft.academicYear.trim() !== ppdbSettings.academicYear ||
    Boolean(settingsDraft.openTk) !== Boolean(ppdbSettings.openTk) ||
    Boolean(settingsDraft.openSd) !== Boolean(ppdbSettings.openSd);
  const isDraftYearValid = YEAR_FORMAT_REGEX.test(String(settingsDraft.academicYear || '').trim());

  const availableYears = useMemo(() => {
    const set = new Set(PRESET_ACADEMIC_YEARS);
    if (ppdbSettings.academicYear) set.add(ppdbSettings.academicYear);
    (rows || []).forEach((r) => set.add(getRowAcademicYear(r)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [rows, ppdbSettings.academicYear]);

  const yearScopedRows = useMemo(() => {
    const list = rows || [];
    if (academicYearFilter === 'ALL') return list;
    return list.filter((r) => getRowAcademicYear(r) === academicYearFilter);
  }, [rows, academicYearFilter]);

  const stats = useMemo(() => {
    const list = yearScopedRows;
    return {
      total: list.length,
      tk: list.filter((r) => String(r.jenjang || 'SD').toUpperCase() === 'TK').length,
      sd: list.filter((r) => String(r.jenjang || 'SD').toUpperCase() !== 'TK').length,
      baru: list.filter((r) => (r.status || 'baru') === 'baru').length,
      diterima: list.filter((r) => r.status === 'diterima').length,
    };
  }, [yearScopedRows]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return yearScopedRows.filter((r) => {
      const j = String(r.jenjang || 'SD').toUpperCase() === 'TK' ? 'TK' : 'SD';
      if (jenjangFilter !== 'ALL' && j !== jenjangFilter) return false;
      const st = r.status || 'baru';
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (q) {
        const hay = `${r.student_name || ''} ${r.parent_name || ''} ${r.phone || ''} ${r.address || ''} ${r.previous_school || ''} ${getRowAcademicYear(r)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [yearScopedRows, jenjangFilter, statusFilter, query]);

  const openAdd = () => {
    setEditingRow(null);
    setForm({
      ...EMPTY_FORM,
      jenjang: !ppdbSettings.openTk && ppdbSettings.openSd ? 'SD' : 'TK',
      academic_year:
        academicYearFilter !== 'ALL' ? academicYearFilter : ppdbSettings.academicYear,
    });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    const jenjang = String(row.jenjang || 'SD').toUpperCase() === 'TK' ? 'TK' : 'SD';
    setEditingRow(row);
    setForm({
      jenjang,
      academic_year: getRowAcademicYear(row),
      student_name: row.student_name || '',
      birth_date: row.birth_date || '',
      parent_name: row.parent_name || '',
      phone: row.phone || '',
      address: row.address || '',
      previous_school: jenjang === 'TK' ? '' : row.previous_school || '',
      status: row.status || 'baru',
      notes: row.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.student_name.trim() || !form.parent_name.trim() || !form.phone.trim()) {
      showToast('Nama siswa, nama orang tua, dan No. WA wajib diisi.', 'warning', 'Data Belum Lengkap');
      return;
    }
    const cleanFormYear = String(form.academic_year || '').trim();
    if (!YEAR_FORMAT_REGEX.test(cleanFormYear)) {
      showToast('Format Tahun Ajaran harus YYYY/YYYY (contoh: 2026/2027).', 'warning', 'Validasi Format');
      return;
    }

    setSaving(true);
    const payload = {
      jenjang: form.jenjang === 'TK' ? 'TK' : 'SD',
      academic_year: cleanFormYear,
      student_name: form.student_name.trim(),
      birth_date: form.birth_date.trim(),
      parent_name: form.parent_name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      previous_school: form.jenjang === 'TK' ? '' : form.previous_school.trim(),
      status: form.status || 'baru',
      notes: form.notes.trim(),
      created_at: editingRow?.created_at || Date.now(),
    };

    const res = editingRow
      ? await mutateRow({
          action: 'update',
          sheetName: 'PPDB',
          id: editingRow.id,
          expectedUpdatedAt: editingRow.updatedAt ?? null,
          row: payload,
        })
      : await mutateRow({ action: 'add', sheetName: 'PPDB', row: payload });

    setSaving(false);

    if (!res.success) {
      showToast(res.error || 'Gagal menyimpan data PPDB.', 'error', 'Gagal Simpan');
      if (res.conflict) await load();
      return;
    }

    setModalOpen(false);
    await load();
    showToast(
      editingRow ? 'Data pendaftar PPDB berhasil diperbarui.' : 'Pendaftar PPDB baru berhasil ditambahkan.',
      'success'
    );
  };

  const handleQuickStatus = async (row, nextStatus) => {
    const payload = {
      jenjang: String(row.jenjang || 'SD').toUpperCase() === 'TK' ? 'TK' : 'SD',
      academic_year: getRowAcademicYear(row),
      student_name: row.student_name || '',
      birth_date: row.birth_date || '',
      parent_name: row.parent_name || '',
      phone: row.phone || '',
      address: row.address || '',
      previous_school: String(row.jenjang || '').toUpperCase() === 'TK' ? '' : row.previous_school || '',
      notes: row.notes || '',
      status: nextStatus,
      created_at: row.created_at || Date.now(),
    };
    const res = await mutateRow({
      action: 'update',
      sheetName: 'PPDB',
      id: row.id,
      expectedUpdatedAt: row.updatedAt ?? null,
      row: payload,
    });
    if (!res.success) {
      showToast(res.error || 'Gagal memperbarui status.', 'error');
      await load();
      return;
    }
    await load();
    showToast(`Status ${row.student_name} diubah ke ${STATUS_META[nextStatus]?.label || nextStatus}.`, 'success');
  };

  const confirmDelete = async () => {
    if (!deletingRow) return;
    setDeleting(true);
    const res = await mutateRow({
      action: 'delete',
      sheetName: 'PPDB',
      id: deletingRow.id,
      expectedUpdatedAt: deletingRow.updatedAt ?? null,
    });
    setDeleting(false);
    setDeletingRow(null);
    if (!res.success) {
      showToast(res.error || 'Gagal menghapus data.', 'error');
      return;
    }
    await load();
    showToast('Data pendaftar berhasil dihapus.', 'success');
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/ppdb`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      showToast(`Link ${url} disalin ke clipboard.`, 'success', 'Link Disalin');
    });
  };

  const handleCopyWaBroadcast = () => {
    const url = `${window.location.origin}/ppdb`;
    const jenjangText =
      ppdbSettings.openTk && ppdbSettings.openSd
        ? '*TK Qur’an & SD Islam Imam Syafi’i Percut*'
        : ppdbSettings.openTk
        ? '*TK Qur’an Islam Imam Syafi’i Percut*'
        : ppdbSettings.openSd
        ? '*SD Islam Imam Syafi’i Percut*'
        : '*TK Qur’an & SD Islam Imam Syafi’i Percut*';

    const msg = [
      `Bismillah. *Penerimaan Peserta Didik Baru (PPDB) TA ${ppdbSettings.academicYear}*`,
      jenjangText,
      '',
      'Membina generasi Qur’ani berakhlak mulia di atas manhaj Salaf:',
      '• Kurikulum Merdeka + Tahfidz Al-Qur’an & Bahasa Arab',
      '• Pembiasaan Adab & Akhlak Islami',
      '• Alamat: Jl. Lembaga Dusun II, Desa Tanjung Rejo, Percut Sei Tuan',
      '',
      `Daftar online langsung melalui link berikut:\n${url}`,
    ].join('\n');
    navigator.clipboard.writeText(msg).then(() => {
      showToast('Pesan undangan PPDB + link siap ditempel ke WhatsApp.', 'success', 'Pesan WA Disalin');
    });
  };

  const handleExportExcel = () => {
    if (!filteredRows.length) return;
    const sheetData = filteredRows.map((r, i) => ({
      No: i + 1,
      'Tahun Ajaran': getRowAcademicYear(r),
      Jenjang: String(r.jenjang || 'SD').toUpperCase(),
      'Nama Calon Siswa': r.student_name || '',
      'Tanggal Lahir': r.birth_date || '',
      'Nama Orang Tua / Wali': r.parent_name || '',
      'No. WhatsApp': r.phone || '',
      'Asal Sekolah': String(r.jenjang || '').toUpperCase() === 'TK' ? '-' : r.previous_school || '-',
      Alamat: r.address || '',
      Status: STATUS_META[r.status || 'baru']?.label || r.status || 'Baru',
      Catatan: r.notes || '',
      'Tanggal Daftar': fmtDate(r.created_at),
    }));
    const ws = XLSX.utils.json_to_sheet(sheetData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Pendaftar PPDB');
    const safeYear = String(academicYearFilter).replace(/[^a-zA-Z0-9_-]/g, '-');
    XLSX.writeFile(wb, `Pendaftar_PPDB_${safeYear}_${jenjangFilter}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Pendaftaran PPDB
          </h2>
          <p className="text-slate-400 font-bold text-xs sm:text-sm mt-0.5">
            Kelola data calon santri &amp; pengaturan Tahun Ajaran serta status Buka/Tutup TK &amp; SD
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-sm"
          >
            {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            <span>Salin Link /ppdb</span>
          </button>
          <button
            type="button"
            onClick={handleCopyWaBroadcast}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-bold text-xs shadow-sm"
            title="Salin teks promosi + link untuk grup WhatsApp"
          >
            <MessageCircle size={14} />
            <span>Salin Teks WA</span>
          </button>
          <a
            href="/ppdb"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-sm"
          >
            <ExternalLink size={14} />
            <span>Buka Form</span>
          </a>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={!filteredRows.length}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-bold text-xs disabled:opacity-40"
          >
            <FileSpreadsheet size={14} />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-sm"
            title="Segarkan data"
          >
            <RefreshCw size={14} className={rows === null ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-forest text-white font-black text-xs uppercase tracking-wider shadow-md"
          >
            <Plus size={15} />
            <span>Tambah Pendaftar</span>
          </button>
        </div>
      </div>

      {/* Panel Pengaturan PPDB (Tahun Ajaran & Buka/Tutup TK & SD) */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <SlidersHorizontal size={15} />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900">
                Pengaturan Link Pendaftaran Publik (/ppdb)
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Atur Tahun Ajaran aktif serta buka/tutup formulir jenjang TK dan SD secara langsung.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings || !settingsDirty || !isDraftYearValid}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-forest text-white font-black text-xs disabled:opacity-45 transition-all"
          >
            {savingSettings ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            <span>{savingSettings ? 'Menyimpan…' : 'Simpan Pengaturan'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {/* Tahun Ajaran Aktif */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500">
              Tahun Ajaran Pendaftaran Aktif (YYYY/YYYY)
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={9}
              pattern="\d{4}/\d{4}"
              value={settingsDraft.academicYear}
              onChange={(e) =>
                setSettingsDraft((prev) => ({ ...prev, academicYear: formatYearInput(e.target.value) }))
              }
              placeholder="2026/2027"
              className={`w-full px-3 py-2 rounded-xl bg-white border text-xs font-black outline-none ${
                isDraftYearValid
                  ? 'border-slate-200 text-slate-800 focus:border-primary'
                  : 'border-rose-400 text-rose-700 focus:border-rose-500'
              }`}
            />
            {!isDraftYearValid && (
              <p className="text-[10px] font-bold text-rose-600">
                Gunakan format YYYY/YYYY (cth: 2026/2027)
              </p>
            )}
          </div>

          {/* Toggle PPDB TK */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Pendaftaran TK Islam
              </p>
              <p className={`text-xs font-black mt-0.5 ${settingsDraft.openTk ? 'text-emerald-700' : 'text-rose-700'}`}>
                {settingsDraft.openTk ? 'Sedang Dibuka' : 'Ditutup'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSettingsDraft((prev) => ({ ...prev, openTk: !prev.openTk }))}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black border transition-all ${
                settingsDraft.openTk
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              {settingsDraft.openTk ? <Unlock size={13} /> : <Lock size={13} />}
              <span>{settingsDraft.openTk ? 'Buka' : 'Tutup'}</span>
            </button>
          </div>

          {/* Toggle PPDB SD */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Pendaftaran SD Islam
              </p>
              <p className={`text-xs font-black mt-0.5 ${settingsDraft.openSd ? 'text-emerald-700' : 'text-rose-700'}`}>
                {settingsDraft.openSd ? 'Sedang Dibuka' : 'Ditutup'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSettingsDraft((prev) => ({ ...prev, openSd: !prev.openSd }))}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black border transition-all ${
                settingsDraft.openSd
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              {settingsDraft.openSd ? <Unlock size={13} /> : <Lock size={13} />}
              <span>{settingsDraft.openSd ? 'Buka' : 'Tutup'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Ringkasan Statistik (mengikuti filter Tahun Ajaran terpilih) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: `Total (${academicYearFilter === 'ALL' ? 'Semua TA' : `TA ${academicYearFilter}`})`, val: stats.total, cls: 'bg-white border-slate-200 text-slate-900' },
          { label: 'Jenjang TK', val: stats.tk, cls: 'bg-amber-50/70 border-amber-200 text-amber-900' },
          { label: 'Jenjang SD', val: stats.sd, cls: 'bg-emerald-50/70 border-emerald-200 text-emerald-900' },
          { label: 'Status Baru', val: stats.baru, cls: 'bg-sky-50/70 border-sky-200 text-sky-900' },
          { label: 'Diterima', val: stats.diterima, cls: 'bg-teal-50/70 border-teal-200 text-teal-900' },
        ].map((st) => (
          <div key={st.label} className={`rounded-2xl p-3.5 border ${st.cls}`}>
            <p className="text-[10px] font-black uppercase tracking-wider opacity-70">{st.label}</p>
            <p className="text-2xl font-black mt-0.5">{st.val}</p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-3.5 border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama anak, orang tua, no. WA, alamat, atau tahun ajaran…"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold outline-none focus:border-primary"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={academicYearFilter}
            onChange={(e) => {
              userTouchedYearFilterRef.current = true;
              setAcademicYearFilter(e.target.value);
            }}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none"
            title="Filter Tahun Ajaran Pendaftaran"
          >
            <option value="ALL">Semua Tahun Ajaran</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                TA {yr}{yr === ppdbSettings.academicYear ? ' (Aktif)' : ''}
              </option>
            ))}
          </select>
          <select
            value={jenjangFilter}
            onChange={(e) => setJenjangFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="ALL">Semua Jenjang</option>
            <option value="TK">TK</option>
            <option value="SD">SD</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="ALL">Semua Status</option>
            <option value="baru">Baru</option>
            <option value="dihubungi">Dihubungi</option>
            <option value="diterima">Diterima</option>
            <option value="ditolak">Ditolak</option>
          </select>
        </div>
      </div>

      {/* Daftar Pendaftar */}
      {rows === null ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center text-slate-400 font-bold text-sm flex items-center justify-center gap-2">
          <Loader2 size={18} className="animate-spin" /> Memuat data pendaftar PPDB…
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-dashed border-slate-300 text-center space-y-2">
          <UserPlus size={36} className="mx-auto text-slate-300" />
          <p className="font-bold text-slate-600 text-sm">Belum ada pendaftar yang sesuai filter.</p>
          <p className="text-xs text-slate-400">Bagikan link <code className="bg-slate-100 px-1.5 py-0.5 rounded">/ppdb</code> kepada calon wali santri atau klik Tambah Pendaftar.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredRows.map((row) => {
            const jenjang = String(row.jenjang || 'SD').toUpperCase() === 'TK' ? 'TK' : 'SD';
            const rowYear = getRowAcademicYear(row);
            const st = row.status || 'baru';
            const stMeta = STATUS_META[st] || STATUS_META.baru;
            const waUrl = toWaUrl(row.phone, row.student_name, jenjang);

            return (
              <div
                key={row.id}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        jenjang === 'TK'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {jenjang}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                      TA {rowYear}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${stMeta.badge}`}>
                      {stMeta.label}
                    </span>
                    <span className="text-[11px] text-slate-400 font-semibold">
                      Daftar: {fmtDate(row.created_at)}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    {row.student_name}
                    <span className="text-xs font-bold text-slate-500 ml-2">
                      (Wali: {row.parent_name})
                    </span>
                  </h3>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Phone size={12} className="text-slate-400" /> {row.phone}
                    </span>
                    {row.birth_date && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} className="text-slate-400" /> Lahir: {row.birth_date}
                      </span>
                    )}
                    {jenjang === 'SD' && row.previous_school && (
                      <span className="inline-flex items-center gap-1">
                        <School size={12} className="text-slate-400" /> Asal: {row.previous_school}
                      </span>
                    )}
                  </div>

                  {row.address && (
                    <p className="text-xs text-slate-500 inline-flex items-start gap-1">
                      <MapPin size={12} className="text-slate-400 shrink-0 mt-0.5" />
                      <span>{row.address}</span>
                    </p>
                  )}
                  {row.notes && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg inline-block">
                      Catatan: {row.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={st}
                    onChange={(e) => handleQuickStatus(row, e.target.value)}
                    className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none"
                    title="Ubah status pendaftaran"
                  >
                    <option value="baru">Baru</option>
                    <option value="dihubungi">Dihubungi</option>
                    <option value="diterima">Diterima</option>
                    <option value="ditolak">Ditolak</option>
                  </select>

                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      title="Hubungi via WhatsApp"
                    >
                      <MessageCircle size={14} />
                      <span>WA</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                    title="Edit data"
                  >
                    <Pencil size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingRow(row)}
                    className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600"
                    title="Hapus"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Pendaftar */}
      <AnimatePresence>
        {modalOpen && (
          <Modal
            onClose={() => !saving && setModalOpen(false)}
            title={editingRow ? `Edit Pendaftar — ${editingRow.student_name}` : 'Tambah Pendaftar PPDB'}
            maxWidthClass="max-w-2xl"
          >
            <form onSubmit={handleSave}>
              <div className="p-4 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1.5">Jenjang</label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {['TK', 'SD'].map((j) => (
                        <button
                          key={j}
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              jenjang: j,
                              previous_school: j === 'TK' ? '' : f.previous_school,
                            }))
                          }
                          className={`py-2.5 rounded-xl border-2 text-xs font-black transition-all ${
                            form.jenjang === j
                              ? 'border-primary bg-emerald-50 text-primary'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {j === 'TK' ? 'TK Islam Imam Syafi’i' : 'SD Islam Imam Syafi’i'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1.5">Tahun Ajaran (YYYY/YYYY) *</label>
                    <input
                      required
                      type="text"
                      inputMode="numeric"
                      maxLength={9}
                      pattern="\d{4}/\d{4}"
                      value={form.academic_year}
                      onChange={(e) => setForm({ ...form, academic_year: formatYearInput(e.target.value) })}
                      placeholder="2026/2027"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Nama Calon Siswa *</label>
                    <input
                      required
                      type="text"
                      value={form.student_name}
                      onChange={(e) => setForm({ ...form, student_name: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Tanggal Lahir</label>
                    <input
                      type="date"
                      value={form.birth_date}
                      onChange={(e) => setForm({ ...form, birth_date: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Nama Orang Tua / Wali *</label>
                    <input
                      required
                      type="text"
                      value={form.parent_name}
                      onChange={(e) => setForm({ ...form, parent_name: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">No. WhatsApp *</label>
                    <input
                      required
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {form.jenjang === 'SD' && (
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Asal Sekolah (TK/PAUD)</label>
                    <input
                      type="text"
                      value={form.previous_school}
                      onChange={(e) => setForm({ ...form, previous_school: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-primary"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Alamat</label>
                  <textarea
                    rows={2}
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-primary"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Status</label>
                    <select
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:border-primary bg-white"
                    >
                      <option value="baru">Baru</option>
                      <option value="dihubungi">Dihubungi</option>
                      <option value="diterima">Diterima</option>
                      <option value="ditolak">Ditolak</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">Catatan Panitia</label>
                    <input
                      type="text"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="Opsional..."
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              <ModalFooter>
                <div className="flex gap-2 justify-end w-full">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-xs hover:bg-slate-200"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 rounded-xl bg-primary text-white font-black text-xs uppercase tracking-wider hover:bg-forest flex items-center gap-2 disabled:opacity-50"
                  >
                    {saving ? <><Loader2 size={14} className="animate-spin" /> Menyimpan…</> : 'Simpan'}
                  </button>
                </div>
              </ModalFooter>
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* Konfirmasi Hapus */}
      <AnimatePresence>
        {deletingRow && (
          <ConfirmDialog
            open={Boolean(deletingRow)}
            title="Hapus Pendaftar PPDB?"
            message={`Apakah Anda yakin ingin menghapus data pendaftaran ananda ${deletingRow.student_name}?`}
            confirmLabel="Ya, Hapus"
            loading={deleting}
            onConfirm={confirmDelete}
            onCancel={() => !deleting && setDeletingRow(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && <ToastNotification toast={toast} onClose={() => setToast(null)} />}
      </AnimatePresence>
    </div>
  );
}
