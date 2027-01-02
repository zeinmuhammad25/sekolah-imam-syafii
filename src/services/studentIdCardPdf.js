import { cleanStudioRedHaloPixels } from './photoSegmenter.js';

// Generator PDF & Desain Kartu Pelajar (ID Card) Siswa 1 Sisi (TK & SD)
// Ukuran Standar 9 cm x 6 cm (60 mm x 90 mm) dengan QR Code Presensi Vektor & Pas Foto Melingkar
// Desain Terpilih Resmi: Cream Pearl & Emerald/Forest 3D Gold Wave (TK-05 & SD-04), tanpa lubang gantungan & teks scan bawah

export const IDCARD_BG_PATHS = {
  tk: '/idcard/bg-tk.jpg',
  sd: '/idcard/bg-sd.jpg',
};

export const CARD_WIDTH = 60; // mm (6 cm)
export const CARD_HEIGHT = 90; // mm (9 cm)
export const CARD_RADIUS = 3.5; // mm

// Konfigurasi Resmi Sekolah Imam Syafi'i
export const SCHOOL_INFO = {
  yayasan: 'YAYASAN NASHIRUS SUNNAH PERCUT',
  sd: {
    nama: 'SD ISLAM IMAM SYAFI’I',
    npsn: '70059421',
    kepalaSekolah: 'Muhammad Khaidir, S.Pd.',
    logo: '/avatars/logo.png',
  },
  tk: {
    nama: 'TK QUR’AN IMAM SYAFI’I',
    npsn: '-',
    kepalaSekolah: 'Ustadzah Pembina TK',
    logo: '/avatars/logo-tk.png',
  },
  alamat: 'Jl. Lembaga Dusun II, Tanjung Rejo, Percut Sei Tuan, Deli Serdang',
};

// Cache in-memory untuk mempercepat render PDF massal (mencegah fetch berulang file yang sama)
const imageBase64Cache = new Map();

// Helper: Normalisasi URL gambar (agar URL absolut /uploads/ dialihkan lewat proxy same-origin di dev/prod)
export function normalizeImageUrl(url) {
  if (!url) return '';
  const s = String(url).trim();
  if (typeof window !== 'undefined' && s.includes('/uploads/')) {
    return s.replace(/^https?:\/\/[^/]+\/uploads\//, '/uploads/');
  }
  return s;
}

// Helper: Fetch gambar ke Base64 Data URL (CORS safe)
async function fetchImageAsDataUrl(url, fallbackUrl = '') {
  const normUrl = normalizeImageUrl(url);
  const normFallback = normalizeImageUrl(fallbackUrl);
  if (!normUrl && !normFallback) return null;
  const target = normUrl || normFallback;

  if (imageBase64Cache.has(target)) {
    return imageBase64Cache.get(target);
  }

  if (typeof document !== 'undefined') {
    const dataUrl = await new Promise((resolve) => {
      const processImg = (img) => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth || img.width || 300;
          canvas.height = img.naturalHeight || img.height || 400;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch (e) {
          if (normFallback && target !== normFallback) {
            fetchImageAsDataUrl(normFallback).then(resolve);
          } else {
            resolve(null);
          }
        }
      };

      // 1. Coba fetch blob terlebih dahulu
      fetch(target)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then((blob) => {
          const objectUrl = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            try {
              processImg(img);
            } finally {
              URL.revokeObjectURL(objectUrl);
            }
          };
          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            fallbackDirect();
          };
          img.src = objectUrl;
        })
        .catch(fallbackDirect);

      function fallbackDirect() {
        const directImg = new Image();
        directImg.crossOrigin = 'anonymous';
        directImg.onload = () => processImg(directImg);
        directImg.onerror = () => {
          // Jika target relatif gagal, coba URL absolut asli
          if (target === normUrl && url && url !== target) {
            const absImg = new Image();
            absImg.crossOrigin = 'anonymous';
            absImg.onload = () => processImg(absImg);
            absImg.onerror = () => {
              if (normFallback && target !== normFallback) {
                fetchImageAsDataUrl(normFallback).then(resolve);
              } else {
                resolve(null);
              }
            };
            absImg.src = url;
            return;
          }
          if (normFallback && target !== normFallback) {
            fetchImageAsDataUrl(normFallback).then(resolve);
          } else {
            resolve(null);
          }
        };
        directImg.src = target;
      }
    });

    if (dataUrl) imageBase64Cache.set(target, dataUrl);
    return dataUrl;
  }

  try {
    const res = await fetch(target);
    const blob = await res.blob();
    return new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => {
        imageBase64Cache.set(target, fr.result);
        resolve(fr.result);
      };
      fr.onerror = () => resolve(null);
      fr.readAsDataURL(blob);
    });
  } catch (err) {
    if (normFallback && target !== normFallback) {
      return fetchImageAsDataUrl(normFallback);
    }
    return null;
  }
}

// Hapus cache foto lingkaran saat admin memperbarui/menyesuaikan posisi foto siswa
export function clearCircularPhotoCache(url = '') {
  if (!url) {
    imageBase64Cache.clear();
    return;
  }
  const norm = normalizeImageUrl(url);
  imageBase64Cache.delete(norm);
  imageBase64Cache.delete(`circular_${norm}`);
  imageBase64Cache.delete(url);
  imageBase64Cache.delete(`circular_${url}`);
}

/**
 * Hitung parameter framing melingkar yang menjaga ruang kepala atas (headroom) pas foto
 * dan secara otomatis menambah padding latar merah studio bila subjek menyentuh tepi atas.
 */
export function computeCircularCropFraming({ sw, sh, isRedStudio = false, subjectTopY = null }) {
  const safeW = Math.max(1, Number(sw) || 400);
  const safeH = Math.max(1, Number(sh) || 400);
  const size = Math.min(safeW, safeH) || 400;
  const sx = Math.max(0, (safeW - size) / 2);
  // Portrait pas foto: fokuskan dari atas (hanya geser 2% bukan 22% agar peci tidak terpotong!)
  const sy = safeH > safeW ? Math.max(0, (safeH - size) * 0.02) : Math.max(0, (safeH - size) / 2);

  let scale = 1;
  let dx = 0;
  let dy = 0;

  const minHeadroom = size * 0.105;
  if (isRedStudio && Number.isFinite(subjectTopY) && subjectTopY < minHeadroom) {
    const targetTop = size * 0.115;
    const span = Math.max(size * 0.35, size - subjectTopY);
    scale = Math.max(0.82, Math.min(0.97, (size - targetTop) / span));
    const destW = size * scale;
    const destH = size * scale;
    dx = (size - destW) / 2;
    dy = size - destH; // jangkar bawah tetap rapat ke lingkaran bawah
  }

  return { size, sx, sy, scale, dx, dy };
}

// Helper: Potong foto siswa menjadi lingkaran sempurna (Circular Crop PNG) dengan Auto-Headroom Pas Foto
export async function fetchCircularImageAsDataUrl(url, fallbackUrl = '') {
  const normUrl = normalizeImageUrl(url);
  const normFallback = normalizeImageUrl(fallbackUrl);
  if (!normUrl && !normFallback) return null;
  const target = normUrl || normFallback;
  const cacheKey = `circular_${target}`;

  if (imageBase64Cache.has(cacheKey)) {
    return imageBase64Cache.get(cacheKey);
  }

  if (typeof document !== 'undefined') {
    const dataUrl = await new Promise((resolve) => {
      const processCircular = (img) => {
        try {
          const sw = img.naturalWidth || img.width || 400;
          const sh = img.naturalHeight || img.height || 400;
          const baseFrame = computeCircularCropFraming({ sw, sh });
          const { size, sx, sy } = baseFrame;

          // 1. Render square crop ke kanvas sementara untuk mendeteksi warna merah studio & tinggi peci/kepala
          const tmpCanvas = document.createElement('canvas');
          tmpCanvas.width = size;
          tmpCanvas.height = size;
          const tmpCtx = tmpCanvas.getContext('2d', { willReadFrequently: true });
          tmpCtx.drawImage(img, sx, sy, size, size, 0, 0, size, size);

          let isRedStudio = false;
          let sampledBg = '#b91c1c';
          let subjectTopY = null;

          try {
            const tmpImageData = tmpCtx.getImageData(0, 0, size, size);
            const { data } = tmpImageData;
            const pxAt = (x, y) => {
              const cx = Math.max(0, Math.min(size - 1, Math.round(x)));
              const cy = Math.max(0, Math.min(size - 1, Math.round(y)));
              const i = (cy * size + cx) * 4;
              return [data[i], data[i + 1], data[i + 2]];
            };
            const [r1, g1, b1] = pxAt(4, 4);
            const [r2, g2, b2] = pxAt(size - 5, 4);
            const cornerDiff = Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
            const looksRed = r1 > 120 && r1 > g1 * 1.55 && r1 > b1 * 1.55;

            if (looksRed && cornerDiff < 60) {
              isRedStudio = true;
              // Bersihkan kabut/halo tepi peci putih di atas latar merah secara otomatis
              cleanStudioRedHaloPixels(tmpImageData);
              tmpCtx.putImageData(tmpImageData, 0, 0);

              const bgR = Math.round((r1 + r2) / 2);
              const bgG = Math.round((g1 + g2) / 2);
              const bgB = Math.round((b1 + b2) / 2);
              sampledBg = `rgb(${bgR}, ${bgG}, ${bgB})`;

              const scanMaxY = Math.round(size * 0.14);
              const scanMinX = Math.round(size * 0.18);
              const scanMaxX = Math.round(size * 0.82);
              for (let y = 0; y < scanMaxY && subjectTopY === null; y++) {
                for (let x = scanMinX; x <= scanMaxX; x++) {
                  const idx = (y * size + x) * 4;
                  const diff = Math.abs(data[idx] - bgR) + Math.abs(data[idx + 1] - bgG) + Math.abs(data[idx + 2] - bgB);
                  if (diff > 55) {
                    subjectTopY = y;
                    break;
                  }
                }
              }
            }
          } catch {
            // Abaikan bila getImageData dibatasi
          }

          const framing = computeCircularCropFraming({ sw, sh, isRedStudio, subjectTopY });

          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');

          // Lingkaran clipping
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();

          if (framing.scale < 1 && isRedStudio) {
            ctx.fillStyle = sampledBg;
            ctx.fillRect(0, 0, size, size);
            ctx.drawImage(tmpCanvas, 0, 0, size, size, framing.dx, framing.dy, size * framing.scale, size * framing.scale);
          } else {
            ctx.drawImage(tmpCanvas, 0, 0, size, size);
          }

          tmpCanvas.width = 0;
          tmpCanvas.height = 0;
          resolve(canvas.toDataURL('image/png'));
        } catch (e) {
          if (normFallback && target !== normFallback) {
            fetchCircularImageAsDataUrl(normFallback).then(resolve);
          } else {
            resolve(null);
          }
        }
      };

      // 1. Coba fetch blob terlebih dahulu (efektif untuk proxy same-origin)
      fetch(target)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then((blob) => {
          const objectUrl = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            try {
              processCircular(img);
            } finally {
              URL.revokeObjectURL(objectUrl);
            }
          };
          img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            fallbackDirectImg();
          };
          img.src = objectUrl;
        })
        .catch(fallbackDirectImg);

      // 2. Fallback direct image element dengan anonymous crossOrigin
      function fallbackDirectImg() {
        const directImg = new Image();
        directImg.crossOrigin = 'anonymous';
        directImg.onload = () => processCircular(directImg);
        directImg.onerror = () => {
          // Jika target relatif gagal, coba URL absolut asli
          if (target === normUrl && url && url !== target) {
            const absImg = new Image();
            absImg.crossOrigin = 'anonymous';
            absImg.onload = () => processCircular(absImg);
            absImg.onerror = () => {
              if (normFallback && target !== normFallback) {
                fetchCircularImageAsDataUrl(normFallback).then(resolve);
              } else {
                resolve(null);
              }
            };
            absImg.src = url;
            return;
          }
          if (normFallback && target !== normFallback) {
            fetchCircularImageAsDataUrl(normFallback).then(resolve);
          } else {
            resolve(null);
          }
        };
        directImg.src = target;
      }
    });

    if (dataUrl) imageBase64Cache.set(cacheKey, dataUrl);
    return dataUrl;
  }

  return await fetchImageAsDataUrl(url, fallbackUrl);
}

// Helper: Ambil payload QR resmi (prioritas NIS valid 6 digit/non-placeholder, fallback ID sekolah)
export function getStudentQrPayload(student) {
  const rawNis = String(student?.nis ?? '').trim();
  const isPlaceholder = !rawNis || rawNis === '-' || rawNis.toLowerCase() === 'null' || rawNis.toLowerCase() === 'undefined';
  const validNis = isPlaceholder ? '' : rawNis;
  return validNis || String(student?.id ?? '').trim();
}

// Helper: Audit kesiapan QR/NIS sebelum cetak ID Card massal
export function analyzeStudentQrReadiness(students = []) {
  const nisBuckets = new Map();
  const missingNis = [];
  for (const s of students) {
    const rawNis = String(s?.nis ?? '').trim();
    const isMissing = !rawNis || rawNis === '-' || rawNis.toLowerCase() === 'null';
    if (isMissing) {
      missingNis.push(s);
    } else {
      if (!nisBuckets.has(rawNis)) nisBuckets.set(rawNis, []);
      nisBuckets.get(rawNis).push(s);
    }
  }
  const duplicateNis = [...nisBuckets.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([nis, list]) => ({ nis, students: list }));
  return {
    total: students.length,
    uniqueNisCount: nisBuckets.size,
    missingNis,
    duplicateNis,
    isReady: missingNis.length === 0 && duplicateNis.length === 0,
  };
}

// Helper: Gambar QR Code sebagai VEKTOR murni (doc.rect per run horizontal) agar tajam 100% tanpa blur pada DPI apa pun
export async function drawVectorQrCodeToDoc(doc, payload, qrX, qrY, qrSize) {
  const QRCode = (await import('qrcode')).default;
  const qr = QRCode.create(String(payload || '').trim() || '000000', {
    errorCorrectionLevel: 'H', // HIGH: Tahan goresan & kerusakan fisik hingga ~30%
  });
  const count = qr.modules.size;
  if (!count) return false;
  const cell = qrSize / count;
  const overlap = 0.008; // mm: mencegah celah sub-piksel antar blok di PDF viewer

  doc.setFillColor(0, 0, 0);
  for (let row = 0; row < count; row++) {
    let col = 0;
    while (col < count) {
      if (!qr.modules.get(row, col)) {
        col++;
        continue;
      }
      let endCol = col + 1;
      while (endCol < count && qr.modules.get(row, endCol)) {
        endCol++;
      }
      const rx = qrX + col * cell;
      const ry = qrY + row * cell;
      const rw = (endCol - col) * cell + overlap;
      const rh = cell + overlap;
      doc.rect(rx, ry, rw, rh, 'F');
      col = endCol;
    }
  }
  return true;
}

// Generate QR Code presensi berbasis QR data URL (untuk preview HTML modal & Zoom uji scan)
// Menggunakan payload ringkas (NIS valid / ID siswa) dengan Error Correction Level H (High: tahan goresan hingga ~30%)
export async function generateStudentQrCode(student) {
  try {
    const QRCode = (await import('qrcode')).default;
    const payload = getStudentQrPayload(student);

    return await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'H', // HIGH: Tahan goresan & kerusakan fisik hingga ~30%
      margin: 1,
      width: 512,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
  } catch (err) {
    console.error('generateStudentQrCode error:', err);
    return null;
  }
}

// Cache latar belakang beresolusi tinggi agar proses batch super cepat
let cachedSdBg = null;
let cachedTkBg = null;

// ==================== TEMPLATE SVG EKSKLUSIF 1:1 (IVORY • EMERALD • GOLD) ====================
// ==================== BACKGROUND GAMBAR RESMI EKSKLUSIF (TK-05 & SD-04) ====================
// Mengambil gambar resolusi tinggi /idcard/bg-tk.jpg & /idcard/bg-sd.jpg lalu merasterisasi ke 900x1350 JPEG (~380 DPI)
export function buildExclusiveCardBackgroundSvg(isTk = false) {
  const wave = isTk
    ? `<path d="M0,0 L355,0 C225,52 105,128 0,248 Z" fill="#055436" />
       <path d="M195,900 C365,868 505,795 600,665 L600,900 Z" fill="#055436" />`
    : `<path d="M0,0 L385,0 C275,85 110,95 0,235 Z" fill="#054d32" />
       <path d="M0,645 C120,835 375,865 600,675 L600,900 L0,900 Z" fill="#054d32" />`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900"><rect width="600" height="900" fill="#fbf8f0"/>${wave}</svg>`;
}

async function loadCardBackgroundJpeg(pathUrl) {
  if (typeof document === 'undefined') return null;
  const target = normalizeImageUrl(pathUrl);
  return await new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = 900;
        const h = 1350;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.94));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = target;
  });
}

export async function getSdCardBackgroundDataUrl() {
  if (cachedSdBg) return cachedSdBg;
  cachedSdBg = await loadCardBackgroundJpeg(IDCARD_BG_PATHS.sd);
  return cachedSdBg;
}

export async function getTkCardBackgroundDataUrl() {
  if (cachedTkBg) return cachedTkBg;
  cachedTkBg = await loadCardBackgroundJpeg(IDCARD_BG_PATHS.tk);
  return cachedTkBg;
}

// Helper gambar garis putus-putus untuk gunting / potong kartu
function drawCutGuidelines(doc, x, y, w, h) {
  doc.setDrawColor(180, 180, 180);
  doc.setLineDashPattern([2, 2], 0);
  doc.setLineWidth(0.2);
  doc.rect(x, y, w, h);
  doc.setLineDashPattern([], 0);
}

// ==================== DRAW KARTU DEPAN (CREAM PEARL & EMERALD GOLD WAVE) ====================
export async function drawCardFront(doc, student, ox, oy, isTk = false) {
  const cfg = isTk ? SCHOOL_INFO.tk : SCHOOL_INFO.sd;
  const isAkhwat = String(student.jenis_kelamin || '').toLowerCase().includes('p');
  const fallbackAvatar = isAkhwat ? '/avatars/akhwat.webp' : '/avatars/ikhwan.webp';

  // 1. Latar Belakang Resolusi Tinggi (~380 DPI) dari Desain Terpilih (/idcard/bg-tk.jpg & /idcard/bg-sd.jpg)
  const bgDataUrl = isTk
    ? await getTkCardBackgroundDataUrl()
    : await getSdCardBackgroundDataUrl();
  if (bgDataUrl) {
    try {
      doc.addImage(bgDataUrl, 'JPEG', ox, oy, CARD_WIDTH, CARD_HEIGHT);
    } catch (e) {
      console.warn('Gagal load JPEG background:', e);
    }
  } else {
    doc.setFillColor(251, 248, 240); // #fbf8f0 Cream Pearl
    doc.roundedRect(ox, oy, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS, CARD_RADIUS, 'F');
  }

  // 2. Logo Bulat Sekolah di Atas Tengah (Tanpa Lubang Gantungan)
  const logoData = await fetchImageAsDataUrl(cfg.logo);
  const logoSize = 10.4;
  const logoX = ox + (CARD_WIDTH - logoSize) / 2;
  const logoY = oy + 4.2;
  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', logoX, logoY, logoSize, logoSize);
    } catch (e) {
      console.warn('Gagal render logo sekolah:', e);
    }
  }

  // 3. Header Text: KARTU PELAJAR (Emerald Tua #053e29) & NAMA SEKOLAH (#08593c)
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(5, 62, 41); // #053e29
  doc.setFontSize(10.8);
  doc.text('KARTU PELAJAR', ox + CARD_WIDTH / 2, oy + 20.2, { align: 'center' });

  doc.setTextColor(8, 89, 60); // #08593c
  doc.setFontSize(7.1);
  doc.text(
    isTk ? 'TK QUR\'AN IMAM SYAFI\'I' : 'SD ISLAM IMAM SYAFI\'I',
    ox + CARD_WIDTH / 2,
    oy + 23.9,
    { align: 'center' }
  );

  // 4. Pas Foto Siswa Bulat Proporsional (Diameter 23.4 mm) dengan Cincin Emerald & Putih Dalam
  const photoSize = 23.4;
  const photoRadius = photoSize / 2; // 11.7 mm
  const photoCenterX = ox + CARD_WIDTH / 2;
  const photoCenterY = oy + 39.9;
  const photoX = photoCenterX - photoRadius;
  const photoY = photoCenterY - photoRadius;

  // Cincin luar hijau emerald (#06573a) + hairline putih dalam
  doc.setFillColor(6, 87, 58); // #06573a
  doc.circle(photoCenterX, photoCenterY, photoRadius + 0.72, 'F');
  doc.setFillColor(255, 255, 255);
  doc.circle(photoCenterX, photoCenterY, photoRadius + 0.28, 'F');

  const circularPhotoData = await fetchCircularImageAsDataUrl(student.foto_siswa, fallbackAvatar);
  if (circularPhotoData) {
    try {
      doc.addImage(circularPhotoData, 'PNG', photoX, photoY, photoSize, photoSize);
    } catch (e) {
      console.warn('Gagal render circular photo:', e);
    }
  }

  // 5. Data Identitas Siswa (NAMA & NISN/NIS Gelap Kontras Tinggi)
  const studentName = String(student.nama_siswa || 'NAMA SISWA').toUpperCase();
  const rawNisn = String(student.nisn || '').trim();
  const hasNisn = Boolean(rawNisn && rawNisn !== '-');
  const rawNis = String(student.nis || '').trim();
  const hasNis = Boolean(rawNis && rawNis !== '-');
  const idLabel = hasNisn ? 'NISN' : hasNis ? 'NIS' : 'NISN';
  const idValue = hasNisn ? rawNisn : hasNis ? rawNis : String(student.id || '-');

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 42, 31); // #112a1f

  const dataLeftX = ox + 10.7;
  const colonLeftX = dataLeftX + 9.4;
  const valueLeftX = dataLeftX + 11.4;

  let nameSize = 6.4;
  if (studentName.length > 26) nameSize = 5.1;
  else if (studentName.length > 19) nameSize = 5.7;

  doc.setFontSize(nameSize);
  let nameLines = doc.splitTextToSize(studentName, 33.8);
  if (nameLines.length > 2) {
    nameSize = 4.7;
    doc.setFontSize(nameSize);
    nameLines = doc.splitTextToSize(studentName, 33.8).slice(0, 2);
  }

  if (nameLines.length === 1) {
    const nameY = oy + 56.2;
    const idY = oy + 60.0;

    doc.setFontSize(nameSize);
    doc.text('NAMA', dataLeftX, nameY);
    doc.text(':', colonLeftX, nameY);
    doc.text(nameLines[0], valueLeftX, nameY);

    doc.setFontSize(6.4);
    doc.text(idLabel, dataLeftX, idY);
    doc.text(':', colonLeftX, idY);
    doc.text(String(idValue), valueLeftX, idY);
  } else {
    const line1Y = oy + 55.2;
    const line2Y = oy + 57.8;
    const idY = oy + 61.2;

    doc.setFontSize(nameSize);
    doc.text('NAMA', dataLeftX, line1Y);
    doc.text(':', colonLeftX, line1Y);
    doc.text(nameLines[0], valueLeftX, line1Y);
    doc.text(nameLines[1], valueLeftX, line2Y);

    doc.setFontSize(6.2);
    doc.text(idLabel, dataLeftX, idY);
    doc.text(':', colonLeftX, idY);
    doc.text(String(idValue), valueLeftX, idY);
  }

  // 6. Kotak Putih Rounded Berisi QR Code Presensi Vektor (Tanpa Teks Scan Bawah)
  const qrBoxSize = 18.6; // mm (84 px di 270x405)
  const qrBoxX = ox + (CARD_WIDTH - qrBoxSize) / 2;
  const qrBoxY = oy + 64.4; // 64.4 -> 83.0 mm

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(220, 203, 163); // #dccba3 warm cream border
  doc.setLineWidth(0.25);
  doc.roundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 2.0, 2.0, 'FD');

  // Gambar QR Code Vektor Murni (15.2 mm, Quiet Zone 1.7 mm di 4 sisi)
  const qrSize = 15.2;
  const qrX = ox + (CARD_WIDTH - qrSize) / 2;
  const qrY = qrBoxY + (qrBoxSize - qrSize) / 2;
  try {
    const payload = getStudentQrPayload(student);
    const drawn = await drawVectorQrCodeToDoc(doc, payload, qrX, qrY, qrSize);
    if (!drawn) {
      const qrDataUrl = await generateStudentQrCode(student);
      if (qrDataUrl) doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
    }
  } catch (e) {
    console.warn('Gagal render QR Code vektor:', e);
    const qrDataUrl = await generateStudentQrCode(student);
    if (qrDataUrl) {
      try {
        doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
      } catch {}
    }
  }
}

// ==================== CETAK SATUAN (SINGLE CARD PDF 1 HALAMAN 9x6 CM) ====================
// Ukuran Standar Resmi: 60 mm x 90 mm (6 cm x 9 cm)
export async function generateSingleCardPdf(student, isTkOverride = null) {
  const { jsPDF } = await import('jspdf');
  const isTk = isTkOverride !== null ? isTkOverride : String(student.kelas || '').toUpperCase().includes('TK');

  // Halaman 1 Saja (Single Sided: 60 x 90 mm)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [CARD_WIDTH, CARD_HEIGHT],
  });

  await drawCardFront(doc, student, 0, 0, isTk);

  const cleanName = String(student.nama_siswa || 'siswa').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`ID_Card_9x6_${cleanName}_${student.kelas || 'SD'}.pdf`);
  return doc;
}

// ==================== CETAK MASSAL A4 (9 KARTU PER LEMBAR A4 PORTRAIT) ====================
// A4 Portrait: 210 mm x 297 mm
// Grid 3 Kolom x 3 Baris = Tepat 9 Kartu per Halaman!
// Dilengkapi jarak potong (padding) 5 mm antar kartu di semua sisi + garis putus-putus aman
export async function generateBatchA4Pdf(students, targetKelas = 'Semua', isTkOverride = null) {
  const { jsPDF } = await import('jspdf');
  if (!Array.isArray(students) || students.length === 0) {
    throw new Error('Daftar siswa kosong.');
  }

  // Format A4 Portrait: 210 mm x 297 mm
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const cardsPerPage = 9; // 3 kolom x 3 baris
  const cols = 3;
  const rows = 3;
  const gapX = 5; // mm jarak celah potong horizontal antar kartu
  const gapY = 5; // mm jarak celah potong vertikal antar kartu

  // Lebar 3 kartu + 2 celah = 3 * 60 + 2 * 5 = 190 mm. Margin kiri/kanan = (210 - 190) / 2 = 10 mm
  // Tinggi 3 kartu + 2 celah = 3 * 90 + 2 * 5 = 280 mm. Margin atas/bawah = (297 - 280) / 2 = 8.5 mm
  const marginX = (210 - (cols * CARD_WIDTH + (cols - 1) * gapX)) / 2;
  const marginY = (297 - (rows * CARD_HEIGHT + (rows - 1) * gapY)) / 2;

  for (let idx = 0; idx < students.length; idx++) {
    const student = students[idx];
    const isTk = isTkOverride !== null ? isTkOverride : String(student.kelas || targetKelas || '').toUpperCase().includes('TK');
    const posInPage = idx % cardsPerPage;

    if (idx > 0 && posInPage === 0) {
      doc.addPage('a4', 'portrait');
    }

    const col = posInPage % cols;
    const row = Math.floor(posInPage / cols);

    const x = marginX + col * (CARD_WIDTH + gapX);
    const y = marginY + row * (CARD_HEIGHT + gapY);

    // 1. Gambar Garis Potong (Cutting Line) di sekeliling kartu dengan garis putus-putus
    drawCutGuidelines(doc, x, y, CARD_WIDTH, CARD_HEIGHT);

    // 2. Gambar Sisi Depan Kartu
    await drawCardFront(doc, student, x, y, isTk);
  }

  const cleanGrade = String(targetKelas || 'Kelas').replace(/[^a-zA-Z0-9]/g, '_');
  doc.save(`ID_Cards_A4_9x6_Grid9_${cleanGrade}_${students.length}_Siswa.pdf`);
  return doc;
}

// Helper mengambil acak N siswa aktif secara seimbang dari TK dan SD untuk sample testing print (default 40 kartu = 5 lembar A4)
export function pickRandomSampleStudents(allStudents = [], targetCount = 40) {
  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const active = (allStudents || []).filter((s) => {
    if (!s) return false;
    const status = String(s.status || 'Aktif').trim().toLowerCase();
    const kelas = String(s.kelas || '').trim().toUpperCase();
    return status === 'aktif' && kelas !== 'TAMAT';
  });

  const tkPool = shuffle(active.filter((s) => String(s.kelas || '').toUpperCase().includes('TK')));
  const sdPool = shuffle(active.filter((s) => !String(s.kelas || '').toUpperCase().includes('TK')));

  const half = Math.floor(targetCount / 2);
  let tkPick = tkPool.slice(0, half);
  let sdPick = sdPool.slice(0, targetCount - tkPick.length);

  // Jika salah satu jenjang kurang dari setengah, penuhi dari jenjang lain agar mendekati targetCount
  if (tkPick.length + sdPick.length < targetCount) {
    const need = targetCount - (tkPick.length + sdPick.length);
    if (tkPool.length > tkPick.length) {
      tkPick = tkPick.concat(tkPool.slice(tkPick.length, tkPick.length + need));
    } else if (sdPool.length > sdPick.length) {
      sdPick = sdPick.concat(sdPool.slice(sdPick.length, sdPick.length + need));
    }
  }

  const gradeRank = (kelasStr) => {
    const k = String(kelasStr || '').trim().toUpperCase();
    if (k.includes('TK')) return 0;
    const m = k.match(/(\d+)/);
    if (m) return Number(m[1]);
    return 99;
  };

  return [...tkPick, ...sdPick].sort((a, b) => {
    const ra = gradeRank(a.kelas);
    const rb = gradeRank(b.kelas);
    if (ra !== rb) return ra - rb;
    const ka = String(a.kelas || '').localeCompare(String(b.kelas || ''));
    if (ka !== 0) return ka;
    return String(a.nama_siswa || '').localeCompare(String(b.nama_siswa || ''));
  });
}

// Alias untuk menjaga backward compatibility
export const generateBatchA4FoldPdf = generateBatchA4Pdf;
