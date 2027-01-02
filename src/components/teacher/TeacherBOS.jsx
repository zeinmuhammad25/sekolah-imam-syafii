import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Wallet,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Printer,
  ExternalLink,
  Upload,
  Save,
  ChevronRight,
  Users,
  Sparkles,
  ShieldCheck,
  Loader2,
  Building2,
  ClipboardCheck,
  Trash2,
  FileDown,
  Plus,
  BookOpen,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  BOS_SCHOOL_META,
  BOS_MONTHLY_PLANS,
  BOS_ROUTINE_MONTHLY_ITEMS,
  BOS_MONTH_NAMES,
} from '../../data/bos2027Plan';
import {
  LPJ_SUMMARY_KEY,
  BOS_PERIOD_DEFINITIONS,
  formatRupiah as formatRp,
  computeBosLpjSummary,
  buildAutoLpjNarrative,
  generateBosLpjPdf,
  computeBosPeriodSummary,
  buildAutoPeriodNarrative,
  generateBosPeriodLpjPdf,
} from '../../services/bosLpjPdf';
import { uploadImage } from '../../services/gsheet';
import { ToastNotification } from './ModalKit';

const STATUS_META = {
  belum: {
    label: 'Belum Lengkap',
    badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: AlertCircle,
  },
  proses: {
    label: 'Dalam Proses',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  lengkap: {
    label: 'Berkas Lengkap',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
};

const EVIDENCE_LABEL_PRESETS = [
  'Nota / Kwitansi',
  'Foto Kegiatan',
  'Daftar Hadir',
  'Bukti Transfer / Tagihan',
  'Foto 0% (Sebelum)',
  'Foto 50% (Proses)',
  'Foto 100% (Sesudah)',
  'Arsip Kisi-Kisi / Soal',
  'BAST / Inventaris',
];

function normalizeExternalUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s) || s.startsWith('/')) return s;
  return `https://${s}`;
}

function extractEvidenceFiles(rec) {
  if (!rec) return [];
  if (Array.isArray(rec.evidenceFiles) && rec.evidenceFiles.length > 0) {
    return [...rec.evidenceFiles];
  }
  if (rec.evidenceUrl) {
    return [{ id: 'ev-1', label: 'Bukti Lampiran', url: rec.evidenceUrl }];
  }
  return [];
}

export default function TeacherBOS() {
  const nowMonth = new Date().getMonth() + 1;
  const [selectedMonth, setSelectedMonth] = useState(nowMonth >= 1 && nowMonth <= 12 ? nowMonth : 1);
  const [selectedPeriod, setSelectedPeriod] = useState(nowMonth <= 6 ? 'tahap1' : 'tahap2');
  const [activeTab, setActiveTab] = useState('bulanan'); // 'bulanan' | 'fase_tahunan' | 'wajib_guru' | 'agenda_khusus'
  const [filterMode, setFilterMode] = useState('semua'); // 'semua' | 'rutin' | 'khusus'

  // Status realisasi tersimpan dari D1 (key: `${monthNumber}-${itemKey}`)
  const [recordsMap, setRecordsMap] = useState({});
  const recordsRef = useRef({});
  const saveSeqRef = useRef({});
  const pendingCardGettersRef = useRef({});
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [savingKey, setSavingKey] = useState('');
  const [uploadingKey, setUploadingKey] = useState('');
  const [generatingLpj, setGeneratingLpj] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ show: true, message, type });
  }, []);

  // Muat seluruh progres realisasi TA 2027 dari API privat D1
  const loadRealizations = useCallback(async () => {
    setLoadingRecords(true);
    try {
      const res = await fetch(`/api/bos-checklist?year=${BOS_SCHOOL_META.fiscalYear}`, {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) {
        setLoadingRecords(false);
        return;
      }
      const text = await res.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      if (data?.success && Array.isArray(data.items)) {
        const map = {};
        data.items.forEach((it) => {
          map[`${it.monthNumber}-${it.itemKey}`] = it;
        });
        recordsRef.current = map;
        setRecordsMap(map);
      }
    } catch {
      // Tetap tampilkan rencana resmi jika offline
    } finally {
      setLoadingRecords(false);
    }
  }, []);

  useEffect(() => {
    loadRealizations();
  }, [loadRealizations]);

  const currentPlan = useMemo(
    () => BOS_MONTHLY_PLANS.find((p) => p.monthNumber === selectedMonth) || BOS_MONTHLY_PLANS[0],
    [selectedMonth]
  );

  // Hitung ringkasan kelengkapan per bulan & total setahun (termasuk pos yang digeser)
  const monthProgress = useMemo(() => {
    const out = {};
    BOS_MONTHLY_PLANS.forEach((plan) => {
      const sum = computeBosLpjSummary(plan, recordsMap);
      out[plan.monthNumber] = {
        total: sum.activeItemsCount,
        lengkap: sum.completedItems,
        shiftedOut: sum.shiftedOutCount,
        shiftedIn: sum.shiftedInCount,
        effectiveBudget: sum.totalBudget,
        pct: sum.activeItemsCount > 0 ? Math.round((sum.completedItems / sum.activeItemsCount) * 100) : 0,
      };
    });
    return out;
  }, [recordsMap]);

  const yearlyStats = useMemo(() => {
    let totalItems = 0;
    let totalLengkap = 0;
    BOS_MONTHLY_PLANS.forEach((plan) => {
      totalItems += monthProgress[plan.monthNumber]?.total || 0;
      totalLengkap += monthProgress[plan.monthNumber]?.lengkap || 0;
    });
    return {
      totalItems,
      totalLengkap,
      pct: totalItems > 0 ? Math.round((totalLengkap / totalItems) * 100) : 0,
    };
  }, [monthProgress]);

  const specialMonthsOverview = useMemo(
    () => BOS_MONTHLY_PLANS.filter((p) => p.periodicCount > 0),
    []
  );

  const currentLpjSummary = useMemo(
    () => computeBosLpjSummary(currentPlan, recordsMap),
    [currentPlan, recordsMap]
  );

  const visibleEntries = useMemo(() => {
    if (filterMode === 'rutin') {
      return currentLpjSummary.rows.filter((r) => r.item.isRoutine);
    }
    if (filterMode === 'khusus') {
      return currentLpjSummary.rows.filter((r) => !r.item.isRoutine || r.isShiftedIn || r.isShiftedOut);
    }
    return currentLpjSummary.rows;
  }, [currentLpjSummary, filterMode]);

  const storedClosingRecord = recordsMap[`${selectedMonth}-${LPJ_SUMMARY_KEY}`] || null;

  // Simpan pembaruan status / catatan / bukti / data LPJ item ke D1 (aman terhadap klik cepat & rollback jika gagal)
  const saveRecord = async (monthNumber, itemKey, patch, { silent = false } = {}) => {
    const mapKey = `${monthNumber}-${itemKey}`;
    const prevSnapshot = recordsRef.current[mapKey];
    const existing = prevSnapshot || {
      status: 'belum',
      checkedItems: [],
      customReports: [],
      picName: '',
      realizedAmount: null,
      realizationDate: '',
      receiptNo: '',
      vendorName: '',
      evidenceNote: '',
      evidenceUrl: '',
      evidenceFiles: [],
      shiftedToMonth: null,
      shiftReason: '',
    };
    const nextEvidenceFiles =
      patch.evidenceFiles !== undefined ? patch.evidenceFiles : extractEvidenceFiles(existing);
    const nextPayload = {
      fiscalYear: BOS_SCHOOL_META.fiscalYear,
      monthNumber,
      itemKey,
      status: patch.status ?? existing.status,
      checkedItems: patch.checkedItems ?? existing.checkedItems,
      customReports:
        patch.customReports !== undefined
          ? patch.customReports
          : Array.isArray(existing.customReports)
          ? existing.customReports
          : [],
      picName: patch.picName ?? existing.picName,
      realizedAmount:
        patch.realizedAmount !== undefined ? patch.realizedAmount : existing.realizedAmount,
      realizationDate: patch.realizationDate ?? existing.realizationDate,
      receiptNo: patch.receiptNo ?? existing.receiptNo,
      vendorName: patch.vendorName ?? existing.vendorName,
      evidenceNote: patch.evidenceNote ?? existing.evidenceNote,
      evidenceFiles: nextEvidenceFiles,
      evidenceUrl:
        patch.evidenceUrl !== undefined
          ? patch.evidenceUrl
          : nextEvidenceFiles[0]?.url || existing.evidenceUrl || '',
      shiftedToMonth:
        patch.shiftedToMonth !== undefined ? patch.shiftedToMonth : existing.shiftedToMonth,
      shiftReason: patch.shiftReason !== undefined ? patch.shiftReason : existing.shiftReason,
    };

    const seq = (saveSeqRef.current[mapKey] || 0) + 1;
    saveSeqRef.current[mapKey] = seq;

    const optimisticRow = { ...existing, ...nextPayload };
    recordsRef.current = { ...recordsRef.current, [mapKey]: optimisticRow };
    setRecordsMap((prev) => ({
      ...prev,
      [mapKey]: optimisticRow,
    }));
    setSavingKey(mapKey);

    try {
      const res = await fetch('/api/bos-checklist', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextPayload),
      });
      const text = await res.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      if (res.ok && data?.success && data.item) {
        // Cegah respons lama yang terlambat menimpa perubahan yang lebih baru
        if (saveSeqRef.current[mapKey] === seq) {
          recordsRef.current = { ...recordsRef.current, [mapKey]: data.item };
          setRecordsMap((prev) => ({ ...prev, [mapKey]: data.item }));
        }
        if (!silent) showToast('Data & bukti laporan BOS tersimpan.');
        return true;
      }
      // Rollback optimistic update bila gagal di server (kecuali sudah ada update lebih baru)
      if (saveSeqRef.current[mapKey] === seq) {
        if (prevSnapshot) {
          recordsRef.current = { ...recordsRef.current, [mapKey]: prevSnapshot };
          setRecordsMap((prev) => ({ ...prev, [mapKey]: prevSnapshot }));
        } else {
          const nextRef = { ...recordsRef.current };
          delete nextRef[mapKey];
          recordsRef.current = nextRef;
          setRecordsMap((prev) => {
            const copy = { ...prev };
            delete copy[mapKey];
            return copy;
          });
        }
      }
      const errDetail =
        data?.error ||
        (!res.ok
          ? `Server mengembalikan HTTP ${res.status}.`
          : 'Endpoint /api/bos-checklist belum merespons JSON (pastikan server dev/deploy terbaru aktif).');
      showToast(errDetail, 'error');
      return false;
    } catch {
      if (prevSnapshot) {
        recordsRef.current = { ...recordsRef.current, [mapKey]: prevSnapshot };
        setRecordsMap((prev) => ({ ...prev, [mapKey]: prevSnapshot }));
      }
      showToast('Gagal terhubung ke server untuk menyimpan.', 'error');
      return false;
    } finally {
      setSavingKey('');
    }
  };

  const handleToggleSubCheck = (item, storageItemKey, reqIdx) => {
    const mapKey = `${selectedMonth}-${storageItemKey}`;
    const rec = recordsRef.current[mapKey] || { checkedItems: [], customReports: [], status: 'belum' };
    const defaultReports = item.requiredReports || [];
    const customReports = Array.isArray(rec.customReports) ? rec.customReports : [];
    const totalReports = defaultReports.length + customReports.length;

    const currentSet = new Set(Array.isArray(rec.checkedItems) ? rec.checkedItems : []);
    if (currentSet.has(reqIdx)) currentSet.delete(reqIdx);
    else currentSet.add(reqIdx);

    const nextChecked = Array.from(currentSet)
      .filter((n) => n >= 0 && n < totalReports)
      .sort((a, b) => a - b);
    let autoStatus = rec.status || 'belum';
    if (nextChecked.length === 0) autoStatus = 'belum';
    else if (totalReports > 0 && nextChecked.length >= totalReports) autoStatus = 'lengkap';
    else autoStatus = 'proses';

    saveRecord(selectedMonth, storageItemKey, { checkedItems: nextChecked, status: autoStatus });
  };

  const handleAddCustomChecklist = async (item, storageItemKey, label) => {
    const cleanLabel = String(label || '').trim().slice(0, 160);
    if (!cleanLabel) return false;

    const mapKey = `${selectedMonth}-${storageItemKey}`;
    const rec = recordsRef.current[mapKey] || { checkedItems: [], customReports: [], status: 'belum' };
    const defaultReports = item.requiredReports || [];
    const existingCustom = Array.isArray(rec.customReports) ? rec.customReports : [];

    const allLower = new Set(
      [...defaultReports, ...existingCustom].map((s) => String(s || '').trim().toLowerCase())
    );
    if (allLower.has(cleanLabel.toLowerCase())) {
      showToast('Item checklist tersebut sudah ada pada pos ini.', 'error');
      return false;
    }
    if (existingCustom.length >= 20) {
      showToast('Maksimal 20 item checklist manual per pos kegiatan.', 'error');
      return false;
    }

    const nextCustom = [...existingCustom, cleanLabel];
    const newGlobalIdx = defaultReports.length + existingCustom.length;
    const totalReports = defaultReports.length + nextCustom.length;
    const nextChecked = Array.from(
      new Set([...(Array.isArray(rec.checkedItems) ? rec.checkedItems : []), newGlobalIdx])
    )
      .filter((n) => n >= 0 && n < totalReports)
      .sort((a, b) => a - b);

    const autoStatus =
      nextChecked.length === 0
        ? 'belum'
        : totalReports > 0 && nextChecked.length >= totalReports
        ? 'lengkap'
        : 'proses';

    return await saveRecord(selectedMonth, storageItemKey, {
      customReports: nextCustom,
      checkedItems: nextChecked,
      status: autoStatus,
    });
  };

  const handleRemoveCustomChecklist = async (item, storageItemKey, customIdx) => {
    const mapKey = `${selectedMonth}-${storageItemKey}`;
    const rec = recordsRef.current[mapKey] || { checkedItems: [], customReports: [], status: 'belum' };
    const defaultReports = item.requiredReports || [];
    const existingCustom = Array.isArray(rec.customReports) ? rec.customReports : [];
    if (customIdx < 0 || customIdx >= existingCustom.length) return;

    const removeGlobalIdx = defaultReports.length + customIdx;
    const nextCustom = existingCustom.filter((_, idx) => idx !== customIdx);
    const totalReports = defaultReports.length + nextCustom.length;

    const nextChecked = (Array.isArray(rec.checkedItems) ? rec.checkedItems : [])
      .filter((n) => n !== removeGlobalIdx)
      .map((n) => (n > removeGlobalIdx ? n - 1 : n))
      .filter((n) => n >= 0 && n < totalReports)
      .sort((a, b) => a - b);

    const autoStatus =
      nextChecked.length === 0
        ? 'belum'
        : totalReports > 0 && nextChecked.length >= totalReports
        ? 'lengkap'
        : 'proses';

    await saveRecord(selectedMonth, storageItemKey, {
      customReports: nextCustom,
      checkedItems: nextChecked,
      status: autoStatus,
    });
  };

  const handleAddEvidenceFiles = async (storageItemKey, files, label) => {
    const fileArr = Array.from(files || []).filter(Boolean);
    if (fileArr.length === 0) return;

    const mapKey = `${selectedMonth}-${storageItemKey}`;
    const existing = recordsRef.current[mapKey] || {};
    const nextList = extractEvidenceFiles(existing);

    setUploadingKey(mapKey);
    let addedCount = 0;
    try {
      for (let idx = 0; idx < fileArr.length; idx++) {
        // Kompresi lebih hemat khusus bukti LPJ BOS (maks 1200px, WebP 0.76) agar kuota R2 gratis awet
        const uploaded = await uploadImage(fileArr[idx], {
          maxWidth: 1200,
          maxHeight: 1200,
          quality: 0.76,
        });
        if (uploaded?.success && uploaded.url) {
          const suffix = fileArr.length > 1 ? ` #${idx + 1}` : '';
          nextList.push({
            id: `ev-${Date.now()}-${idx}`,
            label: `${String(label || `Bukti`).trim()}${suffix}`,
            url: uploaded.url,
            uploadedAt: Date.now(),
          });
          addedCount += 1;
        } else {
          showToast(uploaded?.error || `Gagal mengunggah file ${fileArr[idx].name}.`, 'error');
        }
      }
      if (addedCount > 0) {
        await saveRecord(selectedMonth, storageItemKey, {
          evidenceFiles: nextList,
          evidenceUrl: nextList[0]?.url || '',
        });
        showToast(`${addedCount} bukti foto/dokumen ditambahkan ke pos BOS.`);
      }
    } catch {
      showToast('Terjadi kesalahan saat mengunggah foto.', 'error');
    } finally {
      setUploadingKey('');
    }
  };

  const handleAddEvidenceLink = async (storageItemKey, url, label) => {
    const cleanUrl = normalizeExternalUrl(url);
    if (!cleanUrl) return;
    const mapKey = `${selectedMonth}-${storageItemKey}`;
    const existing = recordsRef.current[mapKey] || {};
    const existingList = extractEvidenceFiles(existing);
    const nextList = [
      ...existingList,
      {
        id: `ev-${Date.now()}`,
        label: String(label || `Tautan Bukti ${existingList.length + 1}`).trim(),
        url: cleanUrl,
        uploadedAt: Date.now(),
      },
    ];
    await saveRecord(selectedMonth, storageItemKey, {
      evidenceFiles: nextList,
      evidenceUrl: nextList[0]?.url || '',
    });
  };

  const handleRemoveEvidence = async (storageItemKey, evId) => {
    const mapKey = `${selectedMonth}-${storageItemKey}`;
    const existing = recordsRef.current[mapKey] || {};
    const existingList = extractEvidenceFiles(existing);
    const nextList = existingList.filter((ef) => ef.id !== evId);
    await saveRecord(selectedMonth, storageItemKey, {
      evidenceFiles: nextList,
      evidenceUrl: nextList[0]?.url || '',
    });
  };

  const handleShiftItem = async (entry, targetMonth, shiftReason) => {
    const cleanReason = String(shiftReason || '').trim();
    if (!cleanReason) {
      showToast('Catatan/alasan wajib diisi saat menggeser program ke bulan selanjutnya!', 'error');
      return false;
    }
    const originM = entry.originMonth || selectedMonth;
    const originK = entry.originItemKey || entry.item.key;
    return await saveRecord(originM, originK, {
      shiftedToMonth: Number(targetMonth),
      shiftReason: cleanReason,
    });
  };

  const handleCancelShift = async (entry) => {
    const originM = entry.originMonth || selectedMonth;
    const originK = entry.originItemKey || entry.item.key;
    await saveRecord(originM, originK, {
      shiftedToMonth: null,
      shiftReason: '',
    });
  };

  const flushDirtyCards = () => {
    const getters = Object.values(pendingCardGettersRef.current || {});
    getters.forEach((fn) => {
      if (typeof fn !== 'function') return;
      const pending = fn();
      if (pending && pending.patch) {
        saveRecord(pending.monthNumber, pending.itemKey, pending.patch, { silent: true });
      }
    });
  };

  const handleGenerateLpj = async (isDraft = false, closingPatch = null) => {
    setGeneratingLpj(true);
    try {
      flushDirtyCards();
      const latestMap = recordsRef.current;
      const monthSummaryObj = closingPatch || latestMap[`${selectedMonth}-${LPJ_SUMMARY_KEY}`] || {};
      await generateBosLpjPdf({
        plan: currentPlan,
        recordsMap: latestMap,
        monthSummary: monthSummaryObj,
        isDraft,
        saveFile: true,
      });
      showToast(
        isDraft
          ? `Draft PDF LPJ ${currentPlan.label} berhasil diunduh.`
          : `PDF LPJ Resmi ${currentPlan.label} berhasil dibuat & diunduh!`
      );
    } catch (err) {
      showToast(err?.message || 'Gagal menghasilkan PDF LPJ.', 'error');
    } finally {
      setGeneratingLpj(false);
    }
  };

  const handleGeneratePeriodLpj = async (periodId, { isDraft = false, includeAttachmentImages = true, periodPatch = null } = {}) => {
    setGeneratingLpj(true);
    try {
      flushDirtyCards();
      const latestMap = recordsRef.current;
      const def = BOS_PERIOD_DEFINITIONS[periodId] || BOS_PERIOD_DEFINITIONS.tahap1;
      const storedMeta = latestMap[`${def.storageMonth}-${def.storageKey}`] || {};
      await generateBosPeriodLpjPdf({
        periodId,
        recordsMap: latestMap,
        periodMeta: periodPatch || storedMeta,
        isDraft,
        includeAttachmentImages,
        saveFile: true,
      });
      showToast(
        isDraft
          ? `Draft PDF LPJ ${def.shortLabel} berhasil diunduh.`
          : `PDF LPJ Lengkap ${def.shortLabel} berhasil dibuat & diunduh!`
      );
    } catch (err) {
      showToast(err?.message || 'Gagal menghasilkan PDF LPJ Periode.', 'error');
    } finally {
      setGeneratingLpj(false);
    }
  };

  const currentStats = monthProgress[selectedMonth] || { total: 5, lengkap: 0, proses: 0, pct: 0 };

  return (
    <div className="space-y-6 pb-10">
      <ToastNotification
        isOpen={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, show: false }))}
      />

      {/* HEADER & RINGKASAN UTAMA BOSP */}
      <div className="rounded-3xl bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#0f172a] text-white p-6 sm:p-7 shadow-xl border border-emerald-800/40 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-black uppercase tracking-wider text-emerald-100">
              <Wallet size={13} />
              <span>RKAS BOSP Reguler • TA {BOS_SCHOOL_META.fiscalYear} • NPSN {BOS_SCHOOL_META.npsn}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Panduan, Evidence &amp; LPJ Realisasi BOS Bulanan
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
              Lengkapi checklist berkas, nominal realisasi, nomor kwitansi, dan lampiran foto/bukti setiap bulan.
              Setelah semua pos lengkap di akhir bulan, rangkum dan cetak langsung menjadi dokumen <b>PDF LPJ Resmi</b>.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3.5 border border-white/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                Pagu BOSP 2027
              </p>
              <p className="text-base sm:text-lg font-black mt-0.5">{formatRp(BOS_SCHOOL_META.totalBudget)}</p>
              <p className="text-[10px] text-emerald-200/80 mt-0.5">12 Bulan Terencana 100%</p>
            </div>
            <div className="bg-white/10 backdrop-blur-xs rounded-2xl p-3.5 border border-white/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                Anggaran {currentPlan.monthName}
              </p>
              <p className="text-base sm:text-lg font-black mt-0.5">{formatRp(currentPlan.totalAmount)}</p>
              <p className="text-[10px] text-emerald-200/80 mt-0.5">
                {currentPlan.routineCount} Rutin + {currentPlan.periodicCount} Khusus
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-white/10 backdrop-blur-xs rounded-2xl p-3.5 border border-white/15">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                Kesiapan Berkas Setahun
              </p>
              <p className="text-base sm:text-lg font-black mt-0.5">
                {yearlyStats.totalLengkap} / {yearlyStats.totalItems} Pos ({yearlyStats.pct}%)
              </p>
              <button
                type="button"
                onClick={() => window.print()}
                className="mt-1 inline-flex items-center gap-1 text-[10px] font-black text-amber-200 hover:text-white print:hidden"
              >
                <Printer size={11} /> Cetak Panduan Guru
              </button>
            </div>
          </div>
        </div>

        {/* Penanggung Jawab Resmi RKAS */}
        <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-emerald-100/90">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Building2 size={13} className="text-amber-300" />
            <b>Kepala Sekolah:</b> {BOS_SCHOOL_META.signatories.principal}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck size={13} className="text-amber-300" />
            <b>Bendahara Sekolah:</b> {BOS_SCHOOL_META.signatories.treasurer}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Users size={13} className="text-amber-300" />
            <b>Komite Sekolah:</b> {BOS_SCHOOL_META.signatories.committee}
          </span>
        </div>
      </div>

      {/* BANNER AWARENESS GURU */}
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles size={18} />
          </div>
          <div className="text-xs text-amber-950 leading-relaxed">
            <p className="font-black text-sm text-amber-900">
              Kenapa Semua Guru Wajib Tahu Agenda BOS Bulanan?
            </p>
            <p className="mt-0.5">
              Sebagian besar realisasi dana BOS (seperti <b>Honor Guru</b>, <b>Langganan Website/Absensi/E-Raport</b>,{' '}
              <b>Ekskul Pramuka</b>, hingga <b>Penyusunan Kisi-kisi Soal</b> di Maret/Juni/September/Desember)
              butuh bukti riil aktivitas guru &amp; lampiran foto/nota sebelum dirangkum menjadi <b>LPJ akhir bulan</b>.
            </p>
          </div>
        </div>
      </div>

      {/* NAVIGASI TAB */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {[
          { id: 'bulanan', label: 'Checklist, Evidence & LPJ Bulanan', icon: Calendar },
          { id: 'fase_tahunan', label: 'LPJ Fase & Tahunan (1-6 / 7-12 / Full)', icon: BookOpen },
          { id: 'wajib_guru', label: '5 Pos Wajib Setiap Bulan (Rutin)', icon: ClipboardCheck },
          { id: 'agenda_khusus', label: 'Kalender Agenda Khusus & Pengadaan', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-black transition-all border ${
                active
                  ? 'bg-emerald-800 text-white border-emerald-800 shadow-md'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-900'
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: CHECKLIST PER BULAN (JAN - DES) ==================== */}
      {activeTab === 'bulanan' && (
        <div className="space-y-5">
          {/* Pemilih 12 Bulan */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-black text-slate-800">Pilih Bulan Anggaran 2027</h2>
              <span className="text-[11px] font-bold text-slate-400">
                Angka oranye menandakan ada agenda khusus/pengadaan di luar 5 pos rutin
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {BOS_MONTHLY_PLANS.map((plan) => {
                const isSelected = plan.monthNumber === selectedMonth;
                const prog = monthProgress[plan.monthNumber] || { total: 5, lengkap: 0, pct: 0 };
                const hasSpecial = plan.periodicCount > 0;
                return (
                  <button
                    key={plan.monthNumber}
                    type="button"
                    onClick={() => setSelectedMonth(plan.monthNumber)}
                    className={`text-left rounded-2xl p-3 border transition-all relative ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20'
                        : 'bg-slate-50/70 border-slate-200 hover:border-emerald-300 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-black ${isSelected ? 'text-emerald-950' : 'text-slate-800'}`}>
                        {plan.monthName}
                      </span>
                      {hasSpecial && (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                          +{plan.periodicCount}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-extrabold text-emerald-700 mt-1">
                      {formatRp(prog.effectiveBudget ?? plan.totalAmount)}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-slate-400">
                      <span>
                        {prog.lengkap}/{prog.total} siap
                        {prog.shiftedOut > 0 ? ` (${prog.shiftedOut} geser)` : ''}
                      </span>
                      <span className={prog.pct === 100 ? 'text-emerald-600' : ''}>{prog.pct}%</span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          prog.pct === 100 ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                        style={{ width: `${prog.pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Header Bulan Terpilih + Filter */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  Realisasi Bulan {currentPlan.label}
                </h2>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800">
                  Pagu Efektif: {formatRp(currentLpjSummary.totalBudget)}
                </span>
                {(currentLpjSummary.shiftedOutCount > 0 || currentLpjSummary.shiftedInCount > 0) && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-indigo-50 text-indigo-800 border border-indigo-200">
                    Pagu RKAS Awal: {formatRp(currentLpjSummary.plannedBudget)}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-700">
                  {currentStats.lengkap}/{currentStats.total} Berkas Siap
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-black bg-sky-50 text-sky-800">
                  {currentLpjSummary.totalEvidenceCount} Bukti Terlampir
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 mt-1">{currentPlan.highlightNote}</p>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl print:hidden">
              {[
                ['semua', `Semua (${currentLpjSummary.rows.length})`],
                ['rutin', `Rutin (${currentLpjSummary.rows.filter((r) => r.item.isRoutine).length})`],
                ['khusus', `Khusus (${currentLpjSummary.rows.filter((r) => !r.item.isRoutine || r.isShiftedIn || r.isShiftedOut).length})`],
              ].map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilterMode(id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                    filterMode === id ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Daftar Pos Belanja, Checklist Berkas & Multi-Bukti */}
          {loadingRecords ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-10 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="animate-spin" size={28} />
              <span className="text-xs font-bold">Memuat checklist realisasi BOS dari server...</span>
            </div>
          ) : visibleEntries.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-100 p-8 text-center text-xs font-bold text-slate-400">
              Tidak ada pos belanja khusus pada bulan {currentPlan.monthName}.
            </div>
          ) : (
            <div className="space-y-4">
              {visibleEntries.map((entry, idx) => {
                const { item, rec, storageItemKey } = entry;
                const mapKey = `${selectedMonth}-${storageItemKey}`;
                const checkedSet = new Set(Array.isArray(rec.checkedItems) ? rec.checkedItems : []);
                const statusInfo = STATUS_META[rec.status] || STATUS_META.belum;
                const StatusIcon = statusInfo.icon;

                return (
                  <BosItemCard
                    key={mapKey}
                    index={idx + 1}
                    selectedMonth={selectedMonth}
                    entry={entry}
                    item={item}
                    rec={rec}
                    checkedSet={checkedSet}
                    statusInfo={statusInfo}
                    StatusIcon={StatusIcon}
                    isSaving={savingKey === mapKey || savingKey === `${entry.originMonth}-${entry.originItemKey}`}
                    isUploading={uploadingKey === mapKey}
                    onToggleCheck={(reqIdx) => {
                      flushDirtyCards();
                      handleToggleSubCheck(item, storageItemKey, reqIdx);
                    }}
                    onAddCustomChecklist={(label) => {
                      flushDirtyCards();
                      return handleAddCustomChecklist(item, storageItemKey, label);
                    }}
                    onRemoveCustomChecklist={(cIdx) => {
                      flushDirtyCards();
                      return handleRemoveCustomChecklist(item, storageItemKey, cIdx);
                    }}
                    onChangeStatus={(nextStatus) => {
                      const pending = pendingCardGettersRef.current[mapKey]?.();
                      saveRecord(selectedMonth, storageItemKey, {
                        ...(pending?.patch || {}),
                        status: nextStatus,
                      });
                    }}
                    onSaveMeta={(patch, opts) => saveRecord(selectedMonth, storageItemKey, patch, opts)}
                    onUploadFiles={(files, label) => {
                      flushDirtyCards();
                      return handleAddEvidenceFiles(storageItemKey, files, label);
                    }}
                    onAddLink={(url, label) => {
                      flushDirtyCards();
                      return handleAddEvidenceLink(storageItemKey, url, label);
                    }}
                    onRemoveEvidence={(evId) => {
                      flushDirtyCards();
                      return handleRemoveEvidence(storageItemKey, evId);
                    }}
                    registerDraftGetter={(getter) => {
                      if (getter) pendingCardGettersRef.current[mapKey] = getter;
                      else delete pendingCardGettersRef.current[mapKey];
                    }}
                    onShiftItem={(targetMonth, reason) => handleShiftItem(entry, targetMonth, reason)}
                    onCancelShift={() => handleCancelShift(entry)}
                    onJumpToMonth={(m) => setSelectedMonth(m)}
                  />
                );
              })}
            </div>
          )}

          {/* PANEL RANGKUMAN AKHIR BULAN & GENERATOR LPJ */}
          <BosLpjPanel
            plan={currentPlan}
            lpjSummary={currentLpjSummary}
            closingRecord={storedClosingRecord}
            isSaving={savingKey === `${selectedMonth}-${LPJ_SUMMARY_KEY}`}
            isGenerating={generatingLpj}
            onSaveClosing={(patch) =>
              saveRecord(selectedMonth, LPJ_SUMMARY_KEY, {
                status: currentLpjSummary.isReadyForOfficialLpj ? 'lengkap' : 'proses',
                ...patch,
              })
            }
            onGenerateLpj={handleGenerateLpj}
          />
        </div>
      )}

      {/* ==================== TAB 2: LPJ PER FASE (1-6 / 7-12) & FULL TAHUNAN ==================== */}
      {activeTab === 'fase_tahunan' && (
        <BosPeriodLpjTab
          selectedPeriod={selectedPeriod}
          onSelectPeriod={setSelectedPeriod}
          recordsMap={recordsMap}
          savingKey={savingKey}
          isGenerating={generatingLpj}
          onJumpToMonth={(m) => {
            setSelectedMonth(m);
            setFilterMode('semua');
            setActiveTab('bulanan');
          }}
          onSavePeriodMeta={(def, patch) =>
            saveRecord(def.storageMonth, def.storageKey, {
              status: 'lengkap',
              ...patch,
            })
          }
          onGeneratePeriodLpj={handleGeneratePeriodLpj}
        />
      )}

      {/* ==================== TAB 3: 5 POS WAJIB SETIAP BULAN ==================== */}
      {activeTab === 'wajib_guru' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-xs">
            <h2 className="text-lg font-black text-slate-900">
              Ringkasan 5 Pos Wajib Setiap Bulan (Total Dasar: Rp 2.832.000 / Bulan)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Kelima pos ini selalu muncul dari Januari hingga Desember 2027. Pastikan seluruh guru &amp; penanggung
              jawab rutin menyiapkan bukti pelaporannya sebelum pergantian bulan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BOS_ROUTINE_MONTHLY_ITEMS.map((item, idx) => (
              <div
                key={item.key}
                className="bg-white rounded-3xl border border-slate-100 shadow-xs p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                        POS RUTIN #{idx + 1} • {item.kodeProgram}
                      </span>
                      <h3 className="text-base font-black text-slate-900 mt-1.5">{item.kegiatan}</h3>
                      <p className="text-xs font-semibold text-slate-500">{item.uraian}</p>
                    </div>
                    <span className="text-sm font-black text-emerald-700 shrink-0">
                      {formatRp(item.jumlah)}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3 text-xs text-slate-700">
                    <p className="font-black text-slate-900 mb-1">PIC / Peran Terlibat: {item.picRole}</p>
                    <p>{item.teacherAwareSummary}</p>
                  </div>

                  <div>
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">
                      Berkas / Aktivitas Wajib Dilaporkan Tiap Bulan:
                    </p>
                    <ul className="space-y-1.5">
                      {item.requiredReports.map((req, rIdx) => (
                        <li key={rIdx} className="flex items-start gap-2 text-xs text-slate-700">
                          <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {item.quickLinks?.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2 print:hidden">
                    {item.quickLinks.map((ql) => (
                      <Link
                        key={ql.path}
                        to={ql.path}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-black transition-colors"
                      >
                        <span>Buka {ql.label}</span>
                        <ChevronRight size={13} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: KALENDER AGENDA KHUSUS & PENGADAAN ==================== */}
      {activeTab === 'agenda_khusus' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-xs">
            <h2 className="text-lg font-black text-slate-900">
              Jadwal Belanja Khusus, Triwulanan &amp; Pengadaan Aset/Buku (TA 2027)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Selain 5 pos rutin bulanan, 6 bulan tertentu di bawah memiliki agenda khusus (asesmen/kisi-kisi soal,
              evaluasi ekskul, pembelian buku siswa kelas 1–4, ATK, hingga pengadaan laptop, printer &amp; proyektor).
            </p>
          </div>

          <div className="space-y-4">
            {specialMonthsOverview.map((plan) => {
              const specials = plan.items.filter((i) => !i.isRoutine);
              return (
                <div
                  key={plan.monthNumber}
                  className="bg-white rounded-3xl border border-slate-100 shadow-xs p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 text-xs font-black">
                          {plan.label}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          Total Anggaran Bulan Ini: <b className="text-emerald-700">{formatRp(plan.totalAmount)}</b>
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-600 mt-1">{plan.highlightNote}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMonth(plan.monthNumber);
                        setFilterMode('semua');
                        setActiveTab('bulanan');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shrink-0 print:hidden"
                    >
                      <span>Isi Checklist {plan.monthName}</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {specials.map((sp) => (
                      <div
                        key={sp.key}
                        className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[10px] font-mono font-bold text-slate-400">
                              {sp.kodeProgram} • {sp.kodeRekening}
                            </p>
                            <p className="text-xs font-black text-slate-900 mt-0.5">{sp.uraian}</p>
                          </div>
                          <span className="text-xs font-black text-emerald-700 shrink-0">
                            {formatRp(sp.jumlah)}
                          </span>
                        </div>
                        <p className="text-[11px] font-bold text-amber-800">PIC: {sp.picRole}</p>
                        <ul className="space-y-1">
                          {sp.requiredReports.map((req, idx) => (
                            <li key={idx} className="text-[11px] text-slate-600 flex items-start gap-1.5">
                              <span className="text-emerald-600 font-black">•</span>
                              <span>{req}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function BosItemCard({
  index,
  selectedMonth,
  entry,
  item,
  rec,
  checkedSet,
  statusInfo,
  StatusIcon,
  isSaving,
  isUploading,
  onToggleCheck,
  onAddCustomChecklist,
  onRemoveCustomChecklist,
  onChangeStatus,
  onSaveMeta,
  onUploadFiles,
  onAddLink,
  onRemoveEvidence,
  onShiftItem,
  onCancelShift,
  onJumpToMonth,
  registerDraftGetter,
}) {
  const [picInput, setPicInput] = useState(rec.picName || '');
  const [vendorInput, setVendorInput] = useState(rec.vendorName || '');
  const [dateInput, setDateInput] = useState(rec.realizationDate || '');
  const [receiptInput, setReceiptInput] = useState(rec.receiptNo || '');
  const [amountInput, setAmountInput] = useState(
    rec.realizedAmount != null && rec.realizedAmount !== '' ? String(rec.realizedAmount) : ''
  );
  const [noteInput, setNoteInput] = useState(rec.evidenceNote || '');
  const [evLabel, setEvLabel] = useState(EVIDENCE_LABEL_PRESETS[0]);
  const [linkUrlInput, setLinkUrlInput] = useState('');
  const [customCheckInput, setCustomCheckInput] = useState('');

  // State UI penggeseran bulan + catatan wajib
  const [shiftOpen, setShiftOpen] = useState(false);
  const [targetShiftMonth, setTargetShiftMonth] = useState(
    entry?.shiftedToMonth || Math.min(12, selectedMonth + 1)
  );
  const [shiftReasonInput, setShiftReasonInput] = useState(entry?.shiftReason || '');

  const recPic = rec.picName ?? '';
  const recVendor = rec.vendorName ?? '';
  const recDate = rec.realizationDate ?? '';
  const recReceipt = rec.receiptNo ?? '';
  const recAmount = rec.realizedAmount != null && rec.realizedAmount !== '' ? String(rec.realizedAmount) : '';
  const recNote = rec.evidenceNote ?? '';

  useEffect(() => {
    setPicInput(recPic);
    setVendorInput(recVendor);
    setDateInput(recDate);
    setReceiptInput(recReceipt);
    setAmountInput(recAmount);
    setNoteInput(recNote);
  }, [selectedMonth, entry?.storageItemKey, recPic, recVendor, recDate, recReceipt, recAmount, recNote]);

  useEffect(() => {
    setTargetShiftMonth(entry?.shiftedToMonth || Math.min(12, selectedMonth + 1));
    setShiftReasonInput(entry?.shiftReason || '');
    setShiftOpen(false);
    setCustomCheckInput('');
  }, [selectedMonth, entry?.shiftedToMonth, entry?.shiftReason]);

  const defaultReports = item.requiredReports || [];
  const customReports = Array.isArray(rec.customReports)
    ? rec.customReports.filter((s) => typeof s === 'string' && s.trim())
    : [];
  const allReports = [...defaultReports, ...customReports];
  const validCheckedCount = allReports.reduce(
    (acc, _, idx) => (checkedSet.has(idx) ? acc + 1 : acc),
    0
  );

  const evidenceList = useMemo(() => {
    if (Array.isArray(rec.evidenceFiles) && rec.evidenceFiles.length > 0) return rec.evidenceFiles;
    if (rec.evidenceUrl) return [{ id: 'ev-1', label: 'Bukti Lampiran', url: rec.evidenceUrl }];
    return [];
  }, [rec.evidenceFiles, rec.evidenceUrl]);

  const normalizedRecAmount =
    rec.realizedAmount != null && rec.realizedAmount !== '' ? String(rec.realizedAmount) : '';
  const dirty =
    picInput !== (rec.picName || '') ||
    vendorInput !== (rec.vendorName || '') ||
    dateInput !== (rec.realizationDate || '') ||
    receiptInput !== (rec.receiptNo || '') ||
    amountInput !== normalizedRecAmount ||
    noteInput !== (rec.evidenceNote || '');

  useEffect(() => {
    if (!registerDraftGetter) return undefined;
    registerDraftGetter(() => {
      if (!dirty || !entry?.storageItemKey) return null;
      return {
        monthNumber: selectedMonth,
        itemKey: entry.storageItemKey,
        patch: {
          picName: picInput,
          vendorName: vendorInput,
          realizationDate: dateInput,
          receiptNo: receiptInput,
          realizedAmount: amountInput === '' ? null : Number(amountInput),
          evidenceNote: noteInput,
        },
      };
    });
    return () => registerDraftGetter(null);
  }, [
    registerDraftGetter,
    dirty,
    selectedMonth,
    entry?.storageItemKey,
    picInput,
    vendorInput,
    dateInput,
    receiptInput,
    amountInput,
    noteInput,
  ]);

  const handleFieldBlurSave = () => {
    if (!dirty || isSaving) return;
    onSaveMeta(
      {
        picName: picInput,
        vendorName: vendorInput,
        realizationDate: dateInput,
        receiptNo: receiptInput,
        realizedAmount: amountInput === '' ? null : Number(amountInput),
        evidenceNote: noteInput,
      },
      { silent: true }
    );
  };

  // Jika item ini SUDAH DIGESER KE BULAN SELANJUTNYA: tampilkan kartu status pergeseran & alasan wajib
  if (entry?.isShiftedOut) {
    return (
      <div className="bg-indigo-50/50 rounded-3xl border-2 border-indigo-200 p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-700 text-white">
                #{index} • DIGESER KE {entry.shiftedToMonthName.toUpperCase()}
              </span>
              <span className="text-[11px] font-mono font-bold text-slate-500">
                Prog: {item.kodeProgram} • Pagu Asal: {formatRp(item.jumlah)} → Efektif Bulan Ini: Rp 0
              </span>
            </div>
            <h3 className="text-base font-black text-slate-900">{item.kegiatan}</h3>
            <p className="text-xs font-semibold text-slate-600">{item.uraian}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => onJumpToMonth(entry.shiftedToMonth)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black"
            >
              <span>Kelola di {entry.shiftedToMonthName}</span>
              <ArrowRight size={13} />
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setShiftOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-indigo-200 hover:bg-indigo-50 text-indigo-800 text-xs font-black"
            >
              <span>Ubah Alasan / Bulan</span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={onCancelShift}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-black"
            >
              <RotateCcw size={13} /> Batalkan Geser
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-indigo-200/80 p-3 text-xs text-slate-700">
          <p className="font-black text-indigo-900">
            Alasan Wajib Pergeseran (Akan Tercetak di LPJ):
          </p>
          <p className="mt-0.5 font-medium text-slate-800">{entry.shiftReason || '-'}</p>
        </div>

        {shiftOpen && (
          <div className="rounded-2xl bg-white border border-indigo-300 p-3.5 space-y-2.5 print:hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] font-black text-slate-600 mb-1">
                  Geser ke Bulan Tujuan
                </label>
                <select
                  value={targetShiftMonth}
                  onChange={(e) => setTargetShiftMonth(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
                >
                  {BOS_MONTH_NAMES.map((mName, mIdx) =>
                    mIdx + 1 > selectedMonth ? (
                      <option key={mIdx + 1} value={mIdx + 1}>
                        {mName} 2027
                      </option>
                    ) : null
                  )}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-black text-rose-700 mb-1">
                  Catatan / Alasan Penggeseran (Wajib Diisi) *
                </label>
                <input
                  type="text"
                  value={shiftReasonInput}
                  onChange={(e) => setShiftReasonInput(e.target.value)}
                  placeholder="Tuliskan alasan resmi kenapa kegiatan/pengadaan mundur ke bulan tujuan..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShiftOpen(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={!shiftReasonInput.trim() || isSaving}
                onClick={async () => {
                  const ok = await onShiftItem(targetShiftMonth, shiftReasonInput);
                  if (ok) setShiftOpen(false);
                }}
                className="px-4 py-1.5 rounded-xl bg-indigo-700 text-white text-xs font-black disabled:opacity-40"
              >
                Simpan Perubahan Pergeseran
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-3xl border shadow-xs p-5 space-y-4 ${
        entry?.isShiftedIn ? 'bg-sky-50/30 border-sky-200' : 'bg-white border-slate-100'
      }`}
    >
      {/* Header Item */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-900 text-white">
              #{index}
            </span>
            {entry?.isShiftedIn && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-600 text-white">
                PINDAHAN DARI {entry.shiftedFromMonthName.toUpperCase()}
              </span>
            )}
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                item.isRoutine
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {item.isRoutine ? 'RUTIN WAJIB BULANAN' : 'AGENDA KHUSUS / PENGADAAN'}
            </span>
            <span className="text-[11px] font-mono font-bold text-slate-400">
              Prog: {item.kodeProgram} • Rek: {item.kodeRekening}
            </span>
          </div>
          <h3 className="text-base font-black text-slate-900">{item.kegiatan}</h3>
          <p className="text-xs font-semibold text-slate-600">
            {item.uraian} — <span className="text-slate-500">Volume: {item.volume} {item.satuan}</span>
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-col lg:items-end justify-between gap-2 shrink-0">
          <div className="text-right">
            <span className="text-base sm:text-lg font-black text-emerald-700">{formatRp(item.jumlah)}</span>
            {rec.realizedAmount != null && (
              <p className="text-[10px] font-bold text-slate-500">
                Realisasi: <b className="text-slate-800">{formatRp(rec.realizedAmount)}</b>
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border ${statusInfo.badgeClass}`}
            >
              <StatusIcon size={13} />
              <span>{statusInfo.label}</span>
            </span>

            {!entry?.isShiftedIn && selectedMonth < 12 && (
              <button
                type="button"
                onClick={() => setShiftOpen((o) => !o)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-black print:hidden"
              >
                <span>Geser Bulan</span>
                <ArrowRight size={12} />
              </button>
            )}

            {entry?.isShiftedIn && (
              <button
                type="button"
                onClick={() => onJumpToMonth(entry.shiftedFromMonth)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] font-black print:hidden"
              >
                <span>Asal: {entry.shiftedFromMonthName}</span>
              </button>
            )}

            {isSaving && <Loader2 size={14} className="animate-spin text-emerald-700" />}
          </div>
        </div>
      </div>

      {/* Catatan Penggeseran dari Bulan Asal (bila pindahan) */}
      {entry?.isShiftedIn && entry?.shiftReason && (
        <div className="rounded-2xl bg-indigo-50 border border-indigo-200 px-3.5 py-2.5 text-xs text-indigo-950">
          <span className="font-black">Catatan Pergeseran dari {entry.shiftedFromMonthName}:</span>{' '}
          {entry.shiftReason}
        </div>
      )}

      {/* Drawer Form Geser ke Bulan Selanjutnya (Wajib Notes) */}
      {shiftOpen && !entry?.isShiftedIn && selectedMonth < 12 && (
        <div className="rounded-2xl bg-indigo-50/80 border-2 border-indigo-200 p-4 space-y-3 print:hidden">
          <div className="flex items-center justify-between">
            <p className="text-xs font-black text-indigo-950">
              Geser Pelaksanaan &amp; Realisasi ke Bulan Selanjutnya
            </p>
            <span className="text-[10px] font-bold text-rose-700">* Catatan wajib diisi &amp; tampil di LPJ</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-black text-slate-700 mb-1">
                Pilih Bulan Tujuan
              </label>
              <select
                value={targetShiftMonth}
                onChange={(e) => setTargetShiftMonth(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold text-slate-800"
              >
                {BOS_MONTH_NAMES.map((mName, mIdx) =>
                  mIdx + 1 > selectedMonth ? (
                    <option key={mIdx + 1} value={mIdx + 1}>
                      {mName} 2027
                    </option>
                  ) : null
                )}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black text-rose-700 mb-1">
                Catatan / Alasan Wajib Penggeseran *
              </label>
              <textarea
                rows={2}
                value={shiftReasonInput}
                onChange={(e) => setShiftReasonInput(e.target.value)}
                placeholder="Mis. Pengadaan diundur ke bulan berikutnya karena menunggu penawaran SIPLah / jadwal ujian bergeser..."
                className={`w-full px-3 py-2 rounded-xl border bg-white text-xs font-medium text-slate-800 focus:outline-none ${
                  shiftReasonInput.trim()
                    ? 'border-indigo-300 focus:border-indigo-500'
                    : 'border-rose-400 focus:border-rose-500'
                }`}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShiftOpen(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-white"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!shiftReasonInput.trim() || isSaving}
              onClick={async () => {
                const ok = await onShiftItem(targetShiftMonth, shiftReasonInput);
                if (ok) setShiftOpen(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-black disabled:opacity-40"
            >
              <span>Geser ke {BOS_MONTH_NAMES[targetShiftMonth - 1]}</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Ringkasan Awareness & Pintasan Guru */}
      <div className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-700 space-y-0.5">
          <p className="font-black text-slate-900">PIC / Peran Terlibat: {item.picRole}</p>
          <p>{item.teacherAwareSummary}</p>
        </div>
        {item.quickLinks?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 shrink-0 print:hidden">
            {item.quickLinks.map((ql) => (
              <Link
                key={ql.path}
                to={ql.path}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-800 text-[11px] font-black shadow-2xs"
              >
                <span>{ql.label}</span>
                <ChevronRight size={12} />
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Checklist Dokumen/Laporan Wajib + Data SPJ + Multi-Bukti */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 space-y-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
              Checklist Berkas &amp; Bukti Realisasi Wajib ({validCheckedCount}/{allReports.length}):
            </p>
            <div className="space-y-1.5">
              {allReports.map((req, rIdx) => {
                const isChecked = checkedSet.has(rIdx);
                const isCustom = rIdx >= defaultReports.length;
                const customIdx = rIdx - defaultReports.length;
                return (
                  <div
                    key={rIdx}
                    className={`flex items-start justify-between gap-2 p-2.5 rounded-xl border transition-all ${
                      isChecked
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <label className="flex items-start gap-2.5 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => onToggleCheck(rIdx)}
                        className="mt-0.5 accent-emerald-700 rounded cursor-pointer"
                      />
                      <span className={`text-xs leading-snug ${isChecked ? 'font-bold' : 'font-medium'}`}>
                        {req}
                      </span>
                    </label>
                    {isCustom && (
                      <div className="flex items-center gap-1 shrink-0 print:hidden">
                        <span className="px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[9px] font-black uppercase">
                          Manual
                        </span>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => onRemoveCustomChecklist(customIdx)}
                          title="Hapus checklist manual ini"
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-2 flex gap-1.5 print:hidden">
              <input
                type="text"
                value={customCheckInput}
                onChange={(e) => setCustomCheckInput(e.target.value)}
                onKeyDown={async (e) => {
                  if (e.key === 'Enter' && customCheckInput.trim() && !isSaving) {
                    e.preventDefault();
                    const ok = await onAddCustomChecklist(customCheckInput);
                    if (ok) setCustomCheckInput('');
                  }
                }}
                placeholder="Tambah checklist manual jika diperlukan (opsional)..."
                className="flex-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] text-slate-700 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                disabled={!customCheckInput.trim() || isSaving}
                onClick={async () => {
                  const ok = await onAddCustomChecklist(customCheckInput);
                  if (ok) setCustomCheckInput('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black disabled:opacity-40 shrink-0"
              >
                <Plus size={12} /> Tambah
              </button>
            </div>
          </div>

          {/* Galeri Multi-Bukti (Default Wajib Min. 1, Boleh > 1) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 space-y-2.5 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                Lampiran Evidence ({evidenceList.length} Berkas)
              </p>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                  evidenceList.length >= 1
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {evidenceList.length >= 1
                  ? 'Wajib Min. 1 Terpenuhi • Boleh Tambah'
                  : 'Default Wajib Minimal 1 Bukti'}
              </span>
            </div>

            {evidenceList.length > 0 && (
              <div className="space-y-1.5">
                {evidenceList.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <img
                        src={ev.url}
                        alt={ev.label}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-100"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{ev.label}</p>
                        <p className="text-[10px] text-slate-400 truncate">{ev.url}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={ev.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-black"
                      >
                        <ExternalLink size={11} /> Lihat
                      </a>
                      <button
                        type="button"
                        onClick={() => onRemoveEvidence(ev.id)}
                        title="Hapus bukti ini"
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Form Tambah Multi-Bukti Foto / Tautan */}
            <div className="space-y-2 pt-1">
              <div className="flex flex-col sm:flex-row gap-1.5">
                <select
                  value={evLabel}
                  onChange={(e) => setEvLabel(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-700 focus:outline-none focus:border-emerald-500"
                >
                  {EVIDENCE_LABEL_PRESETS.map((lbl) => (
                    <option key={lbl} value={lbl}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <label className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-dashed border-emerald-400 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-black cursor-pointer">
                  {isUploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                  <span>{isUploading ? 'Mengunggah...' : 'Upload Foto (Bisa >1 File)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) onUploadFiles(e.target.files, evLabel);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="space-y-1">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={linkUrlInput}
                    onChange={(e) => setLinkUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && linkUrlInput.trim() && !isSaving) {
                        e.preventDefault();
                        onAddLink(linkUrlInput, evLabel);
                        setLinkUrlInput('');
                      }
                    }}
                    placeholder="Atau tempel link Google Drive / PDF bukti (lalu klik + Link)..."
                    className="flex-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] text-slate-700 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    disabled={!linkUrlInput.trim() || isSaving}
                    onClick={() => {
                      onAddLink(linkUrlInput, evLabel);
                      setLinkUrlInput('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-black disabled:opacity-40"
                  >
                    <Plus size={12} /> Link
                  </button>
                </div>
                {linkUrlInput.trim() && (
                  <p className="text-[10px] font-bold text-amber-700">
                    Tekan tombol <b>+ Link</b> atau Enter agar tautan di atas masuk ke daftar bukti &amp; PDF LPJ.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Status SPJ & Keterangan Transaksi LPJ */}
        <div className="lg:col-span-6 bg-slate-50/80 rounded-2xl border border-slate-200/80 p-3.5 space-y-3 print:hidden">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Status Kelengkapan SPJ Pos Ini
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.entries(STATUS_META).map(([stKey, stVal]) => (
                <button
                  key={stKey}
                  type="button"
                  onClick={() => onChangeStatus(stKey)}
                  className={`py-1.5 px-2 rounded-xl border text-[11px] font-black transition-all ${
                    rec.status === stKey
                      ? 'border-emerald-600 bg-emerald-700 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {stVal.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                Nama Guru / PIC Pelapor
              </label>
              <input
                type="text"
                value={picInput}
                onChange={(e) => setPicInput(e.target.value)}
                onBlur={handleFieldBlurSave}
                placeholder="mis. Ust. Angga"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                Penerima / Toko / Penyedia
              </label>
              <input
                type="text"
                value={vendorInput}
                onChange={(e) => setVendorInput(e.target.value)}
                onBlur={handleFieldBlurSave}
                placeholder="mis. Toko Buku / Guru Non-ASN"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                Tanggal Realisasi / Belanja
              </label>
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                onBlur={handleFieldBlurSave}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                No. Kwitansi / Faktur / BAST
              </label>
              <input
                type="text"
                value={receiptInput}
                onChange={(e) => setReceiptInput(e.target.value)}
                onBlur={handleFieldBlurSave}
                placeholder="mis. KWT-01/BOS/2027"
                className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-0.5">
              <label className="block text-[10px] font-bold text-slate-500">
                Nominal Realisasi Aktual (Rp)
              </label>
              <button
                type="button"
                onClick={() => setAmountInput(String(item.jumlah))}
                className="text-[10px] font-black text-emerald-700 hover:underline"
              >
                Isi Sesuai Pagu ({formatRp(item.jumlah)})
              </button>
            </div>
            <input
              type="number"
              min="0"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              onBlur={handleFieldBlurSave}
              placeholder={`Kosongkan = sesuai pagu (${item.jumlah}) bila lengkap`}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
              Keterangan Pelaksanaan / Catatan untuk LPJ
            </label>
            <textarea
              rows={2}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              onBlur={handleFieldBlurSave}
              placeholder="Ringkasan realisasi, rincian barang/kegiatan, atau catatan verifikasi..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {(dirty || linkUrlInput.trim() !== '') && (
            <button
              type="button"
              onClick={async () => {
                const pendingUrl = normalizeExternalUrl(linkUrlInput);
                const extraPatch = {};
                if (pendingUrl) {
                  const nextFiles = [
                    ...evidenceList,
                    {
                      id: `ev-${Date.now()}`,
                      label: String(evLabel || 'Tautan Bukti').trim(),
                      url: pendingUrl,
                      uploadedAt: Date.now(),
                    },
                  ];
                  extraPatch.evidenceFiles = nextFiles;
                  extraPatch.evidenceUrl = nextFiles[0]?.url || '';
                  setLinkUrlInput('');
                }
                await onSaveMeta({
                  picName: picInput,
                  vendorName: vendorInput,
                  realizationDate: dateInput,
                  receiptNo: receiptInput,
                  realizedAmount: amountInput === '' ? null : Number(amountInput),
                  evidenceNote: noteInput,
                  ...extraPatch,
                });
              }}
              disabled={isSaving}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-xs disabled:opacity-50"
            >
              <Save size={14} />
              <span>Simpan Data &amp; Keterangan LPJ Pos Ini</span>
            </button>
          )}

          {rec.updatedBy && (
            <p className="text-[10px] text-slate-400 font-semibold text-right">
              Terakhir diperbarui oleh {rec.updatedBy}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function BosLpjPanel({
  plan,
  lpjSummary,
  closingRecord,
  isSaving,
  isGenerating,
  onSaveClosing,
  onGenerateLpj,
}) {
  const [lpjDate, setLpjDate] = useState(closingRecord?.realizationDate || '');
  const [narrative, setNarrative] = useState(closingRecord?.evidenceNote || '');

  const closingDate = closingRecord?.realizationDate ?? '';
  const closingNote = closingRecord?.evidenceNote ?? '';

  useEffect(() => {
    setLpjDate(closingDate);
    setNarrative(closingNote);
  }, [plan.monthNumber, closingDate, closingNote]);

  const missingNames = useMemo(() => {
    const mapKeyToName = new Map(
      (lpjSummary.rows || []).map((r) => [
        r.storageItemKey,
        r.isShiftedIn ? `${r.item.kegiatan} (Pindahan ${r.shiftedFromMonthName})` : r.item.kegiatan,
      ])
    );
    const statusMissing = lpjSummary.missingStatusKeys.map((k) => mapKeyToName.get(k) || k);
    const evMissing = lpjSummary.missingEvidenceKeys.map((k) => mapKeyToName.get(k) || k);
    return { statusMissing, evMissing };
  }, [lpjSummary]);

  const dirty =
    lpjDate !== (closingRecord?.realizationDate || '') ||
    narrative !== (closingRecord?.evidenceNote || '');

  return (
    <div
      className={`rounded-3xl border-2 p-5 sm:p-6 shadow-sm space-y-5 print:hidden ${
        lpjSummary.isReadyForOfficialLpj
          ? 'bg-gradient-to-br from-emerald-50 via-white to-teal-50/60 border-emerald-400'
          : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border ${
              lpjSummary.isReadyForOfficialLpj
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-amber-100 text-amber-900 border-amber-200'
            }`}
          >
            {lpjSummary.isReadyForOfficialLpj ? <CheckCircle2 size={13} /> : <Clock size={13} />}
            <span>
              {lpjSummary.isReadyForOfficialLpj
                ? `Seluruh Syarat Lengkap • LPJ ${plan.label} Siap Cetak`
                : `Tahap Akhir: Menuju LPJ ${plan.label}`}
            </span>
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-2">
            Rangkuman Akhir Bulan &amp; Pembuat Dokumen LPJ BOSP
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Merangkum seluruh realisasi anggaran, verifikasi checklist berkas guru, keterangan transaksi, dan
            seluruh foto bukti ke dalam 1 bundel PDF LPJ siap pengesahan.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0 text-center">
          <div className="rounded-2xl bg-white border border-slate-200 px-3 py-2.5">
            <p className="text-[10px] font-bold text-slate-400">Status Lengkap</p>
            <p
              className={`text-sm font-black mt-0.5 ${
                lpjSummary.completedItems === lpjSummary.totalItems ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {lpjSummary.completedItems}/{lpjSummary.totalItems} Pos
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 px-3 py-2.5">
            <p className="text-[10px] font-bold text-slate-400">Bukti Lampiran</p>
            <p
              className={`text-sm font-black mt-0.5 ${
                lpjSummary.itemsWithEvidence === lpjSummary.totalItems ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {lpjSummary.itemsWithEvidence}/{lpjSummary.totalItems} ({lpjSummary.totalEvidenceCount} file)
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 px-3 py-2.5">
            <p className="text-[10px] font-bold text-slate-400">Realisasi</p>
            <p className="text-sm font-black text-emerald-700 mt-0.5">
              {formatRp(lpjSummary.totalRealized)}
            </p>
          </div>
        </div>
      </div>

      {/* Info Kekurangan Sebelum Final */}
      {!lpjSummary.isReadyForOfficialLpj && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 space-y-1.5">
          <p className="font-black text-amber-900">
            Lengkapi syarat berikut agar tombol &ldquo;Download PDF LPJ Resmi&rdquo; aktif:
          </p>
          {missingNames.statusMissing.length > 0 && (
            <p>
              • <b>Belum berstatus &ldquo;Berkas Lengkap&rdquo;:</b> {missingNames.statusMissing.join(', ')}
            </p>
          )}
          {missingNames.evMissing.length > 0 && (
            <p>
              • <b>Belum memiliki lampiran foto/bukti:</b> {missingNames.evMissing.join(', ')}
            </p>
          )}
        </div>
      )}

      {/* Form Narasi Rangkuman Penutup Bulan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 space-y-2">
          <label className="block text-xs font-black text-slate-700">
            Tanggal Pengesahan / Tutup Buku LPJ
          </label>
          <input
            type="date"
            value={lpjDate}
            onChange={(e) => setLpjDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={() => setNarrative(buildAutoLpjNarrative(plan, lpjSummary))}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black transition-all"
          >
            <Sparkles size={14} />
            <span>Rangkum Otomatis dari Data Pos</span>
          </button>
        </div>

        <div className="lg:col-span-8 space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-black text-slate-700">
              Narasi Rangkuman Pelaksanaan &amp; Catatan Verifikasi (Tercetak di Halaman 1 LPJ)
            </label>
            {dirty && (
              <button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  onSaveClosing({
                    realizationDate: lpjDate,
                    evidenceNote: narrative,
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-black"
              >
                <Save size={12} /> Simpan Rangkuman
              </button>
            )}
          </div>
          <textarea
            rows={3}
            value={narrative}
            onChange={(e) => setNarrative(e.target.value)}
            placeholder="Klik 'Rangkum Otomatis dari Data Pos' atau tulis ringkasan pelaksanaan BOSP bulan ini..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Tombol Generate PDF LPJ */}
      <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] font-semibold text-slate-500">
          Output PDF LPJ berisi: <b>Hal 1</b> (Rekap Keuangan &amp; Pengesahan 3 Pihak),{' '}
          <b>Hal 2</b> (Rincian Checklist SPJ &amp; Catatan Guru), dan <b>Lampiran Foto Bukti</b>.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isGenerating}
            onClick={() =>
              onGenerateLpj(true, { realizationDate: lpjDate, evidenceNote: narrative })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black transition-all disabled:opacity-50"
          >
            <FileText size={15} />
            <span>Pratinjau Draft PDF</span>
          </button>

          <button
            type="button"
            disabled={!lpjSummary.isReadyForOfficialLpj || isGenerating}
            onClick={() =>
              onGenerateLpj(false, { realizationDate: lpjDate, evidenceNote: narrative })
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black shadow-lg shadow-emerald-700/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
            <span>Generate &amp; Download PDF LPJ Resmi</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function BosPeriodLpjTab({
  selectedPeriod,
  onSelectPeriod,
  recordsMap,
  savingKey,
  isGenerating,
  onJumpToMonth,
  onSavePeriodMeta,
  onGeneratePeriodLpj,
}) {
  const periodSummary = useMemo(
    () => computeBosPeriodSummary(selectedPeriod, recordsMap),
    [selectedPeriod, recordsMap]
  );
  const { definition: def } = periodSummary;
  const storedMeta = recordsMap[`${def.storageMonth}-${def.storageKey}`] || null;

  const [receiptNo, setReceiptNo] = useState(
    storedMeta?.receiptNo || `01/LPJ-BOSP/SDIIS/${def.id.toUpperCase()}/2027`
  );
  const [signDate, setSignDate] = useState(storedMeta?.realizationDate || '');
  const [closingNote, setClosingNote] = useState(storedMeta?.evidenceNote || '');
  const [includeImages, setIncludeImages] = useState(true);

  useEffect(() => {
    setReceiptNo(storedMeta?.receiptNo || `01/LPJ-BOSP/SDIIS/${def.id.toUpperCase()}/2027`);
    setSignDate(storedMeta?.realizationDate || '');
    setClosingNote(storedMeta?.evidenceNote || '');
  }, [selectedPeriod, def.id, storedMeta?.receiptNo, storedMeta?.realizationDate, storedMeta?.evidenceNote]);

  const isSaving = savingKey === `${def.storageMonth}-${def.storageKey}`;
  const dirty =
    receiptNo !== (storedMeta?.receiptNo || '') ||
    signDate !== (storedMeta?.realizationDate || '') ||
    closingNote !== (storedMeta?.evidenceNote || '');

  return (
    <div className="space-y-5">
      {/* Selector 3 Periode Resmi: Tahap I (1-6), Tahap II (7-12), Full 1 Tahun */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {Object.values(BOS_PERIOD_DEFINITIONS).map((pDef) => {
          const pSum = computeBosPeriodSummary(pDef.id, recordsMap);
          const active = selectedPeriod === pDef.id;
          return (
            <button
              key={pDef.id}
              type="button"
              onClick={() => onSelectPeriod(pDef.id)}
              className={`text-left rounded-3xl p-4 border-2 transition-all space-y-2 ${
                active
                  ? 'bg-emerald-50 border-emerald-600 shadow-md'
                  : 'bg-white border-slate-200 hover:border-emerald-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    active ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {pDef.id === 'tahunan' ? 'FULL 1 TAHUN' : pDef.id.toUpperCase()}
                </span>
                <span
                  className={`text-[11px] font-black ${
                    pSum.isReadyForOfficialLpj ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {pSum.completedMonths}/{pSum.totalMonths} Bulan Siap
                </span>
              </div>
              <h3 className="text-sm font-black text-slate-900">{pDef.shortLabel}</h3>
              <p className="text-[11px] font-semibold text-slate-500">{pDef.monthRangeLabel}</p>
              <div className="pt-1 flex items-center justify-between text-xs font-black">
                <span className="text-emerald-800">{formatRp(pSum.totalBudget)}</span>
                <span className="text-slate-500">{pSum.totalItems} pos</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Ringkasan Keuangan & Kelengkapan Periode */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-xs p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-900">
              <BookOpen size={12} /> Struktur LPJ Resmi (Cover + BAB I s/d BAB V + Lampiran)
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 mt-1.5">
              LPJ Realisasi BOSP Reguler — {def.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gabungan otomatis seluruh data checklist, realisasi keuangan, daftar aset/buku (KIB), dan lampiran
              bukti dari bulan {def.monthRangeLabel}.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0 text-center">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-3 py-2">
              <p className="text-[10px] font-bold text-slate-400">Pagu Periode</p>
              <p className="text-xs sm:text-sm font-black text-slate-900 mt-0.5">
                {formatRp(periodSummary.totalBudget)}
              </p>
            </div>
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3 py-2">
              <p className="text-[10px] font-bold text-emerald-700">Realisasi ({periodSummary.absorptionPct}%)</p>
              <p className="text-xs sm:text-sm font-black text-emerald-800 mt-0.5">
                {formatRp(periodSummary.totalRealized)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-3 py-2">
              <p className="text-[10px] font-bold text-slate-400">Pos Lengkap</p>
              <p className="text-xs sm:text-sm font-black text-slate-900 mt-0.5">
                {periodSummary.completedItems}/{periodSummary.totalItems}
              </p>
            </div>
            <div className="rounded-2xl bg-sky-50 border border-sky-200 px-3 py-2">
              <p className="text-[10px] font-bold text-sky-700">Total Bukti</p>
              <p className="text-xs sm:text-sm font-black text-sky-900 mt-0.5">
                {periodSummary.totalEvidenceCount} Berkas
              </p>
            </div>
          </div>
        </div>

        {/* Matriks Kesiapan Per Bulan dalam Fase/Tahun */}
        <div>
          <p className="text-xs font-black text-slate-700 mb-2">
            Status Kesiapan per Bulan (Klik bulan untuk melengkapi data):
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {periodSummary.monthSummaries.map((ms) => {
              const ready = ms.summary.isReadyForOfficialLpj;
              return (
                <button
                  key={ms.plan.monthNumber}
                  type="button"
                  onClick={() => onJumpToMonth(ms.plan.monthNumber)}
                  className={`text-left rounded-2xl p-3 border transition-all ${
                    ready
                      ? 'bg-emerald-50/70 border-emerald-300 hover:border-emerald-500'
                      : 'bg-amber-50/50 border-amber-200 hover:border-amber-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">{ms.plan.monthName}</span>
                    {ready ? (
                      <CheckCircle2 size={14} className="text-emerald-600" />
                    ) : (
                      <Clock size={14} className="text-amber-600" />
                    )}
                  </div>
                  <p className="text-[11px] font-extrabold text-emerald-700 mt-1">
                    {formatRp(ms.summary.totalRealized)}
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 mt-1">
                    {ms.summary.completedItems}/{ms.summary.totalItems} pos • {ms.summary.totalEvidenceCount} bukti
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pratinjau Rekap 5 Standar Pendidikan & Pengadaan Aset/Buku */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
              BAB II-A • Rekap per Standar Pendidikan
            </h3>
            <div className="space-y-1.5">
              {periodSummary.standarList.map((st) => (
                <div
                  key={st.standar}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0"
                >
                  <span className="font-bold text-slate-700">{st.standar}</span>
                  <span className="font-mono font-bold text-emerald-800">
                    {formatRp(st.realized)} <span className="text-slate-400">/ {formatRp(st.pagu)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
              BAB II-B • Belanja Aset Modal &amp; Buku ({periodSummary.assetAndBookRows.length} Pos)
            </h3>
            {periodSummary.assetAndBookRows.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Tidak ada belanja modal aset/buku di periode ini.</p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {periodSummary.assetAndBookRows.map((a, idx) => (
                  <div
                    key={`${a.monthName}-${idx}`}
                    className="flex items-start justify-between gap-2 text-xs py-1.5 border-b border-slate-100 last:border-0"
                  >
                    <div>
                      <span className="font-black text-amber-800">[{a.monthName}]</span>{' '}
                      <span className="font-semibold text-slate-800">{a.item.uraian}</span>
                    </div>
                    <span className="font-bold text-emerald-700 shrink-0">{formatRp(a.item.jumlah)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Form Detail Resmi & Generate PDF LPJ Struktur Lengkap */}
        <div className="rounded-3xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4 space-y-2.5">
              <div>
                <label className="block text-[11px] font-black text-slate-700 mb-1">
                  Nomor Surat / Dokumen LPJ (Cover)
                </label>
                <input
                  type="text"
                  value={receiptNo}
                  onChange={(e) => setReceiptNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-black text-slate-700 mb-1">
                  Tanggal Pengesahan LPJ (BAB V)
                </label>
                <input
                  type="date"
                  value={signDate}
                  onChange={(e) => setSignDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <label className="flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={includeImages}
                  onChange={(e) => setIncludeImages(e.target.checked)}
                  className="mt-0.5 accent-emerald-700 rounded"
                />
                <span>Sertakan halaman lampiran foto bukti R2 di bagian akhir PDF</span>
              </label>
            </div>

            <div className="md:col-span-8 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-black text-slate-700">
                  Kesimpulan &amp; Evaluasi Pelaksanaan Periode (BAB V)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setClosingNote(buildAutoPeriodNarrative(periodSummary))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-black"
                  >
                    <Sparkles size={12} /> Rangkum Otomatis
                  </button>
                  {dirty && (
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() =>
                        onSavePeriodMeta(def, {
                          receiptNo,
                          realizationDate: signDate,
                          evidenceNote: closingNote,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-800 text-white text-[11px] font-black"
                    >
                      <Save size={12} /> Simpan Info LPJ
                    </button>
                  )}
                </div>
              </div>
              <textarea
                rows={4}
                value={closingNote}
                onChange={(e) => setClosingNote(e.target.value)}
                placeholder="Klik 'Rangkum Otomatis' atau tulis kesimpulan & evaluasi resmi LPJ fase/tahunan..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-[11px] font-semibold text-slate-600">
              Struktur PDF: <b>Sampul Resmi</b> → <b>BAB I</b> (BKU &amp; Rekap Bulanan) → <b>BAB II</b> (Standar &amp;
              Aset KIB) → <b>BAB III</b> (BKU Rinci) → <b>BAB IV</b> (Narasi &amp; Indeks Bukti) → <b>BAB V</b>{' '}
              (Kesimpulan &amp; Pengesahan) → <b>Lampiran</b>.
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() =>
                  onGeneratePeriodLpj(selectedPeriod, {
                    isDraft: true,
                    includeAttachmentImages: includeImages,
                    periodPatch: { receiptNo, realizationDate: signDate, evidenceNote: closingNote },
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-black disabled:opacity-50"
              >
                <FileText size={15} />
                <span>Pratinjau Draft PDF</span>
              </button>

              <button
                type="button"
                disabled={!periodSummary.isReadyForOfficialLpj || isGenerating}
                onClick={() =>
                  onGeneratePeriodLpj(selectedPeriod, {
                    isDraft: false,
                    includeAttachmentImages: includeImages,
                    periodPatch: { receiptNo, realizationDate: signDate, evidenceNote: closingNote },
                  })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-black shadow-lg shadow-emerald-700/20 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
                <span>Download PDF LPJ Resmi</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
