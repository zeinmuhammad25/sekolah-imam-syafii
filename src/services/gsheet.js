import { replacePhotoBackgroundWithRed } from './photoSegmenter';

/**
 * Service API ke backend Cloudflare Pages Functions -> D1/R2 (bekas: Apps Script + Google Sheets).
 * Semua endpoint di bawah relatif (/api/*) karena Functions berjalan di domain yang sama
 * dengan situs ini -- lihat d1/README.md untuk arsitektur & cara migrasi.
 */

// Google Sheets serializes date cells as ISO (e.g. 2026-07-05T17:00:00.000Z).
// Format to plain YYYY-MM-DD in Jakarta time so the day matches what's typed in the sheet.
// (Kolom tanggal di D1 dipertahankan format yang sama supaya fungsi ini tetap berlaku apa adanya.)
export const formatSheetDate = (d) => {
  if (typeof d !== 'string' || !d.includes('T')) return d;
  return new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
};

// Sama seperti formatSheetDate, tapi tampil DD/MM/YYYY (dipakai Data Siswa untuk tanggal_lahir).
export const formatSheetDateDMY = (d) => {
  const iso = formatSheetDate(d);
  const m = typeof iso === 'string' && iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || '');
};

// Terima link YouTube dalam format apapun (watch?v=, youtu.be/, embed/, shorts/) atau ID mentah -> ID 11 karakter.
export const extractYoutubeId = (input) => {
  const s = (input || '').trim();
  if (!s) return '';
  const m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  if (m) return m[1];
  return /^[a-zA-Z0-9_-]{11}$/.test(s) ? s : '';
};

// Snapshot seluruh data situs (publik, tanpa login) -- pengganti doGet Apps Script.
// Beberapa komponen yang memanggil bersamaan cukup berbagi 1 request (tidak dobel).
// Server mengirim ETag per versi data -> kalau belum ada perubahan, browser dapat 304
// dan memakai salinannya sendiri (cepat & hemat kuota), tapi SELALU dicek ulang ke
// server sehingga perubahan guru lain langsung terlihat.
let inflight = null;
export const fetchSchoolData = () => {
  if (inflight) return inflight;
  const p = (async () => {
    try {
      const response = await fetch('/api/data', { cache: 'no-cache' });
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error('Error fetching school data:', error);
      return null;
    } finally {
      if (inflight === p) inflight = null;
    }
  })();
  inflight = p;
  return p;
};

// Pesan standar untuk hasil mutateRow yang gagal (bentrok dgn guru lain, sudah dihapus, dst).
export const describeMutationError = (res) => {
  if (!res) return 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.';
  if (res.error) return res.error;
  if (res.conflict) return 'Data ini baru saja diubah oleh guru lain. Muat ulang lalu ulangi.';
  return 'Tidak diketahui — periksa koneksi lalu coba lagi.';
};

export const DEFAULT_PPDB_SETTINGS = {
  academicYear: '2026/2027',
  openTk: true,
  openSd: false,
};

export const parsePpdbSettings = (settingsRows = []) => {
  const out = { ...DEFAULT_PPDB_SETTINGS };
  if (!Array.isArray(settingsRows)) return out;
  for (const row of settingsRows) {
    if (!row) continue;
    if (row.key === 'ppdb_academic_year' && String(row.value || '').trim()) {
      out.academicYear = String(row.value).trim();
    } else if (row.key === 'ppdb_open_tk') {
      out.openTk = String(row.value) === '1' || String(row.value).toLowerCase() === 'true';
    } else if (row.key === 'ppdb_open_sd') {
      out.openSd = String(row.value) === '1' || String(row.value).toLowerCase() === 'true';
    }
  }
  return out;
};

export const getPpdbSettings = async () => {
  try {
    const res = await fetch('/api/ppdb', { cache: 'no-store' });
    const parsed = await safeJsonParse(res);
    if (parsed && parsed.success && parsed.settings) {
      return { success: true, settings: { ...DEFAULT_PPDB_SETTINGS, ...parsed.settings } };
    }
    return { success: false, settings: { ...DEFAULT_PPDB_SETTINGS }, error: parsed?.error };
  } catch (error) {
    console.error('Error fetching PPDB settings:', error);
    return { success: false, settings: { ...DEFAULT_PPDB_SETTINGS }, error: String(error) };
  }
};

export const updatePpdbSettings = async (settings) => {
  try {
    const res = await fetch('/api/ppdb', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(settings),
    });
    return await safeJsonParse(res);
  } catch (error) {
    console.error('Error updating PPDB settings:', error);
    return { success: false, error: String(error) };
  }
};

// Form PPDB publik (halaman utama) -- tanpa login.
export const submitPPDBForm = async (formData) => {
  try {
    const res = await fetch('/api/ppdb', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { success: false, error: 'Respons server PPDB tidak valid.' };
    }
  } catch (error) {
    console.error('Error submitting form:', error);
    return { success: false, error: String(error) };
  }
};

// Angket Orang Tua & Penjajakan Infak Pendidikan
export const submitParentSurvey = async (formData) => {
  try {
    const res = await fetch('/api/survey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });
    return await safeJsonParse(res);
  } catch (error) {
    console.error('Error submitting parent survey:', error);
    return { success: false, error: 'Gagal terhubung ke server. Periksa koneksi internet Anda.' };
  }
};

export const getParentSurveys = async () => {
  try {
    const res = await fetch('/api/survey', { credentials: 'same-origin' });
    return await safeJsonParse(res);
  } catch (error) {
    console.error('Error fetching parent surveys:', error);
    return { success: false, error: error.message, surveys: [] };
  }
};

export const deleteParentSurvey = async (id) => {
  try {
    const res = await fetch(`/api/survey?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    return await safeJsonParse(res);
  } catch (error) {
    console.error('Error deleting parent survey:', error);
    return { success: false, error: error.message };
  }
};

// Admin: tambah/edit/hapus/reorder baris (Gallery/Teachers/News/Videos/Students/
// QuestionFolders/Questions/ReportPeriods/ReportGrades/ReportAspects/ReportExtras).
// Wajib login (sesi lewat cookie HttpOnly) -- lihat functions/api/row.js.
// `expectedUpdatedAt` = versi baris yang sedang dilihat guru. Kalau guru lain sudah
// menyimpan lebih dulu, server menolak ({ conflict: true }) alih-alih menimpa diam-diam.
export const mutateRow = async ({ action, sheetName, row, id, direction, ids, expectedUpdatedAt, ops }) => {
  try {
    const res = await fetch('/api/row', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, sheetName, row, id, direction, ids, expectedUpdatedAt, ops }),
    });
    inflight = null; // data sudah berubah -> muat-ulang berikutnya wajib request baru, bukan nebeng yang lama
    if (res.status === 401) {
      sessionStorage.removeItem('isTeacherAuthenticated');
      return { success: false, error: 'Sesi login habis. Silakan login ulang lalu ulangi.' };
    }
    return await res.json();
  } catch (error) {
    console.error('mutateRow error:', error);
    return { success: false, error: String(error) };
  }
};

// Admin: simpan banyak perubahan sekaligus dalam SATU transaksi (semua tersimpan, atau
// kalau ada yang bentrok dgn guru lain -> tidak ada yang tersimpan sama sekali).
// ops: [{ action: 'add'|'update'|'delete', sheetName, id?, row?, expectedUpdatedAt? }]
// -> { success, results: [{ id, updatedAt }] }  |  { success:false, conflict, conflicts, error }
export const mutateBatch = (ops) => mutateRow({ action: 'batch', ops });

// Helper client-side image compression untuk efisiensi upload ke R2
export const compressImageBeforeUpload = (file, maxWidth = 1600, maxHeight = 1600, quality = 0.82) => {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/')) {
      return resolve(file);
    }
    // Jika file SVG atau GIF, lewati kompresi canvas agar animasi/vektor tidak rusak
    if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
      return resolve(file);
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Resize proporsional jika melampaui batas maksimum
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            maxHeight = height;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Pilih WebP jika didukung, atau JPEG dengan kualitas optimal
        const mimeType = 'image/webp';
        const dataUrl = canvas.toDataURL(mimeType, quality);
        
        // Buat file baru dari blob jika perlu, atau kembalikan object berisi dataUrl
        canvas.toBlob((blob) => {
          if (!blob) {
            return resolve(file);
          }
          const baseName = file.name.replace(/\.[^/.]+$/, '');
          const compressedFile = new File([blob], `${baseName}.webp`, {
            type: 'image/webp',
            lastModified: Date.now(),
          });
          resolve(compressedFile);
        }, 'image/webp', quality);
      };
      img.onerror = () => resolve(file);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
};

// Admin: upload foto -> Cloudflare R2 -> { success, url }. Wajib login (dengan auto-kompresi).
export const uploadImage = async (file) => {
  try {
    let processedFile = file;
    try {
      processedFile = await compressImageBeforeUpload(file);
    } catch (compErr) {
      console.warn('Image compression fallback to original:', compErr);
      processedFile = file;
    }

    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(processedFile);
    });
    const res = await fetch('/api/upload', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: dataUrl, filename: file.name || 'foto.png' }),
    });

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      if (res.status === 401) {
        return { success: false, error: 'Sesi login telah berakhir. Silakan login kembali.' };
      }
      return { success: false, error: `Server mengembalikan status ${res.status}: ${text.slice(0, 100) || 'Respons server kosong'}` };
    }
    return data;
  } catch (error) {
    console.error('uploadImage error:', error);
    return { success: false, error: String(error) };
  }
};

// Pas Foto Siswa (Rasio 3:4 Standar ID Card & Pas Foto, WebP Ultra-ringan ~30KB)
export const cropAndCompressStudentPhoto = (file, targetWidth = 450, targetHeight = 600, quality = 0.82) => {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith('image/')) {
      return resolve(file);
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');

        // Rasio 3:4 = 0.75
        const targetRatio = targetWidth / targetHeight;
        const imgRatio = img.width / img.height;
        let sWidth, sHeight, sx, sy;

        if (imgRatio > targetRatio) {
          // Gambar lebih lebar: potong kiri-kanan secara simetris
          sHeight = img.height;
          sWidth = img.height * targetRatio;
          sx = (img.width - sWidth) / 2;
          sy = 0;
        } else {
          // Gambar lebih tinggi: potong atas-bawah (fokus 25% dari atas agar kepala/wajah pas di frame)
          sWidth = img.width;
          sHeight = img.width / targetRatio;
          sx = 0;
          sy = Math.max(0, (img.height - sHeight) * 0.25);
        }

        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);

        canvas.toBlob((blob) => {
          if (!blob) return resolve(file);
          const baseName = (file.name || 'foto-siswa').replace(/\.[^/.]+$/, '');
          const compressedFile = new File([blob], `${baseName}-3x4.webp`, {
            type: 'image/webp',
            lastModified: Date.now(),
          });
          resolve(compressedFile);
        }, 'image/webp', quality);
      };
      img.onerror = () => resolve(file);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
};

export const uploadStudentPhoto = async (file, options = {}) => {
  const { autoRed = true } = options;
  try {
    let processedFile = file;
    if (autoRed) {
      try {
        processedFile = await replacePhotoBackgroundWithRed(file);
      } catch (e) {
        console.warn('AI replacePhotoBackgroundWithRed fallback:', e);
        try {
          processedFile = await cropAndCompressStudentPhoto(file);
        } catch {
          processedFile = file;
        }
      }
    } else {
      try {
        processedFile = await cropAndCompressStudentPhoto(file);
      } catch (e) {
        console.warn('Pas foto crop fallback:', e);
        processedFile = file;
      }
    }

    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(fr.result);
      fr.onerror = reject;
      fr.readAsDataURL(processedFile);
    });

    const res = await fetch('/api/upload', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: dataUrl, filename: file.name || 'foto.png' }),
    });

    const text = await res.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      if (res.status === 401) {
        return { success: false, error: 'Sesi login telah berakhir. Silakan login kembali.' };
      }
      return { success: false, error: `Server mengembalikan status ${res.status}: ${text.slice(0, 100) || 'Respons server kosong'}` };
    }
    return data;
  } catch (error) {
    console.error('uploadStudentPhoto error:', error);
    return { success: false, error: String(error) };
  }
};

export const deleteUploadedImage = async (urlOrKey) => {
  try {
    if (!urlOrKey) return { success: true };
    const key = String(urlOrKey).split('/').pop();
    const res = await fetch(`/api/upload?key=${encodeURIComponent(key)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    return await res.json();
  } catch (error) {
    console.error('deleteUploadedImage error:', error);
    return { success: false, error: String(error) };
  }
};

// Admin: pindahkan file foto KK ke folder jenjang lain di Drive (dipakai saat siswa naik kelas).
// Foto KK masih ditempel manual sebagai link Drive oleh TU (bukan lewat upload aplikasi),
// jadi di luar cakupan migrasi D1/R2 -- tetap lewat Apps Script lama.
const LEGACY_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxZeLyTT-hteg2Rv9VXI2RwC0QTcjX_PSyiDepd5s-cozdrW2V19m9OFaADc7PXrCZGPg/exec';
export const moveKKFile = async ({ fotoKkUrl, targetKelas }) => {
  try {
    const res = await fetch(LEGACY_APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ type: 'MOVE_KK_FILE', fotoKkUrl, targetKelas }),
    });
    return await res.json();
  } catch (error) {
    console.error('moveKKFile error:', error);
    return { success: false, error: String(error) };
  }
};

// ==================== Ujian Berkala & Portal Orang Tua ====================

// Guru: Ambil daftar sesi ujian berdasarkan kelas
export const fetchExamSessions = async (grade) => {
  try {
    const res = await fetch(`/api/exam?grade=${encodeURIComponent(grade || '')}`, { credentials: 'same-origin' });
    return await res.json();
  } catch (err) {
    console.error('fetchExamSessions error:', err);
    return { success: false, message: String(err) };
  }
};

// Guru: Ambil detail 1 sesi ujian + daftar siswa & nilai
export const fetchExamSessionDetail = async (sessionId) => {
  try {
    const res = await fetch(`/api/exam?sessionId=${encodeURIComponent(sessionId)}`, { credentials: 'same-origin' });
    return await res.json();
  } catch (err) {
    console.error('fetchExamSessionDetail error:', err);
    return { success: false, message: String(err) };
  }
};

// Guru: Simpan sesi ujian + nilai
export const saveExamSession = async (sessionData, grades) => {
  try {
    const res = await fetch('/api/exam', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save_session', session: sessionData, grades }),
    });
    return await res.json();
  } catch (err) {
    console.error('saveExamSession error:', err);
    return { success: false, message: String(err) };
  }
};

// Guru: Ubah status publikasi
export const toggleExamPublish = async (sessionId, isPublished) => {
  try {
    const res = await fetch('/api/exam', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_publish', sessionId, isPublished }),
    });
    return await res.json();
  } catch (err) {
    console.error('toggleExamPublish error:', err);
    return { success: false, message: String(err) };
  }
};

// Guru: Hapus sesi ujian
export const deleteExamSession = async (sessionId) => {
  try {
    const res = await fetch('/api/exam', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_session', sessionId }),
    });
    return await res.json();
  } catch (err) {
    console.error('deleteExamSession error:', err);
    return { success: false, message: String(err) };
  }
};

// Orang Tua: Layanan Portal Wali Murid
export const lookupParentStudent = async ({ q, studentId, action, kelas, authCode }) => {
  try {
    const params = new URLSearchParams();
    if (action) params.set('action', action);
    if (kelas) params.set('kelas', kelas);
    if (studentId) params.set('studentId', studentId);
    if (authCode) params.set('authCode', authCode);
    if (q) params.set('q', q);
    const res = await fetch(`/api/parent/lookup?${params.toString()}`);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const text = await res.text();
      console.warn('lookupParentStudent non-JSON response:', text.slice(0, 100));
      return {
        success: false,
        message: 'Endpoint API lokal belum terhubung. Pastikan dev server telah di-restart agar proxy Vite aktif.',
      };
    }
    return await res.json();
  } catch (err) {
    console.error('lookupParentStudent error:', err);
    return { success: false, message: String(err) };
  }
};

// ==================== Presensi / Absensi Guru ====================

export const getAttendanceToday = async (teacherId) => {
  try {
    const p = teacherId ? `?action=today&teacherId=${encodeURIComponent(teacherId)}` : '?action=today';
    const res = await fetch(`/api/attendance${p}`);
    return await res.json();
  } catch (err) {
    console.error('getAttendanceToday error:', err);
    return { success: false, error: err.message };
  }
};

export const getAttendanceRecap = async ({ month, teacherId, startDate, endDate } = {}) => {
  try {
    const params = new URLSearchParams({ action: 'recap' });
    if (startDate && endDate) {
      params.set('startDate', startDate);
      params.set('endDate', endDate);
    } else if (month) {
      params.set('month', month);
    }
    if (teacherId && teacherId !== 'ALL') {
      params.set('teacherId', teacherId);
    }
    const res = await fetch(`/api/attendance?${params.toString()}`);
    return await res.json();
  } catch (err) {
    console.error('getAttendanceRecap error:', err);
    return { success: false, error: err.message, attendances: [] };
  }
};

export const getAttendanceSettings = async () => {
  try {
    const res = await fetch('/api/attendance?action=settings');
    return await res.json();
  } catch (err) {
    console.error('getAttendanceSettings error:', err);
    return { success: false, error: err.message };
  }
};

export const saveAttendanceHolidays = async (holidays) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save_holidays', holidays }),
    });
    return await res.json();
  } catch (err) {
    console.error('saveAttendanceHolidays error:', err);
    return { success: false, error: err.message };
  }
};

export const getAttendanceTeachers = async () => {
  try {
    const res = await fetch('/api/attendance?action=teachers');
    return await res.json();
  } catch (err) {
    console.error('getAttendanceTeachers error:', err);
    return { success: false, error: err.message };
  }
};

export const submitAttendance = async (data) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (err) {
    console.error('submitAttendance error:', err);
    return { success: false, error: err.message };
  }
};

export const updateAttendanceSettings = async (settings) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    return await res.json();
  } catch (err) {
    console.error('updateAttendanceSettings error:', err);
    return { success: false, error: err.message };
  }
};

// ==================== MASTER GURU ABSENSI ====================
export const getAttendanceMembers = async () => {
  try {
    const res = await fetch('/api/attendance?action=members');
    return await res.json();
  } catch (err) {
    console.error('getAttendanceMembers error:', err);
    return { success: false, error: err.message, members: [] };
  }
};

export const addAttendanceMember = async (data) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_member', ...data }),
    });
    return await res.json();
  } catch (err) {
    console.error('addAttendanceMember error:', err);
    return { success: false, error: err.message };
  }
};

export const updateAttendanceMember = async (data) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_member', ...data }),
    });
    return await res.json();
  } catch (err) {
    console.error('updateAttendanceMember error:', err);
    return { success: false, error: err.message };
  }
};

export const deleteAttendanceMember = async (id) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_member', id }),
    });
    return await res.json();
  } catch (err) {
    console.error('deleteAttendanceMember error:', err);
    return { success: false, error: err.message };
  }
};

// ==================== ADMIN KOREKSI, RESET & INPUT MANUAL PRESENSI ====================
export const adminAddAttendanceRecord = async (data) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'admin_add_record', ...data }),
    });
    return await res.json();
  } catch (err) {
    console.error('adminAddAttendanceRecord error:', err);
    return { success: false, error: err.message };
  }
};

export const adminUpdateAttendanceRecord = async (data) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'admin_update_record', ...data }),
    });
    return await res.json();
  } catch (err) {
    console.error('adminUpdateAttendanceRecord error:', err);
    return { success: false, error: err.message };
  }
};

export const adminResetAttendanceRecord = async (item) => {
  try {
    const payload = typeof item === 'string' ? { id: item } : { id: item.id, item };
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'admin_reset_record', ...payload }),
    });
    return await res.json();
  } catch (err) {
    console.error('adminResetAttendanceRecord error:', err);
    return { success: false, error: err.message };
  }
};

export const adminDeleteAttendanceRecords = async (items) => {
  try {
    const res = await fetch('/api/attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'admin_delete_records', items }),
    });
    return await res.json();
  } catch (err) {
    console.error('adminDeleteAttendanceRecords error:', err);
    return { success: false, error: err.message };
  }
};

// ==================== PRESENSI SISWA (QR CODE & BATCH SUBMIT) ====================

export const getStudentAttendanceTodayClass = async ({ kelas, date }) => {
  try {
    const params = new URLSearchParams({ action: 'today_class' });
    if (kelas) params.set('kelas', kelas);
    if (date) params.set('date', date);
    const res = await fetch(`/api/student-attendance?${params.toString()}`);
    return await res.json();
  } catch (err) {
    console.error('getStudentAttendanceTodayClass error:', err);
    return { success: false, error: err.message, students: [], attendances: [] };
  }
};

export const submitStudentAttendanceBatch = async ({ date, kelas, submitted_by, items }) => {
  try {
    const res = await fetch('/api/student-attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'submit_batch', date, kelas, submitted_by, items }),
    });
    return await res.json();
  } catch (err) {
    console.error('submitStudentAttendanceBatch error:', err);
    return { success: false, error: err.message };
  }
};

export const getStudentAttendanceParentToday = async (studentId, date) => {
  try {
    const params = new URLSearchParams({ action: 'parent_today', studentId });
    if (date) params.set('date', date);
    const res = await fetch(`/api/student-attendance?${params.toString()}`);
    return await res.json();
  } catch (err) {
    console.error('getStudentAttendanceParentToday error:', err);
    return { success: false, error: err.message };
  }
};

export const getStudentAttendanceRecap = async ({ kelas, startDate, endDate, studentId } = {}) => {
  try {
    const params = new URLSearchParams({ action: 'recap' });
    if (kelas) params.set('kelas', kelas);
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (studentId) params.set('studentId', studentId);
    const res = await fetch(`/api/student-attendance?${params.toString()}`);
    return await res.json();
  } catch (err) {
    console.error('getStudentAttendanceRecap error:', err);
    return { success: false, error: err.message, attendances: [] };
  }
};

// ==================== MANAJEMEN USER & RBAC ====================

const safeJsonParse = async (res) => {
  try {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return { success: false, error: 'Respons server tidak berformat JSON valid.' };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
};

export const getAuthUsers = async () => {
  try {
    const res = await fetch('/api/auth/users');
    const data = await safeJsonParse(res);
    if (!data.users) data.users = [];
    return data;
  } catch (err) {
    console.error('getAuthUsers error:', err);
    return { success: false, error: err.message, users: [] };
  }
};

export const addAuthUser = async (data) => {
  try {
    const res = await fetch('/api/auth/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_user', ...data }),
    });
    return await safeJsonParse(res);
  } catch (err) {
    console.error('addAuthUser error:', err);
    return { success: false, error: err.message };
  }
};

export const updateAuthUser = async (data) => {
  try {
    const res = await fetch('/api/auth/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_user', ...data }),
    });
    return await safeJsonParse(res);
  } catch (err) {
    console.error('updateAuthUser error:', err);
    return { success: false, error: err.message };
  }
};

export const deleteAuthUser = async (id) => {
  try {
    const res = await fetch('/api/auth/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_user', id }),
    });
    return await safeJsonParse(res);
  } catch (err) {
    console.error('deleteAuthUser error:', err);
    return { success: false, error: err.message };
  }
};




