import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as XLSX from 'xlsx';
import {
  Plus, Pencil, Trash2, Eye, ArrowUpCircle, LogOut, Search, Download, Loader2, AlertTriangle, FolderOpen,
  FileSpreadsheet, UploadCloud, CheckCircle2, XCircle, FileDown, RefreshCw, Camera, User, Sparkles, Image as ImageIcon,
  CreditCard, QrCode, Clipboard, Move,
} from 'lucide-react';
import {
  fetchSchoolData, mutateRow, mutateBatch, moveKKFile, formatSheetDate, formatSheetDateDMY,
  describeMutationError, uploadStudentPhoto, deleteUploadedImage, getStudentAttendanceParentToday,
} from '../../services/gsheet';
import { Modal, ModalFooter, ConfirmDialog, Thumb, Field, ToastNotification } from './ModalKit';
import StudentIdCardModal from './StudentIdCardModal';
import PhotoAdjustModal from './PhotoAdjustModal';
import { replacePhotoBackgroundWithRed, loadMediaPipeSelfieSegmentation } from '../../services/photoSegmenter';

// Taksonomi kelas — "Tamat" mengikuti SD 6, dipakai sebagai tab tersendiri untuk siswa yang sudah lulus.
const GRADES = ['TK', 'SD 1', 'SD 2', 'SD 3', 'SD 4', 'SD 5', 'SD 6', 'Tamat'];
const STATUS_OPTIONS = ['Aktif', 'Lulus', 'Pindah', 'Keluar'];
const PENDIDIKAN_OPTIONS = ['SD', 'SMP', 'SMA/SMK', 'D3', 'S1', 'S2', 'S3'];

// Folder Drive arsip foto/scan KK per jenjang — TU upload manual di sini, lalu tempel link filenya ke field foto_kk.
const KK_FOLDER_LINKS = {
  'TK': 'https://drive.google.com/drive/u/3/folders/1DvDAdzVu_z_po-nnRJ0KD0UXZxTJ6m07',
  'SD 1': 'https://drive.google.com/drive/u/3/folders/1-zv7JDHkppTKZZs0DCMiTD71-hgos7vf',
  'SD 2': 'https://drive.google.com/drive/u/3/folders/1aigpGFKtmXSQavmE2dnbvqDDIqmAIsXN',
  'SD 3': 'https://drive.google.com/drive/u/3/folders/1h6bIr52Flx2PoB9GzxYOaU644SgOj8tc',
  'SD 4': 'https://drive.google.com/drive/u/3/folders/1vLfNDjEpTyDwwYeQS0jucrVyY00xweVW',
  'SD 5': 'https://drive.google.com/drive/u/3/folders/1n2SL9wvBUvKjvb0KOiO71_Z-dfE6TQEz',
  'SD 6': 'https://drive.google.com/drive/u/3/folders/1Ckcd77L37gOKUthGez0On1yEihCZMCii',
  'Tamat': 'https://drive.google.com/drive/u/3/folders/1b_n7DGfxnO_nHfIY0elJjk8HL7m9g37r',
};
const kkFolderLinkFor = (kelas) => KK_FOLDER_LINKS[kelas] || null;

// Kelas berikutnya dalam urutan TK→SD1→...→SD6→Tamat. null kalau sudah di tahap akhir / kelas tak dikenal.
const nextGradeOf = (kelas) => {
  const idx = GRADES.indexOf(kelas);
  if (idx === -1 || idx >= GRADES.length - 1) return null;
  return GRADES[idx + 1];
};

// Terima link "share" Drive biasa (.../file/d/FILEID/view) atau lh3.googleusercontent.com -> URL yang bisa dipakai <img>.
const driveThumbUrl = (url) => {
  const s = (url || '').trim();
  if (!s) return '';
  if (s.includes('googleusercontent.com')) return s.includes('=s') ? s.replace(/=s\d+/, '=s200') : s + '=s200';
  if (s.includes('drive.google.com')) {
    const id = s.match(/[-\w]{25,}/);
    if (id) return `https://lh3.googleusercontent.com/u/0/d/${id[0]}=s200`;
  }
  return s;
};

// ---------- Import dari Excel/CSV ----------

// Excel (cellDates:true) kasih objek Date UTC-midnight; teks lain dicoba format YYYY-MM-DD / DD/MM/YYYY / DD-MM-YYYY.
const excelDateToISO = (value) => {
  if (value instanceof Date && !isNaN(value)) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, '0');
    const d = String(value.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(value || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null; // gagal dikenali
};

const normalizeGender = (v) => {
  const s = String(v || '').trim().toLowerCase();
  if (!s) return '';
  if (['l', 'laki-laki', 'laki laki', 'lakilaki', 'pria'].includes(s)) return 'Laki-laki';
  if (['p', 'perempuan', 'wanita'].includes(s)) return 'Perempuan';
  return null;
};

// Nama dibandingkan tanpa peduli huruf besar/kecil & spasi ganda ("Ahmad  Fauzi" = "ahmad fauzi").
const normName = (v) => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();

const normalizeEnum = (v, options) => {
  const s = String(v || '').trim();
  if (!s) return '';
  const found = options.find((o) => o.toLowerCase() === s.toLowerCase());
  return found || null;
};

// ---------- CSV aman untuk Excel (cegah notasi ilmiah pada angka panjang & auto-parse tanggal) ----------

// Kolom "angka panjang" yang harus tetap teks di Excel (NIK/NISN/No.KK jadi 1.27E+15 & hilang digit kalau tidak dipaksa).
const CSV_FORCE_TEXT_FIELDS = new Set([
  'nik_siswa', 'nisn', 'no_kk', 'nik_ayah', 'nik_ibu', 'no_hp_ortu', 'kode_pos', 'tahun_ajaran_masuk',
]);

const csvEscapePlain = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
// ="..." memaksa Excel membaca sel sebagai teks literal, bukan angka/tanggal yang diformat ulang sendiri.
const csvEscapeAsText = (v) => `="${String(v ?? '').replace(/"/g, '""')}"`;

const csvCell = (fieldName, value) => (
  (CSV_FORCE_TEXT_FIELDS.has(fieldName) || fieldName === 'tanggal_lahir') ? csvEscapeAsText(value) : csvEscapePlain(value)
);

// Field data siswa, dikelompokkan per section sesuai isi Kartu Keluarga + kebutuhan sekolah.
const SECTIONS = [
  {
    title: 'Identitas Siswa',
    fields: [
      { name: 'nama_siswa', label: 'Nama Lengkap Siswa', type: 'text', required: true, placeholder: 'Wajib diisi (minimal 1 karakter)' },
      { name: 'nik_siswa', label: 'NIK Siswa', type: 'text', numeric: true, maxLength: 16, placeholder: '16 digit angka (boleh kosong)' },
      { name: 'nisn', label: 'NISN', type: 'text', numeric: true, maxLength: 10, placeholder: '10 digit angka (boleh kosong)', companion: 'nis' },
      { name: 'nis', label: 'Nomor Induk Sekolah (NIS)', type: 'text', numeric: true, maxLength: 6, required: true, placeholder: 'Wajib 6 digit unik (Primary Key ID Card)', isCompanion: true },
      { name: 'jenis_kelamin', label: 'Jenis Kelamin', type: 'select', options: ['Laki-laki', 'Perempuan'] },
      { name: 'tempat_lahir', label: 'Tempat Lahir', type: 'text' },
      { name: 'tanggal_lahir', label: 'Tanggal Lahir', type: 'date' },
      { name: 'agama', label: 'Agama', type: 'text', locked: true, lockedValue: 'Islam' },
      { name: 'anak_ke', label: 'Anak ke-', type: 'text' },
    ],
  },
  {
    title: 'Alamat (sesuai KK)',
    fields: [
      { name: 'no_kk', label: 'No. Kartu Keluarga', type: 'text', numeric: true, maxLength: 16, placeholder: '16 digit angka (boleh kosong)' },
      { name: 'alamat', label: 'Alamat / Dusun', type: 'text' },
      { name: 'kelurahan', label: 'Desa/Kelurahan', type: 'text' },
      { name: 'kecamatan', label: 'Kecamatan', type: 'text' },
      { name: 'kabupaten', label: 'Kabupaten/Kota', type: 'text' },
      { name: 'provinsi', label: 'Provinsi', type: 'text' },
      { name: 'kode_pos', label: 'Kode Pos', type: 'text' },
    ],
  },
  {
    title: 'Data Orang Tua / Wali',
    fields: [
      { name: 'nama_ayah', label: 'Nama Ayah', type: 'text' },
      { name: 'nik_ayah', label: 'NIK Ayah', type: 'text', numeric: true, maxLength: 16, placeholder: '16 digit angka (boleh kosong)' },
      { name: 'pekerjaan_ayah', label: 'Pekerjaan Ayah', type: 'text' },
      { name: 'pendidikan_ayah', label: 'Pendidikan Ayah', type: 'select', allowCustom: true, options: PENDIDIKAN_OPTIONS },
      { name: 'nama_ibu', label: 'Nama Ibu', type: 'text' },
      { name: 'nik_ibu', label: 'NIK Ibu', type: 'text', numeric: true, maxLength: 16, placeholder: '16 digit angka (boleh kosong)' },
      { name: 'pekerjaan_ibu', label: 'Pekerjaan Ibu', type: 'text' },
      { name: 'pendidikan_ibu', label: 'Pendidikan Ibu', type: 'select', allowCustom: true, options: PENDIDIKAN_OPTIONS },
      { name: 'no_hp_ortu', label: 'No. HP/WA Orang Tua', type: 'text', placeholder: 'No. HP/WA (boleh kosong)' },
      { name: 'nama_wali', label: 'Nama Wali (opsional)', type: 'text' },
      { name: 'pekerjaan_wali', label: 'Pekerjaan Wali (opsional)', type: 'text' },
      { name: 'alamat_wali', label: 'Alamat Wali (opsional)', type: 'text' },
    ],
  },
  {
    title: 'Data Sekolah',
    fields: [
      { name: 'kelas', label: 'Kelas/Jenjang', type: 'select', allowCustom: true, options: GRADES },
      { name: 'tahun_ajaran_masuk', label: 'Tahun Ajaran Masuk', type: 'text', placeholder: 'mis. 2026/2027' },
      { name: 'pendidikan_sebelumnya', label: 'Pendidikan Sebelumnya (opsional)', type: 'text', placeholder: 'mis. TK Qur\'an Imam Syafi\'i' },
      { name: 'status', label: 'Status', type: 'select', options: STATUS_OPTIONS },
    ],
  },
  {
    title: 'Dokumen & Foto',
    fields: [
      { name: 'foto_siswa', label: 'Pas Foto Siswa (3:4)', type: 'student_photo' },
      { name: 'foto_kk', label: 'Link File Foto/Scan KK (opsional)', type: 'text', placeholder: 'Link file-nya, bukan link folder — ambil dari dalam folder di bawah' },
    ],
  },
];
const ALL_FIELDS = SECTIONS.flatMap((s) => s.fields);
const emptyForm = () => ({
  ...Object.fromEntries(ALL_FIELDS.map((f) => [f.name, ''])),
  agama: 'Islam',
  status: 'Aktif',
});

// Validasi format nomor identitas — TIDAK wajib diisi, tapi kalau diisi harus sesuai:
// NIS = 6 digit, NISN = 10 digit, NIK & No. KK = 16 digit. Kosong = lolos.
const FORMAT_RULES = {
  nisn: { regex: /^\d{10}$/, message: 'NISN harus tepat 10 angka (atau kosongkan)' },
  nis: { regex: /^\d{6}$/, message: 'NIS wajib tepat 6 angka unik (contoh: 260001)' },
  nik_siswa: { regex: /^\d{16}$/, message: 'NIK Siswa harus tepat 16 angka (atau kosongkan)' },
  no_kk: { regex: /^\d{16}$/, message: 'No. Kartu Keluarga harus tepat 16 angka (atau kosongkan)' },
  nik_ayah: { regex: /^\d{16}$/, message: 'NIK Ayah harus tepat 16 angka (atau kosongkan)' },
  nik_ibu: { regex: /^\d{16}$/, message: 'NIK Ibu harus tepat 16 angka (atau kosongkan)' },
  no_hp_ortu: { regex: /^[0-9+() -]{9,18}$/, message: 'No. HP/WA Orang Tua tidak valid (9–15 angka, atau kosongkan)' },
};

const suggestNextNis = (existingStudents = []) => {
  let maxNum = 260000;
  for (const s of existingStudents) {
    const raw = String(s?.nis || '').trim();
    if (/^\d{6}$/.test(raw)) {
      const n = Number(raw);
      if (n > maxNum) maxNum = n;
    }
  }
  return String(maxNum + 1).padStart(6, '0').slice(-6);
};

const validateStudentForm = (form, existingStudents = [], currentId = null) => {
  // 1. Nama siswa & NIS wajib diisi
  const nama = String(form?.nama_siswa || '').trim();
  if (!nama) {
    return 'Nama Lengkap Siswa wajib diisi (minimal 1 karakter)';
  }

  const nisVal = String(form?.nis || '').trim();
  if (!nisVal) {
    return 'Nomor Induk Sekolah (NIS) wajib diisi (6 digit angka unik)';
  }

  // 2. Validasi format nomor identitas / NISN / NIS
  for (const [name, rule] of Object.entries(FORMAT_RULES)) {
    const v = String(form?.[name] || '').trim();
    if (v && !rule.regex.test(v)) return rule.message;
  }

  // 3. Penjagaan NIS unik (Primary Business Key)
  const dupNis = (existingStudents || []).find(
    (s) => String(s.id) !== String(currentId) && String(s.nis || '').trim() === nisVal
  );
  if (dupNis) {
    return `NIS ${nisVal} sudah terdaftar atas nama ${dupNis.nama_siswa || 'siswa lain'} (${dupNis.kelas || '-'})`;
  }

  // 4. Validasi tanggal lahir jika diisi
  if (form?.tanggal_lahir) {
    const dStr = String(form.tanggal_lahir).trim();
    if (dStr && isNaN(Date.parse(dStr))) {
      return 'Format Tanggal Lahir tidak valid';
    }
  }

  return null;
};

// Kolom yang dipakai untuk import massal — semua field kecuali foto_kk/foto_siswa (upload) & agama (dikunci ke Islam).
const IMPORT_FIELDS = ALL_FIELDS.filter((f) => f.name !== 'foto_kk' && f.name !== 'foto_siswa' && f.name !== 'agama');
const IMPORT_REQUIRED = IMPORT_FIELDS.filter((f) => f.required);

// Baris contoh di template — nama sengaja ditandai jelas biar tidak ke-import diam-diam kalau lupa dihapus/diganti.
const IMPORT_SAMPLE = {
  nama_siswa: 'Ahmad Fauzi (CONTOH - HAPUS BARIS INI)',
  nik_siswa: '1271051705180001',
  nisn: '0123456789',
  nis: '260001',
  jenis_kelamin: 'Laki-laki',
  tempat_lahir: 'Medan',
  tanggal_lahir: '2018-05-17',
  agama: 'Islam',
  anak_ke: '1',
  no_kk: '1271050101200001',
  alamat: 'Jl. Contoh No. 12',
  kelurahan: 'Tanjung Rejo',
  kecamatan: 'Percut Sei Tuan',
  kabupaten: 'Deli Serdang',
  provinsi: 'Sumatera Utara',
  kode_pos: '20371',
  nama_ayah: 'Budi Santoso',
  nik_ayah: '1271050101198001',
  pekerjaan_ayah: 'Wiraswasta',
  pendidikan_ayah: 'SMA/SMK',
  nama_ibu: 'Siti Aminah',
  nik_ibu: '1271050101198501',
  pekerjaan_ibu: 'Ibu Rumah Tangga',
  pendidikan_ibu: 'SMA/SMK',
  no_hp_ortu: '081234567890',
  kelas: 'SD 1',
  tahun_ajaran_masuk: '2026/2027',
  status: 'Aktif',
};

export default function TeacherStudents() {
  const [items, setItems] = useState(null); // null = loading
  const [query, setQuery] = useState('');
  const [activeGrade, setActiveGrade] = useState(() => localStorage.getItem('last_active_grade_students') || 'SD 1');

  const changeActiveGrade = (grade) => {
    setActiveGrade(grade);
    try { localStorage.setItem('last_active_grade_students', grade); } catch {}
  };
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [editing, setEditing] = useState(null); // {form, id|null}
  const [previewing, setPreviewing] = useState(null); // item yang di-preview (read-only)
  const [previewAttendance, setPreviewAttendance] = useState(null);

  useEffect(() => {
    if (previewing?.id) {
      getStudentAttendanceParentToday(previewing.id)
        .then((res) => {
          if (res && res.success) setPreviewAttendance(res.attendance || null);
        })
        .catch(() => setPreviewAttendance(null));
    } else {
      setPreviewAttendance(null);
    }
  }, [previewing]);
  const [expanded, setExpanded] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [confirmingPromote, setConfirmingPromote] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ show: false, message: '', type: 'success', title: '' });

  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [isPhotoDragOver, setIsPhotoDragOver] = useState(false);
  const [autoRedOnUpload, setAutoRedOnUpload] = useState(true);
  const [isChangingSingleBg, setIsChangingSingleBg] = useState(false);
  const [photoAdjustOpen, setPhotoAdjustOpen] = useState(false);

  // ---- Batch Latar Merah Pas Foto AI State ----
  const [batchAutoRedOpen, setBatchAutoRedOpen] = useState(false);
  const [batchScope, setBatchScope] = useState('all'); // 'all' | 'TK' | 'SD 1' | 'SD 2' | ...
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0, studentName: '', successCount: 0, failCount: 0 });
  const batchCancelledRef = React.useRef(false);

  const showToast = useCallback((message, type = 'success', title = '') => {
    setToast({ show: true, message, type, title });
  }, []);

  const handleStudentPhotoUpload = useCallback(async (file, forceAutoRed = null) => {
    if (!file) return;
    setPhotoUploading(true);
    setPhotoError('');
    try {
      const shouldUseAutoRed = forceAutoRed !== null ? forceAutoRed : autoRedOnUpload;
      const res = await uploadStudentPhoto(file, { autoRed: shouldUseAutoRed });
      if (res.success && res.url) {
        setEditing((prev) => {
          if (!prev) return prev;
          const oldUrl = prev.form?.foto_siswa;
          if (oldUrl && oldUrl.includes('/uploads/img-') && oldUrl !== res.url) {
            deleteUploadedImage(oldUrl).catch(console.warn);
          }
          return {
            ...prev,
            form: { ...prev.form, foto_siswa: res.url },
          };
        });
        showToast(
          shouldUseAutoRed
            ? 'Pas foto diproses AI (latar merah resmi) & tersimpan!'
            : 'Pas foto siswa berhasil diproses (WebP 3:4) & diunggah!',
          'success',
          'Pas Foto Siswa'
        );
      } else {
        setPhotoError(res.error || 'Gagal mengunggah foto.');
      }
    } catch (err) {
      setPhotoError(err.message || 'Gagal memproses foto.');
    } finally {
      setPhotoUploading(false);
    }
  }, [autoRedOnUpload, showToast]);

  const handleSinglePhotoChangeToRed = async () => {
    const currentPhoto = editing?.form?.foto_siswa;
    if (!currentPhoto) return;
    setIsChangingSingleBg(true);
    setPhotoError('');
    try {
      showToast('Sedang memotong dan mengubah latar belakang foto ke merah studio (AI)...', 'info', 'Proses AI');
      const redFile = await replacePhotoBackgroundWithRed(currentPhoto, { strict: true });
      const res = await uploadStudentPhoto(redFile, { autoRed: false });
      if (res.success && res.url) {
        setEditing((prev) => {
          if (!prev) return prev;
          const oldUrl = prev.form?.foto_siswa;
          if (oldUrl && oldUrl.includes('/uploads/img-') && oldUrl !== res.url) {
            deleteUploadedImage(oldUrl).catch(console.warn);
          }
          return {
            ...prev,
            form: { ...prev.form, foto_siswa: res.url },
          };
        });
        showToast('Latar belakang foto berhasil diubah ke merah resmi!', 'success', 'Selesai');
      } else {
        setPhotoError(res.error || 'Gagal mengunggah foto hasil AI.');
      }
    } catch (err) {
      setPhotoError(err.message || 'Gagal memproses latar belakang foto.');
    } finally {
      setIsChangingSingleBg(false);
    }
  };

  // Listener Paste Global Keyboard (Ctrl + V) saat modal Tambah/Edit Siswa terbuka
  useEffect(() => {
    if (!editing) return;

    const handleWindowPaste = (e) => {
      const clipboardData = e.clipboardData || window.clipboardData;
      if (!clipboardData || !clipboardData.items) return;

      const items = Array.from(clipboardData.items);
      const imageItem = items.find((item) => item.type && item.type.startsWith('image/'));

      if (imageItem) {
        // Cegah teks/string binary masuk ke input yang sedang aktif
        e.preventDefault();
        const file = imageItem.getAsFile();
        if (file) {
          showToast('Gambar screenshot terdeteksi dari clipboard, memproses pas foto 3:4...', 'info', 'Paste Gambar (Ctrl+V)');
          handleStudentPhotoUpload(file);
        }
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => {
      window.removeEventListener('paste', handleWindowPaste);
    };
  }, [editing, handleStudentPhotoUpload, showToast]);

  const handleStudentPhotoDelete = async () => {
    const currentPhoto = editing?.form?.foto_siswa;
    if (!currentPhoto) return;
    if (window.confirm('Hapus pas foto siswa ini? File di penyimpanan R2 akan dibersihkan.')) {
      if (currentPhoto.includes('/uploads/img-')) {
        deleteUploadedImage(currentPhoto).catch(console.warn);
      }
      setEditing((prev) => ({
        ...prev,
        form: { ...prev.form, foto_siswa: '' },
      }));
      showToast('Pas foto siswa telah dihapus.', 'info', 'Foto Dihapus');
    }
  };

  // ---- ID Card Generator State ----
  const [idCardModalOpen, setIdCardModalOpen] = useState(false);
  const [idCardStudent, setIdCardStudent] = useState(null);

  // ---- Mode edit di halaman list: Edit-field & Hapus ditahan sampai Simpan; Naik Kelas & Pindah langsung jalan ----
  const [listEditMode, setListEditMode] = useState(false);
  const [checkedIds, setCheckedIds] = useState([]); // dicentang, kandidat Naik Kelas / Pindah
  const [stagedEdits, setStagedEdits] = useState({}); // { [id]: {...field yang diubah, _v: versi saat mulai diedit} }
  const [stagedDeleteIds, setStagedDeleteIds] = useState([]);
  const [confirmingListSave, setConfirmingListSave] = useState(false);
  const [confirmingListCancel, setConfirmingListCancel] = useState(false);
  const [listSaving, setListSaving] = useState(false);
  const [confirmingBulkPromote, setConfirmingBulkPromote] = useState(false);
  const [confirmingBulkPindah, setConfirmingBulkPindah] = useState(false);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  // ---- Import Excel/CSV ----
  const [importOpen, setImportOpen] = useState(false);
  const [importStep, setImportStep] = useState('upload'); // upload | preview | result
  const [importFileError, setImportFileError] = useState('');
  const [importRows, setImportRows] = useState([]); // {_key, rowNum, mapped, errors[]}
  const [importDragOver, setImportDragOver] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResults, setImportResults] = useState([]); // {nama, success, error}

  // ---- Export CSV: filter kelas/status/kolom sebelum download ----
  const [exportOpen, setExportOpen] = useState(false);
  const [exportExpanded, setExportExpanded] = useState(false);
  const [exportGrades, setExportGrades] = useState(() => [...GRADES]);
  const [exportStatuses, setExportStatuses] = useState(() => [...STATUS_OPTIONS]);
  const [exportFields, setExportFields] = useState(() => ALL_FIELDS.map((f) => f.name));

  const [isRefreshing, setIsRefreshing] = useState(false);
  const load = async () => {
    setIsRefreshing(true);
    try {
      const d = await fetchSchoolData();
      setItems((d && d.Students) || []);
    } finally {
      setIsRefreshing(false);
    }
  };
  useEffect(() => { load(); }, []);

  // Update state lokal langsung dari hasil mutateRow, tanpa reload seluruh spreadsheet (jauh lebih cepat).
  // Selalu ikut simpan updatedAt baru dari server, supaya edit berikutnya membawa versi yang benar.
  const patchItemLocal = (id, fields) => setItems((prev) => (prev || []).map((s) => (String(s.id) === String(id) ? { ...s, ...fields } : s)));
  const versionOf = (id) => {
    const it = (items || []).find((s) => String(s.id) === String(id));
    return it ? (it.updatedAt ?? null) : undefined;
  };
  const removeItemLocal = (id) => setItems((prev) => (prev || []).filter((s) => String(s.id) !== String(id)));
  const addItemLocal = (item) => setItems((prev) => [...(prev || []), item]);

  // Eksekusi Batch AI: Memproses dan mengganti latar belakang semua foto siswa menjadi merah pas foto
  const handleStartBatchAutoRed = async () => {
    const targetStudents = (items || []).filter((s) => {
      const hasPhoto = s.foto_siswa && typeof s.foto_siswa === 'string' && s.foto_siswa.trim().length > 0;
      if (!hasPhoto) return false;
      if (batchScope === 'all') return true;
      return s.kelas === batchScope;
    });

    if (targetStudents.length === 0) {
      showToast(
        batchScope === 'all'
          ? 'Tidak ada siswa yang memiliki foto di sistem.'
          : `Tidak ada siswa di kelas ${batchScope} yang memiliki foto.`,
        'warning',
        'Foto Tidak Ditemukan'
      );
      return;
    }

    batchCancelledRef.current = false;
    setBatchRunning(true);
    setBatchProgress({
      current: 0,
      total: targetStudents.length,
      studentName: 'Menyiapkan modul AI...',
      successCount: 0,
      failCount: 0,
    });

    // Pemanasan (Warm-up) modul AI MediaPipe sebelum loop agar siswa pertama langsung berhasil
    try {
      await loadMediaPipeSelfieSegmentation();
    } catch (e) {
      console.warn('MediaPipe preheat notice:', e);
    }

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < targetStudents.length; i++) {
      if (batchCancelledRef.current) break;
      const student = targetStudents[i];
      setBatchProgress((prev) => ({
        ...prev,
        current: i + 1,
        studentName: student.nama_siswa || `ID ${student.id}`,
      }));

      try {
        // 1. Ekstrak siluet AI & beri latar merah (strict: true agar jika gagal tidak menimpa foto asli)
        const redFile = await replacePhotoBackgroundWithRed(student.foto_siswa, {
          filename: `foto-${student.id || i}.webp`,
          strict: true,
        });

        // 2. Upload file WebP baru ke Cloudflare R2
        const uploadRes = await uploadStudentPhoto(redFile, { autoRed: false });
        if (uploadRes.success && uploadRes.url) {
          const oldUrl = student.foto_siswa;

          // 3. Simpan perubahan URL foto ke database Cloudflare D1
          const updateRes = await mutateRow({
            action: 'update',
            sheetName: 'Students',
            id: student.id,
            expectedUpdatedAt: student.updatedAt ?? versionOf(student.id) ?? null,
            row: { foto_siswa: uploadRes.url },
          });

          if (updateRes.success) {
            patchItemLocal(student.id, { foto_siswa: uploadRes.url, updatedAt: updateRes.updatedAt });
            if (oldUrl && oldUrl.includes('/uploads/img-') && oldUrl !== uploadRes.url) {
              deleteUploadedImage(oldUrl).catch(console.warn);
            }
            successCount++;
          } else {
            failCount++;
          }
        } else {
          failCount++;
        }
      } catch (err) {
        console.warn(`Gagal proses latar merah siswa ${student.nama_siswa}:`, err);
        failCount++;
      }

      setBatchProgress((prev) => ({
        ...prev,
        successCount,
        failCount,
      }));

      // Jeda kooperatif 120ms agar event loop browser & GPU memory bisa merender UI dan memproses koneksi gambar lain tanpa lag
      await new Promise((resolve) => setTimeout(resolve, 120));
    }

    setBatchRunning(false);
    if (!batchCancelledRef.current) {
      showToast(
        `Berhasil memproses ${successCount} foto siswa menjadi latar merah pas foto resmi!${failCount > 0 ? ` (${failCount} gagal)` : ''}`,
        'success',
        'Batch Latar Merah Selesai'
      );
    } else {
      showToast('Proses batch dihentikan oleh pengguna.', 'info', 'Dibatalkan');
    }
  };

  const hasStagedChanges = Object.keys(stagedEdits).length > 0 || stagedDeleteIds.length > 0;

  const handleRefresh = async () => {
    if (hasStagedChanges) {
      const confirmDiscard = window.confirm(
        'Ada perubahan draf data siswa yang belum Anda simpan ke server. Jika menyegarkan data sekarang, draf tersebut akan dibatalkan. Lanjutkan muat ulang data dari server?'
      );
      if (!confirmDiscard) return;
      setStagedEdits({});
      setStagedDeleteIds([]);
      setCheckedIds([]);
      setListEditMode(false);
    }
    await load();
    setToast({ show: true, message: 'Data siswa berhasil disinkronkan dari server.', type: 'success', title: 'Sinkronisasi' });
  };

  // Peringatan browser kalau tab ditutup/refresh saat masih ada perubahan yang belum diklik "Simpan".
  useEffect(() => {
    if (!listEditMode || !hasStagedChanges) return;
    const handler = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [listEditMode, hasStagedChanges]);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    return items.filter((s) => {
      if (s.kelas !== activeGrade) return false;
      if (filterStatus !== 'Semua' && (s.status || 'Aktif') !== filterStatus) return false;
      if (!q) return true;
      return [s.nama_siswa, s.nik_siswa, s.nisn, s.nis, s.no_kk, s.nama_ayah, s.nama_ibu, s.nama_wali]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [items, query, activeGrade, filterStatus]);

  const exportMatchedItems = useMemo(() => {
    if (!items) return [];
    return items.filter((s) => exportGrades.includes(s.kelas) && exportStatuses.includes(s.status || 'Aktif'));
  }, [items, exportGrades, exportStatuses]);

  const toggleValue = (setter, value) => setter((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));

  const openAdd = () => {
    setError('');
    setExpanded(false);
    setEditing({ id: null, form: { ...emptyForm(), kelas: activeGrade, nis: suggestNextNis(items || []) } });
  };
  const openEdit = (item) => {
    setError('');
    setExpanded(false);
    const merged = stagedEdits[item.id] ? { ...item, ...stagedEdits[item.id] } : item;
    const form = {};
    ALL_FIELDS.forEach((f) => {
      let v = merged[f.name];
      if (f.name === 'tanggal_lahir' && v) v = formatSheetDate(v); // ISO datetime -> YYYY-MM-DD supaya <input type="date"> terisi benar
      form[f.name] = v != null ? String(v) : '';
    });
    form.agama = 'Islam'; // dikunci, tidak ikut nilai lama seandainya pernah beda
    setEditing({ id: item.id, form });
  };
  const closeEditing = () => { setConfirmingCancel(false); setEditing(null); };

  const handlePromote = async () => {
    const next = nextGradeOf(editing.form.kelas);
    if (!next) return;
    setPromoting(true);
    setError('');
    const row = { kelas: next };
    if (next === 'Tamat') row.status = 'Lulus';
    const res = await mutateRow({ action: 'update', sheetName: 'Students', id: editing.id, expectedUpdatedAt: versionOf(editing.id), row });
    if (!res.success) {
      setPromoting(false);
      setConfirmingPromote(false);
      if (res.conflict || res.notFound) {
        // Guru lain lebih dulu mengubah/menghapus siswa ini -> tampilkan data terbaru.
        setEditing(null);
        await load();
        showToast(describeMutationError(res), 'warning', 'Pemberitahuan');
        return;
      }
      setError('Gagal memindahkan tahap: ' + describeMutationError(res));
      return;
    }
    const fotoUrl = (editing.form.foto_kk || '').trim();
    let photoWarning = '';
    if (fotoUrl) {
      const moveRes = await moveKKFile({ fotoKkUrl: fotoUrl, targetKelas: next });
      if (!moveRes.success) {
        photoWarning = `Kelas berhasil diubah ke ${next}, tapi foto KK gagal dipindah otomatis (${moveRes.error || 'tidak diketahui'}). Silakan pindahkan manual di Drive.`;
      }
    }
    patchItemLocal(editing.id, { ...row, updatedAt: res.updatedAt });
    setPromoting(false);
    setConfirmingPromote(false);
    setEditing(null);
    if (photoWarning) {
      showToast(photoWarning, 'warning', 'Perhatian Foto KK');
    } else {
      showToast(`Siswa berhasil dipindahkan ke tahap ${next}.`, 'success', 'Berhasil');
    }
  };

  const handleSave = async () => {
    setError('');
    const ensuredGrade = String(editing.form?.kelas || '').trim() || activeGrade || 'SD 1';
    const ensuredStatus = String(editing.form?.status || '').trim() || 'Aktif';
    const formWithDefaults = {
      ...editing.form,
      kelas: ensuredGrade,
      status: ensuredStatus,
      agama: 'Islam',
    };
    const err = validateStudentForm(formWithDefaults, items || [], editing.id);
    if (err) { setError(err); return; }
    const formToSave = formWithDefaults; // dikunci, apa pun yang terjadi di form
    // Tambah siswa baru: langsung tersimpan ke D1
    if (!editing.id) {
      const dup = (items || []).find((s) => normName(s.nama_siswa) === normName(formToSave.nama_siswa));
      if (dup) { setError(`Nama siswa sudah terdaftar di data siswa (kelas ${dup.kelas || '-'})`); return; }
      setSaving(true);
      const res = await mutateRow({ action: 'add', sheetName: 'Students', row: formToSave });
      setSaving(false);
      if (!res.success) { setError('Gagal menyimpan: ' + describeMutationError(res)); return; }
      addItemLocal({ ...formToSave, id: res.id, updatedAt: res.updatedAt });
      setEditing(null);
      showToast(`Data siswa "${formToSave.nama_siswa}" berhasil ditambahkan!`, 'success', 'Berhasil');
      return;
    }

    // Edit siswa lama: LANGSUNG simpan permanen ke Cloudflare D1 (bukan cuma staged di memori)
    setSaving(true);
    const res = await mutateRow({
      action: 'update',
      sheetName: 'Students',
      id: editing.id,
      expectedUpdatedAt: versionOf(editing.id),
      row: formToSave,
    });
    setSaving(false);

    if (!res.success) {
      if (res.conflict || res.notFound) {
        setEditing(null);
        await load();
        showToast(describeMutationError(res), 'warning', 'Pemberitahuan');
        return;
      }
      setError('Gagal menyimpan: ' + describeMutationError(res));
      return;
    }

    // Pindahkan foto KK otomatis jika jenjang kelas berubah
    const oldItem = (items || []).find((s) => String(s.id) === String(editing.id));
    if (oldItem && oldItem.kelas !== formToSave.kelas && (formToSave.foto_kk || '').trim()) {
      moveKKFile({ fotoKkUrl: formToSave.foto_kk.trim(), targetKelas: formToSave.kelas }).catch(console.warn);
    }

    patchItemLocal(editing.id, { ...formToSave, updatedAt: res.updatedAt });
    // Hapus dari stagedEdits jika sempat ada draf lama
    setStagedEdits((prev) => {
      if (!prev[editing.id]) return prev;
      const copy = { ...prev };
      delete copy[editing.id];
      return copy;
    });
    setEditing(null);
    showToast(`Data & pas foto "${formToSave.nama_siswa}" berhasil disimpan ke server!`, 'success', 'Tersimpan');
  };

  // ---- Checkbox + aksi massal (langsung jalan, tidak nunggu Simpan) ----
  const toggleChecked = (id) => setCheckedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));

  // Jalankan 1 perubahan kelas/status per id terpilih + pindahkan foto KK kalau ada. Dipakai Naik Kelas & Pindah.
  const runBulkKelasChange = async (computeRow, labelSuffix) => {
    setBulkProcessing(true);
    const results = [];
    for (const id of checkedIds) {
      const item = items.find((s) => s.id === id);
      if (!item) continue;
      const row = computeRow(item);
      if (!row) continue;
      const res = await mutateRow({ action: 'update', sheetName: 'Students', id, expectedUpdatedAt: item.updatedAt ?? null, row });
      results.push({ label: `${item.nama_siswa || id} ${labelSuffix(row)}`, success: res.success, error: res.success ? undefined : describeMutationError(res), stale: !!(res.conflict || res.notFound) });
      if (res.success) {
        patchItemLocal(id, { ...row, updatedAt: res.updatedAt });
        const fotoUrl = (item.foto_kk || '').trim();
        if (fotoUrl) {
          const moveRes = await moveKKFile({ fotoKkUrl: fotoUrl, targetKelas: row.kelas });
          if (!moveRes.success) results.push({ label: `Pindah foto KK: ${item.nama_siswa || id}`, success: false, error: moveRes.error });
        }
      }
    }
    setBulkProcessing(false);
    setCheckedIds([]);
    if (results.some((r) => r.stale)) await load(); // ada yang diubah guru lain -> tampilkan versi terbaru
    const failed = results.filter((r) => !r.success);
    if (failed.length) {
      showToast(`${results.length - failed.length} berhasil, ${failed.length} gagal: ` + failed.map((f) => `${f.label} (${f.error || 'gagal'})`).join(', '), 'warning', 'Hasil Proses');
    } else {
      showToast(`${results.length} siswa berhasil diperbarui.`, 'success', 'Selesai');
    }
  };

  const handleBulkPromote = async () => {
    setConfirmingBulkPromote(false);
    await runBulkKelasChange(
      (item) => { const next = nextGradeOf(item.kelas); if (!next) return null; return next === 'Tamat' ? { kelas: next, status: 'Lulus' } : { kelas: next }; },
      (row) => `→ ${row.kelas}`
    );
  };

  const handleBulkPindah = async () => {
    setConfirmingBulkPindah(false);
    await runBulkKelasChange(() => ({ kelas: 'Tamat', status: 'Pindah' }), () => '→ Tamat (Pindah)');
  };

  const stageDelete = (item) => setStagedDeleteIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
  const undoStagedDelete = (id) => setStagedDeleteIds((prev) => prev.filter((v) => v !== id));

  const enterListEditMode = () => { setListEditMode(true); setCheckedIds([]); };

  const handleListCancelClick = () => {
    if (hasStagedChanges) setConfirmingListCancel(true);
    else setListEditMode(false);
  };
  const confirmListCancel = () => {
    setStagedEdits({}); setStagedDeleteIds([]); setCheckedIds([]);
    setListEditMode(false); setConfirmingListCancel(false);
  };

  const handleListSaveClick = () => {
    if (hasStagedChanges) setConfirmingListSave(true);
    else setListEditMode(false);
  };

  const commitListChanges = async () => {
    setConfirmingListSave(false);
    // Validasi keunikan NIS sebelum menyimpan edit massal
    const nisOwnerMap = new Map();
    for (const s of items || []) {
      if (stagedDeleteIds.some((d) => String(d) === String(s.id))) continue;
      const merged = stagedEdits[s.id] ? { ...s, ...stagedEdits[s.id] } : s;
      const nisVal = String(merged.nis || '').trim();
      if (!nisVal) {
        if (stagedEdits[s.id] && Object.prototype.hasOwnProperty.call(stagedEdits[s.id], 'nis')) {
          showToast(`NIS siswa "${merged.nama_siswa || s.id}" wajib diisi 6 digit angka.`, 'warning', 'Validasi NIS');
          return;
        }
        continue;
      }
      if (!FORMAT_RULES.nis.regex.test(nisVal)) {
        showToast(`NIS "${nisVal}" (${merged.nama_siswa || s.id}) harus tepat 6 angka.`, 'warning', 'Validasi NIS');
        return;
      }
      if (nisOwnerMap.has(nisVal)) {
        showToast(`NIS ${nisVal} ganda antara "${nisOwnerMap.get(nisVal)}" dan "${merged.nama_siswa || s.id}".`, 'warning', 'NIS Duplikat');
        return;
      }
      nisOwnerMap.set(nisVal, merged.nama_siswa || s.id);
    }

    setListSaving(true);
    const results = [];

    for (const id of stagedDeleteIds) {
      const item = items.find((s) => String(s.id) === String(id));
      const res = await mutateRow({ action: 'delete', sheetName: 'Students', id, expectedUpdatedAt: item ? (item.updatedAt ?? null) : undefined });
      results.push({ label: `Hapus: ${item?.nama_siswa || id}`, success: res.success, error: res.success ? undefined : describeMutationError(res), stale: !!res.conflict });
      if (res.success) removeItemLocal(id);
    }

    for (const [id, staged] of Object.entries(stagedEdits)) {
      if (stagedDeleteIds.some((d) => String(d) === String(id))) continue; // sudah dihapus, lewati edit-nya
      const { _v, ...fields } = staged;
      const item = items.find((s) => String(s.id) === String(id));
      const res = await mutateRow({ action: 'update', sheetName: 'Students', id, expectedUpdatedAt: _v, row: fields });
      results.push({ label: `Edit: ${fields.nama_siswa || item?.nama_siswa || id}`, success: res.success, error: res.success ? undefined : describeMutationError(res), stale: !!(res.conflict || res.notFound) });
      if (res.success) patchItemLocal(id, { ...fields, updatedAt: res.updatedAt });
    }

    setListSaving(false);
    setStagedEdits({}); setStagedDeleteIds([]);
    setListEditMode(false);
    if (results.some((r) => r.stale)) await load(); // ada yang diubah guru lain -> tampilkan versi terbaru

    const failed = results.filter((r) => !r.success);
    if (failed.length) {
      showToast(`${results.length - failed.length} berhasil, ${failed.length} gagal: ` + failed.map((f) => `${f.label} (${f.error || 'gagal'})`).join(', '), 'warning', 'Hasil Proses');
    } else {
      showToast(`${results.length} siswa berhasil diperbarui.`, 'success', 'Selesai');
    }
  };

  const handleExportConfirm = () => {
    const cols = ALL_FIELDS.filter((f) => exportFields.includes(f.name));
    const cellValue = (row, f) => (f.name === 'tanggal_lahir' ? formatSheetDateDMY(row[f.name]) : row[f.name]);
    const lines = [
      cols.map((f) => csvEscapePlain(f.label)).join(','),
      ...exportMatchedItems.map((row) => cols.map((f) => csvCell(f.name, cellValue(row, f))).join(',')),
    ];
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `data-siswa-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const downloadImportTemplate = () => {
    const headerRow = IMPORT_FIELDS.map((f) => csvEscapePlain(f.name)).join(',');
    const sampleRow = IMPORT_FIELDS.map((f) => csvCell(f.name, IMPORT_SAMPLE[f.name] || '')).join(',');
    const csv = '﻿' + headerRow + '\r\n' + sampleRow + '\r\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template-import-siswa.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const closeImport = () => {
    setImportOpen(false);
    setImportStep('upload');
    setImportFileError('');
    setImportRows([]);
    setImportResults([]);
  };

  const processImportRow = (rawRow, index, existingNiks, seenNiksInFile, existingNames, seenNamesInFile, existingNisMap, seenNisInFile) => {
    const errors = [];
    const mapped = {};
    IMPORT_FIELDS.forEach((f) => {
      let val = rawRow[f.name];
      if (val == null) val = '';
      if (f.name === 'tanggal_lahir') {
        if (String(val).trim() === '') { val = ''; }
        else {
          const iso = excelDateToISO(val);
          if (iso === null) { errors.push(`Format tanggal_lahir tidak dikenali: "${val}"`); val = String(val); }
          else val = iso;
        }
      } else if (f.name === 'jenis_kelamin') {
        if (String(val).trim() === '') { val = ''; }
        else {
          const norm = normalizeGender(val);
          if (norm === null) { errors.push(`jenis_kelamin tidak dikenali: "${val}" (harus Laki-laki/Perempuan)`); val = String(val); }
          else val = norm;
        }
      } else if (f.name === 'kelas') {
        if (String(val).trim() === '') { val = ''; }
        else {
          const norm = normalizeEnum(val, GRADES);
          if (norm === null) { errors.push(`kelas tidak dikenali: "${val}" (harus salah satu: ${GRADES.join(', ')})`); val = String(val); }
          else val = norm;
        }
      } else if (f.name === 'status') {
        if (String(val).trim() === '') { val = ''; }
        else {
          const norm = normalizeEnum(val, STATUS_OPTIONS);
          if (norm === null) { errors.push(`status tidak dikenali: "${val}" (harus salah satu: ${STATUS_OPTIONS.join(', ')})`); val = String(val); }
          else val = norm;
        }
      } else {
        val = String(val).trim();
      }
      mapped[f.name] = val;
    });

    IMPORT_REQUIRED.forEach((f) => {
      if (!String(mapped[f.name] || '').trim()) errors.push(`"${f.label}" wajib diisi`);
    });

    Object.entries(FORMAT_RULES).forEach(([name, rule]) => {
      const v = String(mapped[name] || '').trim();
      if (v && !rule.regex.test(v)) errors.push(rule.message);
    });

    mapped.agama = 'Islam'; // dikunci, tidak dibaca dari file

    const nik = String(mapped.nik_siswa || '').trim();
    if (nik) {
      if (existingNiks.has(nik)) errors.push('NIK sudah terdaftar di data siswa (kemungkinan duplikat)');
      if (seenNiksInFile.has(nik)) errors.push('NIK duplikat di dalam file ini');
      seenNiksInFile.add(nik);
    }

    const nisVal = String(mapped.nis || '').trim();
    if (nisVal) {
      if (existingNisMap?.has(nisVal)) errors.push(`NIS ${nisVal} sudah terdaftar atas nama ${existingNisMap.get(nisVal)}`);
      if (seenNisInFile?.has(nisVal)) errors.push(`NIS ${nisVal} duplikat di dalam file ini`);
      seenNisInFile?.add(nisVal);
    }

    const name = normName(mapped.nama_siswa);
    if (name) {
      if (existingNames.has(name)) errors.push(`Nama siswa sudah terdaftar di data siswa (kelas ${existingNames.get(name) || '-'})`);
      if (seenNamesInFile.has(name)) errors.push('Nama siswa sama muncul lebih dari sekali di dalam file ini');
      seenNamesInFile.add(name);
    }

    return { _key: `row-${index}`, rowNum: index + 2, mapped, errors };
  };

  const handleImportFile = (file) => {
    if (!file) return;
    setImportFileError('');
    setImportRows([]);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array', cellDates: true });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        if (json.length === 0) { setImportFileError('File kosong atau tidak terbaca.'); return; }

        const headerKeys = Object.keys(json[0]);
        const missingCols = IMPORT_REQUIRED.filter((f) => !headerKeys.includes(f.name));
        if (missingCols.length) {
          setImportFileError(`Kolom wajib tidak ditemukan di file: ${missingCols.map((f) => f.name).join(', ')}`);
          return;
        }

        const existingNiks = new Set((items || []).map((s) => String(s.nik_siswa || '').trim()).filter(Boolean));
        const seenNiksInFile = new Set();
        const existingNames = new Map((items || []).filter((s) => normName(s.nama_siswa)).map((s) => [normName(s.nama_siswa), s.kelas]));
        const seenNamesInFile = new Set();
        const existingNisMap = new Map((items || []).filter((s) => String(s.nis || '').trim()).map((s) => [String(s.nis).trim(), s.nama_siswa]));
        const seenNisInFile = new Set();
        const processed = json.map((row, i) => processImportRow(row, i, existingNiks, seenNiksInFile, existingNames, seenNamesInFile, existingNisMap, seenNisInFile));
        setImportRows(processed);
        setImportStep('preview');
      } catch (err) {
        setImportFileError('Gagal membaca file: ' + String((err && err.message) || err));
      }
    };
    reader.onerror = () => setImportFileError('Gagal membaca file.');
    reader.readAsArrayBuffer(file);
  };

  const handleImportConfirm = async () => {
    const validRows = importRows.filter((r) => r.errors.length === 0);
    if (validRows.length === 0) return;
    setImporting(true);
    const results = [];
    const added = [];
    // Per 25 baris dalam 1 transaksi (jauh lebih cepat dari 1 request per baris, urutan tetap).
    // Kalau 1 potongan ditolak (mis. nama yang sama baru saja didaftarkan guru lain), potongan
    // itu diulang per baris supaya tiap siswa tetap dapat hasil & alasan masing-masing.
    const CHUNK = 25;
    for (let i = 0; i < validRows.length; i += CHUNK) {
      const chunk = validRows.slice(i, i + CHUNK);
      const res = await mutateBatch(chunk.map((r) => ({ action: 'add', sheetName: 'Students', row: r.mapped })));
      if (res.success) {
        res.results.forEach((out, k) => {
          results.push({ nama: chunk[k].mapped.nama_siswa, success: true });
          added.push({ ...chunk[k].mapped, id: out.id, updatedAt: out.updatedAt });
        });
        continue;
      }
      for (const r of chunk) {
        const one = await mutateRow({ action: 'add', sheetName: 'Students', row: r.mapped });
        results.push({ nama: r.mapped.nama_siswa, success: one.success, error: one.success ? undefined : describeMutationError(one) });
        if (one.success) added.push({ ...r.mapped, id: one.id, updatedAt: one.updatedAt });
      }
    }
    setImporting(false);
    setImportResults(results);
    setImportStep('result');
    if (added.length) setItems((prev) => [...(prev || []), ...added]);
  };

  return (
    <div>
      {/* Header + aksi */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">Data Siswa (KK)</h2>
          <p className="text-slate-400 font-bold text-sm mt-1">
            {items === null ? 'Memuat…' : `${filtered.length} siswa • Kelas ${activeGrade}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {!listEditMode && (
            <button
              onClick={enterListEditMode}
              disabled={!items || !items.length}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider bg-white text-slate-600 border-2 border-slate-200 hover:border-slate-900 hover:text-slate-900 active:scale-95 transition-all disabled:opacity-40"
            >
              <Pencil size={15} /> Edit
            </button>
          )}
          <button
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider bg-white text-slate-600 border-2 border-slate-200 hover:border-slate-900 hover:text-slate-900 active:scale-95 transition-all"
          >
            <FileSpreadsheet size={15} /> Import
          </button>
          <button
            onClick={() => setExportOpen(true)}
            disabled={!items || !items.length}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider bg-white text-slate-600 border-2 border-slate-200 hover:border-slate-900 hover:text-slate-900 active:scale-95 transition-all disabled:opacity-40"
          >
            <Download size={15} /> Export
          </button>
          <button
            onClick={() => {
              if (filtered.length > 0) {
                setIdCardStudent(filtered[0]);
                setIdCardModalOpen(true);
              }
            }}
            disabled={!items || !filtered.length}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider bg-emerald-50 text-emerald-800 border-2 border-emerald-200 hover:border-emerald-600 hover:bg-emerald-100 active:scale-95 transition-all disabled:opacity-40"
            title="Cetak Kartu Pelajar & QR Presensi Siswa"
          >
            <CreditCard size={15} /> Cetak ID Card
          </button>
          <button
            onClick={() => {
              loadMediaPipeSelfieSegmentation().catch(console.warn);
              setBatchAutoRedOpen(true);
            }}
            disabled={!items || !items.length || batchRunning}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider bg-rose-50 text-rose-800 border-2 border-rose-200 hover:border-rose-600 hover:bg-rose-100 active:scale-95 transition-all disabled:opacity-40"
            title="Ubah Latar Belakang Foto Siswa Menjadi Merah Pas Foto Resmi (AI MediaPipe)"
          >
            <Sparkles size={15} className="text-rose-600" />
            <span className="hidden sm:inline">Latar Merah (AI)</span>
            <span className="sm:hidden">Latar Merah</span>
          </button>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider bg-white text-slate-600 border-2 border-slate-200 hover:border-slate-900 hover:text-slate-900 active:scale-95 transition-all disabled:opacity-40"
            title="Segarkan Data Siswa dari Server"
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin text-secondary' : ''} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 sm:gap-2 bg-secondary text-white px-4 sm:px-5 py-2 sm:py-3 rounded-2xl font-black text-[11px] sm:text-xs uppercase tracking-wider hover:brightness-95 active:scale-95 transition-all shadow-lg shadow-secondary/20 ml-auto sm:ml-0"
          >
            <Plus size={16} /> Tambah
          </button>
        </div>
      </div>

      {/* Tab kelas — TK s.d. SD 6 */}
      <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100 overflow-x-auto hide-scrollbar mb-4 w-fit max-w-full">
        {GRADES.map((grade) => (
          <button
            key={grade}
            onClick={() => changeActiveGrade(grade)}
            className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all whitespace-nowrap ${
              activeGrade === grade ? 'bg-secondary text-white shadow-lg shadow-secondary/20' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {grade}
          </button>
        ))}
      </div>

      {/* Cari & filter status */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-grow">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, NIK, NISN, NIS, No. KK, nama ortu…"
            className="w-full bg-white border-2 border-slate-100 rounded-2xl pl-11 pr-4 py-3.5 font-bold text-slate-800 outline-none focus:border-secondary transition-all"
          />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="bg-white border-2 border-slate-100 rounded-2xl px-4 py-3.5 font-bold text-slate-600 outline-none focus:border-secondary transition-all">
          <option value="Semua">Semua Status</option>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Daftar */}
      {items === null ? (
        <div className="flex justify-center py-20 text-slate-300"><Loader2 className="animate-spin" size={32} /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-400 font-bold">
          {items.length === 0 ? 'Belum ada data. Klik "Tambah".' : `Tidak ada siswa di kelas ${activeGrade} yang cocok dengan pencarian/filter.`}
        </div>
      ) : (
        <div className={`grid gap-3 ${listEditMode ? 'pb-24' : ''}`}>
          {filtered.map((item) => {
            const isDeleted = stagedDeleteIds.some((d) => String(d) === String(item.id));
            const display = stagedEdits[item.id] ? { ...item, ...stagedEdits[item.id] } : item;
            const hasPendingEdit = !!stagedEdits[item.id];
            return (
              <div
                key={item.id}
                className={`w-full flex items-center justify-between gap-2.5 sm:gap-3.5 bg-white rounded-2xl p-2.5 sm:p-3 border shadow-sm transition-colors ${isDeleted ? 'border-rose-200 opacity-60' : 'border-slate-100 hover:border-slate-200'}`}
              >
                {/* Checkbox (Mode Edit Massal) */}
                {listEditMode && !isDeleted && display.kelas !== 'Tamat' && (
                  <input
                    type="checkbox"
                    checked={checkedIds.includes(item.id)}
                    onChange={() => toggleChecked(item.id)}
                    className="w-4 h-4 sm:w-5 sm:h-5 accent-secondary shrink-0"
                  />
                )}

                {/* Pas Foto Santri (Rata Kiri) */}
                {display.foto_siswa ? (
                  <div className="relative shrink-0">
                    <img
                      src={display.foto_siswa}
                      alt={display.nama_siswa}
                      className="w-10 h-13 sm:w-12 sm:h-16 rounded-xl object-cover border border-emerald-500/40 bg-slate-100 shadow-xs shrink-0"
                    />
                    <span className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-0.5 shadow-xs" title="Pas foto 3:4 aktif">
                      <CheckCircle2 size={10} />
                    </span>
                  </div>
                ) : display.foto_kk ? (
                  <div className="shrink-0">
                    <Thumb src={driveThumbUrl(display.foto_kk)} />
                  </div>
                ) : (
                  <div className={`w-10 h-13 sm:w-12 sm:h-16 rounded-xl flex flex-col items-center justify-center shrink-0 border border-dashed ${
                    display.jenis_kelamin === 'Perempuan' ? 'bg-pink-50/60 border-pink-200 text-pink-400' : 'bg-emerald-50/60 border-emerald-200 text-emerald-600'
                  }`} title="Belum ada pas foto">
                    <User size={15} />
                    <span className="text-[7.5px] font-black uppercase mt-0.5">3:4</span>
                  </div>
                )}

                {/* Info Utama: Nama & Detail Identitas (Fleksibel Rata Kiri-Kanan) */}
                <div className="min-w-0 flex-1">
                  <p className={`font-black text-xs sm:text-sm text-slate-900 truncate flex items-center gap-1.5 ${isDeleted ? 'line-through text-slate-400' : ''}`}>
                    {display.nama_siswa || '(tanpa nama)'}
                    {hasPendingEdit && !isDeleted && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" title="Ada perubahan belum disimpan" />}
                  </p>
                  <p className="text-slate-400 font-bold text-[10.5px] sm:text-xs truncate mt-0.5">
                    {[display.kelas, display.nis && `NIS ${display.nis}`, display.nisn && `NISN ${display.nisn}`, display.no_kk && `KK ${display.no_kk}`].filter(Boolean).join(' • ') || '—'}
                    {isDeleted && <span className="text-rose-500 font-black"> (akan dihapus)</span>}
                  </p>
                </div>

                {/* Kolom Kanan: Status & Tombol Aksi (Tersusun Rapi Vertikal di HP, Horizontal di PC) */}
                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-2 shrink-0">
                  {!isDeleted && (
                    <span className={`px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[8.5px] sm:text-[10px] font-black uppercase tracking-wider ${
                      (display.status || 'Aktif') === 'Aktif' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                      {display.status || 'Aktif'}
                    </span>
                  )}

                  <div className="flex items-center gap-1 sm:gap-2">
                    {!listEditMode && (
                      <>
                        <button
                          onClick={() => {
                            setIdCardStudent(item);
                            setIdCardModalOpen(true);
                          }}
                          className="p-1.5 sm:p-2.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white active:scale-95 transition-all shadow-2xs"
                          title="Kartu Pelajar (ID Card) & QR Presensi"
                        >
                          <CreditCard size={14} className="sm:w-[15px] sm:h-[15px]" />
                        </button>
                        <button
                          onClick={() => setPreviewing(item)}
                          className="p-1.5 sm:p-2.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-primary hover:text-white active:scale-95 transition-all"
                          title="Preview Detail"
                        >
                          <Eye size={14} className="sm:w-[15px] sm:h-[15px]" />
                        </button>
                      </>
                    )}
                    {listEditMode && isDeleted && (
                      <button onClick={() => undoStagedDelete(item.id)} className="text-[11px] sm:text-xs font-black text-secondary hover:underline px-1.5 sm:px-2">Urungkan</button>
                    )}
                    {listEditMode && !isDeleted && (
                      <>
                        <button onClick={() => openEdit(item)} className="p-1.5 sm:p-2.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-secondary hover:text-white active:scale-95 transition-all" title="Edit Data"><Pencil size={14} className="sm:w-[15px] sm:h-[15px]" /></button>
                        <button onClick={() => stageDelete(item)} className="p-1.5 sm:p-2.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-rose-500 hover:text-white active:scale-95 transition-all" title="Hapus Siswa"><Trash2 size={14} className="sm:w-[15px] sm:h-[15px]" /></button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bar mode edit (mengambang bawah) */}
      <AnimatePresence>
        {listEditMode && (
          <motion.div
            initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] flex items-center gap-2 bg-slate-900 text-white pl-4 pr-2 py-2 rounded-full shadow-2xl flex-wrap justify-center max-w-[95vw]"
          >
            <span className="text-xs font-bold text-slate-300 px-1 hidden sm:inline">
              {checkedIds.length > 0 ? `${checkedIds.length} dipilih` : 'Mode edit'}
            </span>
            <button
              onClick={() => setConfirmingBulkPromote(true)}
              disabled={checkedIds.length === 0 || bulkProcessing}
              className="inline-flex items-center gap-1.5 bg-emerald-600 text-white px-4 py-2.5 rounded-full font-black text-xs uppercase tracking-wider hover:bg-emerald-500 active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none"
            >
              <ArrowUpCircle size={14} /> Naik Kelas
            </button>
            <button
              onClick={() => setConfirmingBulkPindah(true)}
              disabled={checkedIds.length === 0 || bulkProcessing}
              className="inline-flex items-center gap-1.5 bg-amber-600 text-white px-4 py-2.5 rounded-full font-black text-xs uppercase tracking-wider hover:bg-amber-500 active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none"
            >
              <LogOut size={14} /> Pindah
            </button>
            <button
              onClick={() => {
                const selected = items.filter((s) => checkedIds.includes(s.id));
                if (selected.length > 0) {
                  setIdCardStudent(selected[0]);
                  setIdCardModalOpen(true);
                }
              }}
              disabled={checkedIds.length === 0}
              className="inline-flex items-center gap-1.5 bg-teal-600 text-white px-4 py-2.5 rounded-full font-black text-xs uppercase tracking-wider hover:bg-teal-500 active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none"
            >
              <CreditCard size={14} /> Cetak Kartu ({checkedIds.length})
            </button>
            <button onClick={handleListCancelClick} disabled={listSaving} className="bg-white/10 text-white px-4 py-2.5 rounded-full font-black text-xs uppercase tracking-wider hover:bg-white/20 active:scale-95 transition-all disabled:opacity-50">
              Batal
            </button>
            <button
              onClick={handleListSaveClick}
              disabled={listSaving}
              className="bg-white text-slate-900 px-5 py-2.5 rounded-full font-black text-xs uppercase tracking-wider hover:bg-slate-100 active:scale-95 transition-all disabled:opacity-60 flex items-center gap-2"
            >
              {listSaving ? <><Loader2 className="animate-spin" size={14} /> Menyimpan…</> : 'Simpan'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Form modal (tambah / edit) — tidak bisa ditutup klik area luar, cuma via X / Simpan / Batal */}
      <AnimatePresence>
        {editing && (
          <Modal
            onClose={() => !saving && !promoting && setEditing(null)}
            title={`${editing.id ? 'Edit' : 'Tambah'} Data Siswa`}
            maxWidthClass="max-w-2xl"
            expandedWidthClass="max-w-6xl"
            expanded={expanded}
            onToggleExpand={() => setExpanded((v) => !v)}
            closeOnBackdrop={false}
          >
            <div className="px-4 sm:px-6 md:px-8 py-4 sm:py-5 space-y-4 sm:space-y-5">
              {/* Pas Foto Siswa 3:4 (ID Card & Presensi) */}
              <div className="bg-gradient-to-r from-emerald-50/70 via-teal-50/40 to-slate-50 border border-emerald-100/80 rounded-2xl p-3.5 sm:p-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Frame Pas Foto 3:4 (Mendukung Drop & Klik) */}
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsPhotoDragOver(true); }}
                    onDragLeave={() => setIsPhotoDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsPhotoDragOver(false);
                      if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
                        handleStudentPhotoUpload(e.dataTransfer.files[0]);
                      }
                    }}
                    className={`relative w-24 h-32 rounded-xl overflow-hidden bg-slate-100 border-2 border-dashed shadow-sm shrink-0 flex items-center justify-center transition-all ${
                      isPhotoDragOver ? 'border-emerald-600 bg-emerald-50 scale-105 ring-4 ring-emerald-500/20' : 'border-emerald-300'
                    }`}
                  >
                    {editing.form.foto_siswa ? (
                      <img
                        src={editing.form.foto_siswa}
                        alt="Pas Foto"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-2 text-slate-400">
                        <Camera size={26} className="mx-auto text-emerald-600/70 mb-1" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Pas Foto 3:4</span>
                      </div>
                    )}
                    {photoUploading && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white p-1">
                        <Loader2 className="animate-spin mb-1" size={20} />
                        <span className="text-[9px] font-bold text-center">Kompres...</span>
                      </div>
                    )}
                  </div>

                  {/* Keterangan & Kontrol Upload */}
                  <div className="min-w-0 flex-grow text-center sm:text-left">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 mb-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        <Sparkles size={11} /> ID Card & Presensi
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 border border-teal-200">
                        <Clipboard size={10} /> Keyboard Ctrl + V
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">WebP ~30KB</span>
                    </div>
                    <h5 className="font-black text-sm text-slate-800 mb-1">Pas Foto Resmi Siswa</h5>
                    <p className="text-xs text-slate-500 mb-3 leading-relaxed">
                      Format pas foto otomatis di-crop rasio 3:4 dan dikompresi agar hemat kuota R2. Cukup tangkap layar (screenshot / <i>Win+Shift+S</i>), lalu tekan <b>Ctrl + V</b> di mana saja pada layar ini.
                    </p>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <label className="cursor-pointer">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white font-black text-xs hover:bg-black transition-all shadow-sm active:scale-95">
                          {photoUploading ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                          {editing.form.foto_siswa ? 'Ganti File' : 'Upload File'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={photoUploading || saving}
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              handleStudentPhotoUpload(e.target.files[0]);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>

                      {/* Tombol Cepat Paste Clipboard (Ctrl + V) */}
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            if (navigator.clipboard && navigator.clipboard.read) {
                              const clipItems = await navigator.clipboard.read();
                              for (const item of clipItems) {
                                const imageType = item.types.find((t) => t.startsWith('image/'));
                                if (imageType) {
                                  const blob = await item.getType(imageType);
                                  handleStudentPhotoUpload(blob);
                                  showToast('Foto hasil screenshot clipboard berhasil ditempel & diunggah!', 'success', 'Paste Screenshot');
                                  return;
                                }
                              }
                              showToast('Tidak ada gambar di clipboard. Silakan jepret/screenshot layar dulu (Win+Shift+S), lalu tekan tombol ini atau Ctrl+V.', 'warning', 'Clipboard Kosong');
                            } else {
                              showToast('Silakan langsung tekan tombol Ctrl + V pada keyboard Anda.', 'info', 'Shortcut Keyboard');
                            }
                          } catch (err) {
                            showToast('Silakan langsung tekan tombol Ctrl + V pada keyboard Anda.', 'info', 'Tekan Ctrl + V');
                          }
                        }}
                        disabled={photoUploading || saving}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-black text-xs border border-emerald-300 transition-all active:scale-95 shadow-2xs"
                        title="Tempel foto langsung dari tangkapan layar (Clipboard) atau tekan Ctrl + V"
                      >
                        <Clipboard size={14} className="text-emerald-700" />
                        <span>Paste (Ctrl + V)</span>
                      </button>

                      {editing.form.foto_siswa && (
                        <button
                          type="button"
                          onClick={() => setPhotoAdjustOpen(true)}
                          disabled={photoUploading || saving || isChangingSingleBg}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-black text-xs border border-amber-200 transition-all active:scale-95 shadow-2xs"
                          title="Atur posisi, zoom, dan cek pratinjau lingkaran ID Card"
                        >
                          <Move size={13} className="text-amber-700" />
                          <span>Atur Posisi / Zoom</span>
                        </button>
                      )}

                      {editing.form.foto_siswa && (
                        <button
                          type="button"
                          onClick={handleSinglePhotoChangeToRed}
                          disabled={photoUploading || saving || isChangingSingleBg}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-black text-xs border border-rose-200 transition-all active:scale-95 shadow-2xs"
                          title="Ubah latar belakang foto siswa saat ini menjadi merah resmi secara instan menggunakan AI"
                        >
                          {isChangingSingleBg ? <Loader2 size={13} className="animate-spin text-rose-600" /> : <Sparkles size={13} className="text-rose-600" />}
                          <span>Jadikan Latar Merah (AI)</span>
                        </button>
                      )}

                      {editing.form.foto_siswa && (
                        <button
                          type="button"
                          onClick={handleStudentPhotoDelete}
                          disabled={photoUploading || saving || isChangingSingleBg}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 font-black text-xs hover:bg-rose-50 hover:text-rose-600 transition-all active:scale-95"
                        >
                          <Trash2 size={13} /> Hapus
                        </button>
                      )}
                    </div>

                    {/* Toggle Otomatis Ganti Latar Belakang ke Merah Resmi AI saat upload/paste baru */}
                    <div className="mt-2.5 flex items-center justify-center sm:justify-start">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none text-[11px] font-bold text-slate-700 hover:text-slate-900 transition-colors">
                        <input
                          type="checkbox"
                          checked={autoRedOnUpload}
                          onChange={(e) => setAutoRedOnUpload(e.target.checked)}
                          className="rounded text-rose-600 focus:ring-rose-500 w-3.5 h-3.5 cursor-pointer accent-rose-600"
                        />
                        <span className="flex items-center gap-1">
                          <Sparkles size={11} className="text-rose-600" /> Otomatis ubah latar belakang ke merah resmi (AI) saat upload baru
                        </span>
                      </label>
                    </div>
                    {photoError && (
                      <p className="text-xs font-bold text-rose-600 mt-2 flex items-center justify-center sm:justify-start gap-1">
                        <AlertTriangle size={13} /> {photoError}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {SECTIONS.map((section) => (
                <div key={section.title}>
                  <h4 className="text-[11px] font-black text-secondary uppercase tracking-[0.15em] mb-2">{section.title}</h4>
                  {section.title === 'Data Sekolah' && editing.id && editing.form.kelas === 'SD 6' && (
                    <button
                      type="button"
                      onClick={() => setConfirmingPromote(true)}
                      disabled={promoting}
                      className="mb-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 font-black text-xs uppercase tracking-wider hover:bg-emerald-100 transition-all disabled:opacity-50"
                    >
                      <ArrowUpCircle size={16} /> Pindahkan ke Alumni
                    </button>
                  )}
                  {section.title === 'Dokumen & Foto' && kkFolderLinkFor(editing.form.kelas) && (
                    <div className="mb-3 bg-secondary/5 border border-secondary/20 rounded-xl p-3">
                      <p className="text-xs font-bold text-slate-600 mb-2">
                        1) Buka folder → upload/cari file KK siswa ini → salin link file-nya (bukan link folder) → tempel di kolom bawah.
                      </p>
                      <a
                        href={kkFolderLinkFor(editing.form.kelas)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-black text-secondary hover:underline"
                      >
                        <FolderOpen size={14} /> Buka Folder KK {editing.form.kelas}
                      </a>
                    </div>
                  )}
                  <div className={`grid sm:grid-cols-2 ${expanded ? 'lg:grid-cols-3' : ''} gap-3`}>
                    {section.fields.map((f) => {
                      if (f.isCompanion || f.name === 'foto_siswa') return null;
                      if (f.companion) {
                        const compField = section.fields.find((x) => x.name === f.companion);
                        return (
                          <div key={f.name} className="grid grid-cols-2 gap-2">
                            <Field
                              field={f}
                              value={editing.form[f.name]}
                              dense
                              onChange={(v) => setEditing((e) => ({ ...e, form: { ...e.form, [f.name]: v } }))}
                            />
                            {compField && (
                              <Field
                                field={compField}
                                value={editing.form[compField.name]}
                                dense
                                onChange={(v) => setEditing((e) => ({ ...e, form: { ...e.form, [compField.name]: v } }))}
                              />
                            )}
                          </div>
                        );
                      }
                      return (
                        <div key={f.name}>
                          <Field
                            field={f}
                            value={editing.form[f.name]}
                            dense
                            onChange={(v) => setEditing((e) => ({ ...e, form: { ...e.form, [f.name]: v } }))}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {error && <div className="flex items-center gap-2 text-rose-500 font-bold text-sm bg-rose-50 rounded-xl p-3"><AlertTriangle size={16} /> {error}</div>}
            </div>
            <ModalFooter>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmingCancel(true)}
                  disabled={saving}
                  className="flex-1 py-4 rounded-2xl bg-slate-100 text-slate-600 font-black text-sm hover:bg-slate-200 transition-all disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 bg-slate-900 text-white p-4 rounded-2xl font-black text-sm hover:bg-black transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? <><Loader2 className="animate-spin" size={18} /> Menyimpan…</> : 'Simpan'}
                </button>
              </div>
            </ModalFooter>
          </Modal>
        )}
      </AnimatePresence>

      {/* Konfirmasi batal — "Tidak" kembali ke popup, "Ya" kembali ke halaman list */}
      <AnimatePresence>
        {confirmingCancel && (
          <ConfirmDialog
            title="Batalkan pengisian?"
            message="Data yang sudah diisi belum tersimpan dan akan hilang. Yakin mau kembali ke daftar siswa?"
            confirmLabel="Ya, Batalkan"
            loading={false}
            onCancel={() => setConfirmingCancel(false)}
            onConfirm={closeEditing}
          />
        )}
      </AnimatePresence>

      {/* Konfirmasi pindah tahap */}
      <AnimatePresence>
        {confirmingPromote && editing && (
          <ConfirmDialog
            title="Luluskan siswa ini?"
            message={
              <>
                Pindahkan <b className="text-slate-800">{editing.form.nama_siswa || 'siswa ini'}</b> dari{' '}
                <b className="text-slate-800">SD 6</b> ke <b className="text-slate-800">Alumni (Tamat)</b>, status jadi{' '}
                <b className="text-slate-800">Lulus</b>?
                {editing.form.foto_kk && <> Foto KK juga akan dipindah otomatis ke folder <b className="text-slate-800">Tamat</b>.</>}
              </>
            }
            confirmLabel="Ya, Luluskan"
            loading={promoting}
            onCancel={() => !promoting && setConfirmingPromote(false)}
            onConfirm={handlePromote}
          />
        )}
      </AnimatePresence>

      {/* Konfirmasi Simpan mode edit list */}
      <AnimatePresence>
        {confirmingListSave && (
          <ConfirmDialog
            title="Simpan semua perubahan?"
            message={
              <>
                <b className="text-slate-800">{Object.keys(stagedEdits).length}</b> diedit, <b className="text-slate-800">{stagedDeleteIds.length}</b> dihapus. Lanjutkan simpan ke server?
              </>
            }
            confirmLabel="Ya, Simpan"
            loading={listSaving}
            onCancel={() => !listSaving && setConfirmingListSave(false)}
            onConfirm={commitListChanges}
          />
        )}
      </AnimatePresence>

      {/* Konfirmasi Batal mode edit list */}
      <AnimatePresence>
        {confirmingListCancel && (
          <ConfirmDialog
            title="Batalkan semua perubahan?"
            message="Semua edit/hapus yang belum disimpan akan hilang."
            confirmLabel="Ya, Batalkan"
            loading={false}
            onCancel={() => setConfirmingListCancel(false)}
            onConfirm={confirmListCancel}
          />
        )}
      </AnimatePresence>

      {/* Konfirmasi Naik Kelas massal (langsung jalan) */}
      <AnimatePresence>
        {confirmingBulkPromote && (
          <ConfirmDialog
            title="Naikkan kelas siswa terpilih?"
            message={<><b className="text-slate-800">{checkedIds.length}</b> siswa akan langsung naik ke kelas berikutnya. Foto KK yang terisi ikut dipindah ke folder jenjang baru.</>}
            confirmLabel="Ya, Naikkan"
            loading={bulkProcessing}
            onCancel={() => !bulkProcessing && setConfirmingBulkPromote(false)}
            onConfirm={handleBulkPromote}
          />
        )}
      </AnimatePresence>

      {/* Konfirmasi Pindah massal ke Tamat (langsung jalan) */}
      <AnimatePresence>
        {confirmingBulkPindah && (
          <ConfirmDialog
            title="Pindahkan siswa terpilih ke Tamat?"
            message={<><b className="text-slate-800">{checkedIds.length}</b> siswa akan langsung dipindah ke kelas <b className="text-slate-800">Tamat</b> dengan status <b className="text-slate-800">Pindah</b> (tanpa lewat kelas antara). Foto KK yang terisi ikut dipindah ke folder Tamat.</>}
            confirmLabel="Ya, Pindahkan"
            loading={bulkProcessing}
            onCancel={() => !bulkProcessing && setConfirmingBulkPindah(false)}
            onConfirm={handleBulkPindah}
          />
        )}
      </AnimatePresence>

      {/* Preview read-only */}
      <AnimatePresence>
        {previewing && (
          <Modal onClose={() => setPreviewing(null)} title={previewing.nama_siswa || '(tanpa nama)'} maxWidthClass="max-w-2xl">
            <div className="px-4 sm:px-6 md:px-8 py-4 sm:py-5 space-y-4 sm:space-y-5">
              {/* Banner Pas Foto Siswa */}
              {previewing.foto_siswa ? (
                <div className="flex items-center gap-4 p-3 sm:p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
                  <img
                    src={previewing.foto_siswa}
                    alt={previewing.nama_siswa}
                    className="w-16 h-20 sm:w-20 sm:h-26 rounded-xl object-cover border-2 border-white shadow-md shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0 flex-grow">
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 mb-1">
                      <Sparkles size={11} /> Pas Foto Resmi (3:4)
                    </span>
                    <h5 className="font-black text-sm text-slate-800">Foto Profil & Kartu Pelajar Aktif</h5>
                    <p className="text-xs text-slate-500 mt-0.5">Tersimpan di Cloudflare R2 (Format WebP ~30KB)</p>
                    <a
                      href={previewing.foto_siswa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-black text-secondary hover:underline mt-2"
                    >
                      <Eye size={13} /> Lihat Foto Asli
                    </a>
                  </div>
                </div>
              ) : null}

              {/* Status Presensi Hari Ini (Live) */}
              {previewAttendance && (
                <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  previewAttendance.status === 'hadir' ? 'bg-emerald-50 border-emerald-200 text-emerald-900' :
                  previewAttendance.status === 'sakit' ? 'bg-amber-50 border-amber-200 text-amber-900' :
                  previewAttendance.status === 'izin' ? 'bg-blue-50 border-blue-200 text-blue-900' :
                  'bg-rose-50 border-rose-200 text-rose-900'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <span className={`w-3 h-3 rounded-full shrink-0 ${
                      previewAttendance.status === 'hadir' ? 'bg-emerald-600' :
                      previewAttendance.status === 'sakit' ? 'bg-amber-500' :
                      previewAttendance.status === 'izin' ? 'bg-blue-500' : 'bg-rose-500'
                    }`} />
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider opacity-70">
                        Presensi Hari Ini ({previewAttendance.date || 'Hari Ini'})
                      </p>
                      <p className="font-black text-xs sm:text-sm uppercase">
                        {previewAttendance.status === 'hadir' ? 'Hadir di Sekolah' :
                         previewAttendance.status === 'sakit' ? 'Sakit' :
                         previewAttendance.status === 'izin' ? 'Izin' : 'Alpha (Tanpa Keterangan)'}
                        {previewAttendance.scan_time && (
                          <span className="font-normal text-xs ml-1.5 opacity-80">
                            • {previewAttendance.scan_time} WIB via Scan Kartu
                          </span>
                        )}
                        {previewAttendance.notes && (
                          <span className="font-semibold italic text-xs ml-1.5 opacity-90">
                            • "{previewAttendance.notes}"
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/70 shadow-xs shrink-0">
                    {previewAttendance.status}
                  </span>
                </div>
              )}

              {SECTIONS.map((section) => (
                <div key={section.title}>
                  <h4 className="text-[11px] font-black text-secondary uppercase tracking-[0.15em] mb-2">{section.title}</h4>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {section.fields.map((f) => {
                      if (f.isCompanion || f.name === 'foto_siswa') return null;
                      if (f.companion) {
                        const compField = section.fields.find((x) => x.name === f.companion);
                        return (
                          <div key={f.name} className="grid grid-cols-2 gap-2">
                            <div className="bg-slate-50 rounded-lg p-2.5">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{f.label}</p>
                              <p className="text-sm font-bold text-slate-800 break-words">{previewing[f.name] || '—'}</p>
                            </div>
                            {compField && (
                              <div className="bg-slate-50 rounded-lg p-2.5">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{compField.label}</p>
                                <p className="text-sm font-bold text-slate-800 break-words">{previewing[compField.name] || '—'}</p>
                              </div>
                            )}
                          </div>
                        );
                      }
                      return (
                        <div key={f.name} className="bg-slate-50 rounded-lg p-2.5">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-0.5">{f.label}</p>
                          <p className="text-sm font-bold text-slate-800 break-words">
                            {f.name === 'foto_kk' && previewing.foto_kk ? (
                              <a href={previewing.foto_kk} target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline">Buka file KK</a>
                            ) : f.name === 'tanggal_lahir' ? (
                              formatSheetDateDMY(previewing.tanggal_lahir) || '—'
                            ) : (previewing[f.name] || '—')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <ModalFooter>
              <div className="flex gap-3">
                <button onClick={() => setPreviewing(null)} className="flex-1 py-4 rounded-2xl bg-slate-100 text-slate-600 font-black text-sm hover:bg-slate-200 transition-all">Tutup</button>
                <button
                  onClick={() => { const item = previewing; setPreviewing(null); setIdCardStudent(item); setIdCardModalOpen(true); }}
                  className="flex-1 bg-emerald-700 text-white p-4 rounded-2xl font-black text-sm hover:bg-emerald-800 transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <CreditCard size={18} /> Cetak ID Card
                </button>
                <button
                  onClick={() => { const item = previewing; setPreviewing(null); openEdit(item); }}
                  className="flex-1 bg-slate-900 text-white p-4 rounded-2xl font-black text-sm hover:bg-black transition-all"
                >
                  Edit Data
                </button>
              </div>
            </ModalFooter>
          </Modal>
        )}
      </AnimatePresence>

      {/* Import Excel/CSV */}
      <AnimatePresence>
        {importOpen && (
          <Modal
            onClose={() => !importing && closeImport()}
            title="Import Data Siswa dari Excel"
            maxWidthClass="max-w-lg"
            expandedWidthClass="max-w-4xl"
            expanded={importStep === 'preview'}
            closeOnBackdrop={false}
          >
            <div className="px-6 md:px-8 py-6">
              {/* Step breadcrumb */}
              <div className="flex items-center gap-3 mb-6">
                {[{ n: 1, label: 'Upload File' }, { n: 2, label: 'Preview & Validasi' }].map((s, i) => (
                  <React.Fragment key={s.n}>
                    {i > 0 && <div className="flex-1 h-px bg-slate-200" />}
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                        (importStep === 'preview' || importStep === 'result') || s.n === 1 ? 'bg-secondary text-white' : 'bg-slate-100 text-slate-400'
                      }`}>{s.n}</span>
                      <span className={`text-xs font-black ${s.n === 1 ? 'text-slate-900' : (importStep !== 'upload' ? 'text-slate-900' : 'text-slate-400')}`}>{s.label}</span>
                    </div>
                  </React.Fragment>
                ))}
              </div>

              {importStep === 'upload' && (
                <div>
                  <div className="bg-secondary/5 border border-secondary/20 rounded-xl p-4 mb-5">
                    <p className="text-xs font-black text-secondary uppercase tracking-wider mb-1.5">Format file yang didukung</p>
                    <p className="text-xs font-bold text-slate-600 leading-relaxed">
                      Kolom wajib: {IMPORT_REQUIRED.map((f) => f.name).join(', ')}.
                      <br />Kolom lain opsional: {IMPORT_FIELDS.filter((f) => !f.required).map((f) => f.name).join(', ')}.
                      <br />Agama otomatis "Islam" untuk semua siswa, tidak perlu kolom terpisah.
                    </p>
                    <p className="text-xs font-bold text-amber-700 bg-amber-50 rounded-lg p-2 mt-2 leading-relaxed">
                      Penting: di Excel, format dulu kolom <b>nik_siswa</b>, <b>nisn</b>, <b>no_kk</b>, <b>nik_ayah</b>, <b>nik_ibu</b> sebagai <b>Text</b> sebelum mengetik angkanya — kalau tidak, Excel bisa menghilangkan angka nol di depan atau mengubahnya jadi notasi ilmiah sebelum sempat diimpor. Kolom-kolom ini boleh kosong, tapi kalau diisi harus 16 angka (NISN 10 angka).
                    </p>
                    <button onClick={downloadImportTemplate} className="mt-2 inline-flex items-center gap-1.5 text-xs font-black text-secondary hover:underline">
                      <FileDown size={14} /> Unduh contoh template
                    </button>
                  </div>

                  <label
                    onDragOver={(e) => { e.preventDefault(); setImportDragOver(true); }}
                    onDragLeave={() => setImportDragOver(false)}
                    onDrop={(e) => { e.preventDefault(); setImportDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleImportFile(f); }}
                    className={`flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-2xl py-14 cursor-pointer transition-all ${
                      importDragOver ? 'border-secondary bg-secondary/5' : 'border-slate-200 hover:border-secondary'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300">
                      <UploadCloud size={28} />
                    </div>
                    <span className="text-sm font-black text-slate-700">Drag & drop file CSV/Excel</span>
                    <span className="text-xs font-bold text-slate-400">atau klik untuk memilih file</span>
                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-wider">.csv · .xlsx · .xls</span>
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      className="hidden"
                      onChange={(e) => e.target.files[0] && handleImportFile(e.target.files[0])}
                    />
                  </label>

                  {importFileError && (
                    <div className="mt-4 flex items-center gap-2 text-rose-500 font-bold text-sm bg-rose-50 rounded-xl p-3"><AlertTriangle size={16} /> {importFileError}</div>
                  )}
                </div>
              )}

              {importStep === 'preview' && (
                <div>
                  <div className="flex items-center gap-4 mb-4 text-sm font-black">
                    <span className="inline-flex items-center gap-1.5 text-emerald-600"><CheckCircle2 size={16} /> {importRows.filter((r) => r.errors.length === 0).length} valid</span>
                    <span className="inline-flex items-center gap-1.5 text-rose-500"><XCircle size={16} /> {importRows.filter((r) => r.errors.length > 0).length} bermasalah</span>
                  </div>
                  <div className="overflow-auto max-h-[50vh] border border-slate-100 rounded-xl">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 sticky top-0">
                        <tr>
                          <th className="p-2.5 text-left font-black text-slate-400 uppercase tracking-wider">Baris</th>
                          <th className="p-2.5 text-left font-black text-slate-400 uppercase tracking-wider">Nama</th>
                          <th className="p-2.5 text-left font-black text-slate-400 uppercase tracking-wider">NIK</th>
                          <th className="p-2.5 text-left font-black text-slate-400 uppercase tracking-wider">Kelas</th>
                          <th className="p-2.5 text-left font-black text-slate-400 uppercase tracking-wider">Status Validasi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {importRows.map((r) => (
                          <tr key={r._key} className={r.errors.length ? 'bg-rose-50/50' : ''}>
                            <td className="p-2.5 text-slate-400 font-bold">{r.rowNum}</td>
                            <td className="p-2.5 font-bold text-slate-800">{r.mapped.nama_siswa || '—'}</td>
                            <td className="p-2.5 text-slate-500">{r.mapped.nik_siswa || '—'}</td>
                            <td className="p-2.5 text-slate-500">{r.mapped.kelas || '—'}</td>
                            <td className="p-2.5">
                              {r.errors.length === 0 ? (
                                <span className="inline-flex items-center gap-1.5 text-emerald-600 font-bold"><CheckCircle2 size={13} /> Valid</span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-rose-500 font-bold" title={r.errors.join('; ')}>
                                  <XCircle size={13} className="shrink-0" /> {r.errors[0]}{r.errors.length > 1 ? ` (+${r.errors.length - 1} lagi)` : ''}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {importStep === 'result' && (
                <div>
                  <div className="flex items-center gap-4 mb-4 text-sm font-black">
                    <span className="inline-flex items-center gap-1.5 text-emerald-600"><CheckCircle2 size={16} /> {importResults.filter((r) => r.success).length} berhasil</span>
                    <span className="inline-flex items-center gap-1.5 text-rose-500"><XCircle size={16} /> {importResults.filter((r) => !r.success).length} gagal</span>
                  </div>
                  {importResults.filter((r) => !r.success).length > 0 && (
                    <div className="grid gap-1.5 max-h-[40vh] overflow-y-auto">
                      {importResults.filter((r) => !r.success).map((r, i) => (
                        <div key={i} className="text-xs bg-rose-50 text-rose-600 rounded-lg p-2.5 font-bold">{r.nama || '(tanpa nama)'}: {r.error || 'tidak diketahui'}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <ModalFooter>
              {importStep === 'upload' && (
                <button onClick={closeImport} className="w-full py-3.5 rounded-2xl bg-slate-100 text-slate-600 font-black text-sm hover:bg-slate-200 transition-all">Tutup</button>
              )}
              {importStep === 'preview' && (
                <div className="flex gap-3">
                  <button onClick={closeImport} disabled={importing} className="flex-1 py-3.5 rounded-2xl bg-slate-100 text-slate-600 font-black text-sm hover:bg-slate-200 transition-all disabled:opacity-50">Batal</button>
                  <button
                    onClick={handleImportConfirm}
                    disabled={importing || importRows.filter((r) => r.errors.length === 0).length === 0}
                    className="flex-1 bg-slate-900 text-white py-3.5 rounded-2xl font-black text-sm hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {importing ? <><Loader2 className="animate-spin" size={18} /> Mengimpor…</> : `Import ${importRows.filter((r) => r.errors.length === 0).length} Siswa`}
                  </button>
                </div>
              )}
              {importStep === 'result' && (
                <button onClick={closeImport} className="w-full py-3.5 rounded-2xl bg-slate-900 text-white font-black text-sm hover:bg-black transition-all">Selesai</button>
              )}
            </ModalFooter>
          </Modal>
        )}
      </AnimatePresence>

      {/* Export CSV: filter kelas/status/kolom dulu sebelum download */}
      <AnimatePresence>
        {exportOpen && (
          <Modal
            onClose={() => setExportOpen(false)}
            title="Export Data Siswa"
            maxWidthClass="max-w-lg"
            expandedWidthClass="max-w-3xl"
            expanded={exportExpanded}
            onToggleExpand={() => setExportExpanded((v) => !v)}
            closeOnBackdrop={false}
          >
            <div className="px-6 md:px-8 py-5 space-y-6">
              {/* Filter kelas */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[11px] font-black text-secondary uppercase tracking-[0.15em]">Filter Kelas</h4>
                  <button
                    onClick={() => setExportGrades(exportGrades.length === GRADES.length ? [] : [...GRADES])}
                    className="text-xs font-black text-secondary hover:underline"
                  >
                    {exportGrades.length === GRADES.length ? 'Kosongkan' : 'Pilih Semua'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {GRADES.map((g) => (
                    <label
                      key={g}
                      className={`px-3 py-2 rounded-xl border-2 text-xs font-black cursor-pointer transition-all ${
                        exportGrades.includes(g) ? 'bg-secondary/10 border-secondary text-secondary' : 'bg-slate-50 border-slate-100 text-slate-400'
                      }`}
                    >
                      <input type="checkbox" className="hidden" checked={exportGrades.includes(g)} onChange={() => toggleValue(setExportGrades, g)} />
                      {g}
                    </label>
                  ))}
                </div>
              </div>

              {/* Filter status */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[11px] font-black text-secondary uppercase tracking-[0.15em]">Filter Status</h4>
                  <button
                    onClick={() => setExportStatuses(exportStatuses.length === STATUS_OPTIONS.length ? [] : [...STATUS_OPTIONS])}
                    className="text-xs font-black text-secondary hover:underline"
                  >
                    {exportStatuses.length === STATUS_OPTIONS.length ? 'Kosongkan' : 'Pilih Semua'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {STATUS_OPTIONS.map((s) => (
                    <label
                      key={s}
                      className={`px-3 py-2 rounded-xl border-2 text-xs font-black cursor-pointer transition-all ${
                        exportStatuses.includes(s) ? 'bg-secondary/10 border-secondary text-secondary' : 'bg-slate-50 border-slate-100 text-slate-400'
                      }`}
                    >
                      <input type="checkbox" className="hidden" checked={exportStatuses.includes(s)} onChange={() => toggleValue(setExportStatuses, s)} />
                      {s}
                    </label>
                  ))}
                </div>
              </div>

              {/* Pilih kolom */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[11px] font-black text-secondary uppercase tracking-[0.15em]">Pilih Kolom</h4>
                  <button
                    onClick={() => setExportFields(exportFields.length === ALL_FIELDS.length ? [] : ALL_FIELDS.map((f) => f.name))}
                    className="text-xs font-black text-secondary hover:underline"
                  >
                    {exportFields.length === ALL_FIELDS.length ? 'Kosongkan' : 'Pilih Semua'}
                  </button>
                </div>
                <div className={`grid ${exportExpanded ? 'sm:grid-cols-2' : ''} gap-3`}>
                  {SECTIONS.map((section) => {
                    const namesInSection = section.fields.map((f) => f.name);
                    const allChecked = namesInSection.every((n) => exportFields.includes(n));
                    return (
                      <div key={section.title} className="bg-slate-50 rounded-xl p-3">
                        <label className="flex items-center gap-2 mb-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={allChecked}
                            onChange={() =>
                              setExportFields((prev) =>
                                allChecked ? prev.filter((n) => !namesInSection.includes(n)) : [...new Set([...prev, ...namesInSection])]
                              )
                            }
                          />
                          <span className="text-xs font-black text-slate-600 uppercase tracking-wider">{section.title}</span>
                        </label>
                        <div className="grid grid-cols-2 gap-1.5 pl-6">
                          {section.fields.map((f) => (
                            <label key={f.name} className="flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer">
                              <input type="checkbox" checked={exportFields.includes(f.name)} onChange={() => toggleValue(setExportFields, f.name)} />
                              {f.label}
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-secondary/5 border border-secondary/20 rounded-xl p-3 text-xs font-bold text-slate-600">
                {exportMatchedItems.length} siswa • {exportFields.length} kolom akan diexport
              </div>
            </div>
            <ModalFooter>
              <div className="flex gap-3">
                <button onClick={() => setExportOpen(false)} className="flex-1 py-3.5 rounded-2xl bg-slate-100 text-slate-600 font-black text-sm hover:bg-slate-200 transition-all">Batal</button>
                <button
                  onClick={handleExportConfirm}
                  disabled={exportMatchedItems.length === 0 || exportFields.length === 0}
                  className="flex-1 bg-slate-900 text-white py-3.5 rounded-2xl font-black text-sm hover:bg-black transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Download size={16} /> Export {exportMatchedItems.length} Siswa
                </button>
              </div>
            </ModalFooter>
          </Modal>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast.show && (
          <ToastNotification
            toast={toast}
            onClose={() => setToast({ show: false, message: '', type: 'success', title: '' })}
          />
        )}
      </AnimatePresence>

      {/* Modal Generator ID Card Siswa */}
      <StudentIdCardModal
        isOpen={idCardModalOpen}
        onClose={() => setIdCardModalOpen(false)}
        initialStudent={idCardStudent}
        students={filtered}
        allStudents={items}
        activeGrade={activeGrade}
        selectedStudents={(items || []).filter((s) => checkedIds.includes(s.id))}
      />

      {/* Modal Editor Posisi, Zoom & Pratinjau Lingkaran Foto Siswa */}
      <PhotoAdjustModal
        isOpen={photoAdjustOpen}
        imageUrl={editing?.form?.foto_siswa || ''}
        studentName={editing?.form?.nama_siswa || 'Siswa'}
        onClose={() => setPhotoAdjustOpen(false)}
        onSaveFile={(adjustedFile) => handleStudentPhotoUpload(adjustedFile, false)}
      />

      {/* Modal Batch Latar Merah Pas Foto Resmi Siswa (AI) */}
      <AnimatePresence>
        {batchAutoRedOpen && (
          <Modal
            title="Ubah Latar Belakang Foto Siswa ke Merah Resmi (AI)"
            onClose={() => {
              if (batchRunning) {
                if (window.confirm('Proses batch sedang berjalan. Hentikan proses?')) {
                  batchCancelledRef.current = true;
                  setBatchAutoRedOpen(false);
                }
              } else {
                setBatchAutoRedOpen(false);
              }
            }}
          >
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-950 flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 shrink-0">
                  <Sparkles size={20} />
                </div>
                <div className="text-xs space-y-1">
                  <p className="font-black text-rose-900 text-sm">Standar Pas Foto Resmi Merah Studio (#b91c1c)</p>
                  <p className="text-rose-800 leading-relaxed">
                    AI Google MediaPipe akan mendeteksi siluet tubuh siswa, memotong latar belakang yang berwarna-warni, dan menggantinya dengan latar belakang merah standar Dukcapil/Ijazah tanpa merusak kualitas foto.
                  </p>
                </div>
              </div>

              {!batchRunning ? (
                <>
                  <div className="space-y-3">
                    <label className="text-xs font-black uppercase text-slate-500 tracking-wider">
                      Pilih Lingkup Siswa yang Ingin Diproses:
                    </label>

                    {/* Pilihan 1: Seluruh Siswa Sekolah */}
                    <button
                      type="button"
                      onClick={() => setBatchScope('all')}
                      className={`w-full p-3.5 rounded-xl border-2 text-left transition-all flex items-center justify-between ${
                        batchScope === 'all'
                          ? 'border-rose-600 bg-rose-50 text-rose-900 shadow-sm ring-1 ring-rose-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <p className="font-black text-sm flex items-center gap-1.5">
                          <Sparkles size={15} className="text-rose-600" />
                          Semua Kelas (TK s.d. SD 6)
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Proses seluruh siswa sekolah dari TK sampai SD 6
                        </p>
                      </div>
                      <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 shrink-0 ml-2">
                        {(items || []).filter((s) => s.foto_siswa).length} / {(items || []).length} Foto
                      </span>
                    </button>

                    {/* Pilihan 2: Pilih Kelas Tertentu (TK, SD 1, SD 2, SD 3, SD 4, SD 5, SD 6) */}
                    <div>
                      <p className="text-[11px] font-bold text-slate-500 mb-2">Atau pilih kelas tertentu saja:</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {GRADES.filter((g) => g !== 'Tamat').map((grade) => {
                          const countWithPhoto = (items || []).filter((s) => s.kelas === grade && s.foto_siswa).length;
                          const countTotal = (items || []).filter((s) => s.kelas === grade).length;
                          const isSelected = batchScope === grade;
                          return (
                            <button
                              key={grade}
                              type="button"
                              onClick={() => setBatchScope(grade)}
                              className={`p-2.5 rounded-xl border-2 text-center transition-all ${
                                isSelected
                                  ? 'border-rose-600 bg-rose-50 text-rose-900 font-black shadow-xs ring-1 ring-rose-600'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 font-bold'
                              }`}
                            >
                              <div className="text-xs font-black">{grade}</div>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                {countWithPhoto} / {countTotal} foto
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                    <AlertTriangle size={16} className="shrink-0 text-amber-600" />
                    <span>Foto baru akan otomatis disimpan ke database & Cloudflare R2 dalam format WebP 3:4.</span>
                  </div>
                </>
              ) : (
                <div className="py-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-black">
                    <span className="text-slate-600">
                      Memproses: <span className="text-rose-700">{batchProgress.studentName || 'Menyiapkan...'}</span>
                    </span>
                    <span className="text-rose-700">
                      {batchProgress.current} / {batchProgress.total} ({Math.round((batchProgress.current / (batchProgress.total || 1)) * 100)}%)
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="h-full bg-gradient-to-r from-rose-500 to-rose-700 transition-all duration-300 rounded-full"
                      style={{ width: `${Math.round((batchProgress.current / (batchProgress.total || 1)) * 100)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold pt-1">
                    <span className="text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 size={13} /> {batchProgress.successCount} berhasil
                    </span>
                    {batchProgress.failCount > 0 && (
                      <span className="text-rose-600 flex items-center gap-1">
                        <XCircle size={13} /> {batchProgress.failCount} gagal
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <ModalFooter>
              {!batchRunning ? (
                <div className="flex items-center justify-end gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => setBatchAutoRedOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition-all"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={handleStartBatchAutoRed}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 text-white font-black text-xs hover:bg-rose-700 active:scale-95 transition-all shadow-md shadow-rose-600/20"
                  >
                    <Sparkles size={14} /> Mulai Proses AI ({batchScope === 'all' ? 'Semua Kelas' : `Kelas ${batchScope}`})
                  </button>
                </div>
              ) : (
                <div className="flex justify-end w-full">
                  <button
                    type="button"
                    onClick={() => { batchCancelledRef.current = true; }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 text-slate-700 hover:bg-rose-100 hover:text-rose-700 transition-all"
                  >
                    Hentikan Proses
                  </button>
                </div>
              )}
            </ModalFooter>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
