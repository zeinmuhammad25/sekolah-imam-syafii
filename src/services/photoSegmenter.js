// Service AI: Deteksi Siluet Wajah/Tubuh Siswa & Ganti Latar Belakang Otomatis ke Merah Pas Foto Resmi
// Menggunakan Google MediaPipe Selfie Segmentation (Neural Network WASM - 100% Client-Side & Gratis)

const MEDIAPIPE_CDN_JS = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js';
const MEDIAPIPE_CDN_ASSETS = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/';

// Warna Merah Resmi Pas Foto Indonesia (Standar Ijazah / KTP / Dukcapil: Red 700 #b91c1c)
export const OFFICIAL_PAS_FOTO_RED = '#b91c1c';

let segmenterInstance = null;
let segmenterLoadingPromise = null;
// Queue antrean inferensi untuk mencegah race condition callback onResults pada singleton instance
let inferenceQueue = Promise.resolve();

// Helper: Load library MediaPipe secara on-demand (lazy load)
export async function loadMediaPipeSelfieSegmentation() {
  if (typeof window === 'undefined') return null;
  if (segmenterInstance) return segmenterInstance;
  if (segmenterLoadingPromise) return segmenterLoadingPromise;

  segmenterLoadingPromise = (async () => {
    // 1. Pastikan script JS termuat di browser
    if (!window.SelfieSegmentation) {
      await new Promise((resolve, reject) => {
        const existingScript = document.querySelector(`script[src="${MEDIAPIPE_CDN_JS}"]`);
        if (existingScript) {
          existingScript.addEventListener('load', resolve);
          existingScript.addEventListener('error', reject);
          return;
        }

        const script = document.createElement('script');
        script.src = MEDIAPIPE_CDN_JS;
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve();
        script.onerror = (e) => reject(new Error('Gagal mengunduh modul AI MediaPipe dari CDN: ' + String(e)));
        document.head.appendChild(script);
      });
    }

    // 2. Inisialisasi Instance Segmenter
    const segmenter = new window.SelfieSegmentation({
      locateFile: (file) => `${MEDIAPIPE_CDN_ASSETS}${file}`,
    });

    segmenter.setOptions({
      modelSelection: 0, // 0: Square 256x256 (resolusi vertikal hampir 2x lebih tajam untuk pasfoto portrait 3:4)
    });

    await segmenter.initialize();

    // 3. Warm-up inference: MediaPipe mengunduh file TFLite (249KB) dan meng-compile WebGL shaders pada send() pertama.
    // Lakukan pemanasan dengan dummy canvas kecil 64x64 agar gambar siswa pertama langsung sukses tanpa cold-start glitch.
    try {
      const dummyCanvas = document.createElement('canvas');
      dummyCanvas.width = 64;
      dummyCanvas.height = 64;
      const dCtx = dummyCanvas.getContext('2d');
      dCtx.fillStyle = '#ffffff';
      dCtx.fillRect(0, 0, 64, 64);

      await new Promise((resolve) => {
        const timeout = setTimeout(() => {
          console.warn('MediaPipe warm-up timeout (fallback non-blocking)');
          resolve();
        }, 5000);

        segmenter.onResults(() => {
          clearTimeout(timeout);
          resolve();
        });

        segmenter.send({ image: dummyCanvas }).catch((err) => {
          clearTimeout(timeout);
          console.warn('MediaPipe warm-up send notice:', err);
          resolve();
        });
      });

      dummyCanvas.width = 0;
      dummyCanvas.height = 0;
    } catch (e) {
      console.warn('MediaPipe warm-up notice:', e);
    }

    segmenterInstance = segmenter;
    return segmenter;
  })();

  return segmenterLoadingPromise;
}

// Menjalankan inferensi AI secara sekuensial (thread-safe queue) dengan auto-retry
function executeInference(segmenter, img) {
  const task = inferenceQueue.then(() => new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('AI Segmentation timeout (melebihi 10 detik)'));
    }, 10000);

    segmenter.onResults((results) => {
      clearTimeout(timeout);
      if (results && results.segmentationMask) {
        resolve(results);
      } else {
        reject(new Error('MediaPipe mask hasil segmentasi kosong'));
      }
    });

    segmenter.send({ image: img }).catch((err) => {
      clearTimeout(timeout);
      reject(err);
    });
  }));

  // Pertahankan queue tetap jalan meskipun ada satu item yang error
  inferenceQueue = task.catch(() => {});
  return task;
}

async function runSegmenterInference(segmenter, img, retries = 2) {
  let lastError = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await executeInference(segmenter, img);
    } catch (err) {
      lastError = err;
      console.warn(`Percobaan inferensi AI ke-${attempt} gagal:`, err);
      if (attempt < retries) {
        await new Promise((res) => setTimeout(res, 300));
      }
    }
  }
  throw lastError || new Error('Inferensi AI gagal setelah beberapa percobaan');
}

// Helper: Muat gambar dari File, Blob, atau URL menjadi HTMLImageElement
export async function loadImageElement(source) {
  // Jika sumber berupa string URL, coba fetch sebagai blob terlebih dahulu agar tidak memicu tainted canvas CORS
  if (typeof source === 'string') {
    try {
      const resp = await fetch(source, { mode: 'cors' });
      if (resp.ok) {
        const blob = await resp.blob();
        return await loadImageElement(blob);
      }
    } catch {
      // Fallback ke pemuatan elemen image langsung jika fetch gagal
    }
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    if (source instanceof File || source instanceof Blob) {
      const objUrl = URL.createObjectURL(source);
      img.onload = () => {
        // Tunda pelepasan URL agar texture GPU/WebGL & Canvas aman membaca buffer bitmap
        setTimeout(() => URL.revokeObjectURL(objUrl), 5000);
        resolve(img);
      };
      img.onerror = (e) => {
        URL.revokeObjectURL(objUrl);
        reject(e);
      };
      img.src = objUrl;
    } else if (typeof source === 'string') {
      img.onload = () => resolve(img);
      img.onerror = (e) => reject(new Error(`Gagal memuat gambar: ${source} (${e})`));
      img.src = source;
    } else if (source instanceof HTMLImageElement) {
      if (source.complete && source.naturalWidth > 0) resolve(source);
      else {
        source.onload = () => resolve(source);
        source.onerror = reject;
      }
    } else {
      reject(new Error('Format sumber gambar tidak didukung'));
    }
  });
}

// Helper: Batasi ukuran gambar sumber maksimal 1280px agar inferensi AI ringan dan hemat RAM GPU
function normalizeInputImage(img, maxDim = 1280) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h || (w <= maxDim && h <= maxDim)) return img;

  const scale = Math.min(maxDim / w, maxDim / h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Hitung crop 3:4 cerdas berbasis bounding box siluet kepala/tubuh agar wajah/peci
 * berada tepat di tengah horizontal dan memiliki ruang atas (headroom ~11%).
 */
export function computeSmartPortraitCrop(imgW, imgH, targetRatio = 0.75, bounds = null) {
  const safeW = Math.max(1, Number(imgW) || 1);
  const safeH = Math.max(1, Number(imgH) || 1);
  const imgRatio = safeW / safeH;

  let sWidth, sHeight, sx, sy;
  if (imgRatio > targetRatio) {
    sHeight = safeH;
    sWidth = safeH * targetRatio;
    const centerX = bounds && Number.isFinite(bounds.headCenterX) ? bounds.headCenterX : safeW / 2;
    sx = Math.max(0, Math.min(safeW - sWidth, centerX - sWidth / 2));
    sy = 0;
  } else {
    sWidth = safeW;
    sHeight = safeW / targetRatio;
    sx = 0;
    if (bounds && Number.isFinite(bounds.headTopY)) {
      const desiredHeadroom = sHeight * 0.11;
      sy = Math.max(0, Math.min(safeH - sHeight, bounds.headTopY - desiredHeadroom));
    } else {
      // Fokus ke area atas (6%) agar tidak memotong ujung peci/kepala seperti crop tengah
      sy = Math.max(0, (safeH - sHeight) * 0.06);
    }
  }

  return { sx, sy, sWidth, sHeight };
}

// Baca bounding box siluet manusia dari mask MediaPipe untuk orientasi kepala & ruang atas
function detectMaskSubjectBounds(mask, imgW, imgH) {
  try {
    const mw = mask.width || imgW;
    const mh = mask.height || imgH;
    const scale = Math.min(1, 240 / Math.max(mw, mh));
    const aw = Math.max(24, Math.round(mw * scale));
    const ah = Math.max(24, Math.round(mh * scale));

    const c = document.createElement('canvas');
    c.width = aw;
    c.height = ah;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(mask, 0, 0, aw, ah);
    const { data } = ctx.getImageData(0, 0, aw, ah);
    c.width = 0;
    c.height = 0;

    let minX = aw, maxX = -1, minY = ah, maxY = -1;
    for (let y = 0; y < ah; y++) {
      for (let x = 0; x < aw; x++) {
        const idx = (y * aw + x) * 4;
        const val = Math.max(data[idx], data[idx + 3]);
        if (val >= 115) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) return null;

    // Fokuskan centroid horizontal pada area kepala (38% bagian teratas dari siluet)
    const headBandBottom = minY + Math.max(4, Math.round((maxY - minY) * 0.38));
    let hMinX = aw, hMaxX = -1;
    for (let y = minY; y <= Math.min(ah - 1, headBandBottom); y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = (y * aw + x) * 4;
        if (Math.max(data[idx], data[idx + 3]) >= 125) {
          if (x < hMinX) hMinX = x;
          if (x > hMaxX) hMaxX = x;
        }
      }
    }

    const headCenterNorm = hMaxX >= hMinX ? ((hMinX + hMaxX) / 2) / aw : ((minX + maxX) / 2) / aw;
    return {
      headTopY: (minY / ah) * imgH,
      bottomY: (maxY / ah) * imgH,
      headCenterX: headCenterNorm * imgW,
      minX: (minX / aw) * imgW,
      maxX: (maxX / aw) * imgW,
    };
  } catch {
    return null;
  }
}

/**
 * Bersihkan kabut/halo merah-muda buram di sekitar peci putih, jilbab putih, atau kerah baju
 * pada pasfoto yang sudah berlatar merah studio tanpa mengubah warna kulit wajah.
 */
export function cleanStudioRedHaloPixels(imgData) {
  if (!imgData || !imgData.data) return imgData;
  const { data, width: w, height: h } = imgData;

  let bestRed = [185, 28, 28];
  let bestScore = -1;
  const stepY = Math.max(4, Math.floor(h / 28));
  const stepX = Math.max(4, Math.floor(w / 28));

  for (let y = Math.round(h * 0.08); y < Math.round(h * 0.72); y += stepY) {
    for (let x = Math.round(w * 0.05); x < Math.round(w * 0.95); x += stepX) {
      const i = (y * w + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const sc = r - Math.max(g, b);
      if (r > 125 && sc > bestScore) {
        bestScore = sc;
        bestRed = [r, g, b];
      }
    }
  }
  if (bestScore < 65) return imgData;
  const [bgR, bgG, bgB] = bestRed;

  // Salinan data asal untuk pengecekan tetangga studio red
  const src = new Uint8ClampedArray(data);
  const rad = Math.max(6, Math.round(Math.min(w, h) * 0.018));
  const hop = Math.max(2, Math.round(rad / 2));

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      const r = src[i], g = src[i + 1], b = src[i + 2];
      const distBg = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
      if (distBg < 24) continue;

      // Deteksi piksel campuran merah + putih netral (halo di pinggir peci putih / kerah)
      // Kulit wajah tidak tersentuh karena kulit memiliki selisih G - B > 22..45
      const gbDiff = Math.abs(g - b);
      if (gbDiff < 22 && r - g > 20 && r > 140) {
        let hasNearRed = false;
        for (let dy = -rad; dy <= rad && !hasNearRed; dy += hop) {
          const ny = Math.max(0, Math.min(h - 1, y + dy));
          for (let dx = -rad; dx <= rad; dx += hop) {
            const nx = Math.max(0, Math.min(w - 1, x + dx));
            const ni = (ny * w + nx) * 4;
            if (
              Math.abs(src[ni] - bgR) + Math.abs(src[ni + 1] - bgG) + Math.abs(src[ni + 2] - bgB) <
              44
            ) {
              hasNearRed = true;
              break;
            }
          }
        }
        if (!hasNearRed) continue;

        const t = Math.max(0, Math.min(1, (g - bgG) / Math.max(40, 218 - bgG)));
        if (t < 0.44) {
          const s = Math.max(0, (t - 0.33) / 0.11) * 0.28;
          const wCol = Math.min(242, Math.round((g + b) / 2 + 118));
          data[i] = Math.round(bgR * (1 - s) + wCol * s);
          data[i + 1] = Math.round(bgG * (1 - s) + wCol * s);
          data[i + 2] = Math.round(bgB * (1 - s) + wCol * s);
        } else {
          const boost = Math.min(1, (t - 0.44) / 0.14);
          const neutral = Math.round((g + b) / 2 + (232 - (g + b) / 2) * boost * 0.42);
          data[i] = Math.round(r * (1 - boost) + neutral * boost);
          data[i + 1] = Math.round(g * (1 - boost) + neutral * boost);
          data[i + 2] = Math.round(b * (1 - boost) + neutral * boost);
        }
      }
    }
  }
  return imgData;
}

// Perhalus tepi alpha berbasis warna latar asli (Chroma-Guided Edge Snapping) tanpa membakar putih peci jadi pink
function refineSilhouetteEdgesAndDetectHeadroom(ctx, origCtx, width, height) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const origData = origCtx.getImageData(0, 0, width, height).data;
  const { data } = imgData;

  // Hitung rata-rata warna latar belakang dari area mask alpha < 25 agar tepi wall mudah dipisahkan
  let bgSumR = 0, bgSumG = 0, bgSumB = 0, bgCount = 0;
  for (let y = 0; y < Math.round(height * 0.65); y += 2) {
    for (let x = 0; x < width; x += 2) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 24) {
        bgSumR += origData[i];
        bgSumG += origData[i + 1];
        bgSumB += origData[i + 2];
        bgCount += 1;
      }
    }
  }
  const hasBgSample = bgCount > 30;
  const wallR = hasBgSample ? bgSumR / bgCount : 240;
  const wallG = hasBgSample ? bgSumG / bgCount : 240;
  const wallB = hasBgSample ? bgSumB / bgCount : 240;

  let fgTopY = height;
  let fgBottomY = -1;
  let fgHeadSumX = 0;
  let fgHeadCount = 0;
  const headScanLimitY = Math.round(height * 0.45);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const a = data[i + 3];
      if (a <= 0) continue;

      const r = data[i], g = data[i + 1], b = data[i + 2];
      let newA = a;
      if (a < 58) {
        newA = 0;
      } else if (a < 232) {
        // Snapping tepi: bandingkan kedekatan warna piksel terhadap latar dinding asli
        const distWall = Math.abs(r - wallR) + Math.abs(g - wallG) + Math.abs(b - wallB);
        if (hasBgSample && distWall < 28 && a < 165) {
          newA = 0;
        } else {
          // Kurva smoothstep tegas agar tepi peci/baju tajam (1-1.5px AA) tanpa mengotori warna putih peci
          const norm = Math.max(0, Math.min(1, (a - 58) / 140));
          newA = Math.round((norm * norm * (3 - 2 * norm)) * 255);
        }
      }
      data[i + 3] = newA;

      if (newA >= 165) {
        if (y < fgTopY) fgTopY = y;
        if (y > fgBottomY) fgBottomY = y;
        if (y <= headScanLimitY) {
          fgHeadSumX += x;
          fgHeadCount += 1;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (fgBottomY < 0) return null;

  return {
    fgTopY,
    fgBottomY,
    fgHeadCenterX: fgHeadCount > 0 ? fgHeadSumX / fgHeadCount : width / 2,
  };
}

/**
 * Memotong background foto siswa dan menggantinya dengan warna merah studio pas foto resmi.
 * Output: File objek berformat WebP (rasio 3:4, ukuran 450x600 px).
 *
 * @param {File|Blob|string|HTMLImageElement} source Gambar asal
 * @param {Object} options Opsi kustomisasi
 * @param {string} options.bgColor Warna latar (default: #b91c1c)
 * @param {number} options.targetWidth Lebar target (default: 450)
 * @param {number} options.targetHeight Tinggi target (default: 600)
 * @param {number} options.quality Kualitas WebP (default: 0.85)
 * @returns {Promise<File>} File gambar baru dengan latar merah
 */
export async function replacePhotoBackgroundWithRed(source, options = {}) {
  const {
    bgColor = OFFICIAL_PAS_FOTO_RED,
    targetWidth = 450,
    targetHeight = 600,
    quality = 0.85,
    filename = 'pas-foto-merah.webp',
    strict = false,
    forceAi = false,
  } = options;

  // 1. Load elemen gambar sumber & normalisasi resolusi jika screenshot sangat besar (4K / 2K)
  const rawImg = await loadImageElement(source);
  const img = normalizeInputImage(rawImg);

  try {
    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;

    // Jika input sudah berupa pasfoto berlatar merah studio (dan tidak dipaksa re-AI),
    // bersihkan halo tepi peci/baju & pastikan headroom tanpa merusak kontur wajah lewat segmentasi ulang.
    if (!forceAi) {
      const checkCanvas = document.createElement('canvas');
      checkCanvas.width = targetWidth;
      checkCanvas.height = targetHeight;
      const checkCtx = checkCanvas.getContext('2d', { willReadFrequently: true });
      const { sx: csx, sy: csy, sWidth: csw, sHeight: csh } = computeSmartPortraitCrop(
        imgW,
        imgH,
        targetWidth / targetHeight,
        null
      );
      checkCtx.drawImage(img, csx, csy, csw, csh, 0, 0, targetWidth, targetHeight);
      const cImgData = checkCtx.getImageData(0, 0, targetWidth, targetHeight);
      const cd = cImgData.data;
      const pxL = (4 * targetWidth + 4) * 4;
      const pxR = (4 * targetWidth + (targetWidth - 5)) * 4;
      const looksAlreadyRed =
        cd[pxL] > 125 && cd[pxL] > cd[pxL + 1] * 1.55 && cd[pxL] > cd[pxL + 2] * 1.55 &&
        cd[pxR] > 125 && cd[pxR] > cd[pxR + 1] * 1.55 && cd[pxR] > cd[pxR + 2] * 1.55 &&
        Math.abs(cd[pxL] - cd[pxR]) < 50;

      if (looksAlreadyRed) {
        cleanStudioRedHaloPixels(cImgData);
        checkCtx.putImageData(cImgData, 0, 0);
        return await new Promise((resolve, reject) => {
          checkCanvas.toBlob(
            (blob) => {
              checkCanvas.width = 0;
              checkCanvas.height = 0;
              if (!blob) return reject(new Error('Gagal menyimpan pas foto'));
              const cleanName = filename.replace(/\.[^/.]+$/, '');
              resolve(new File([blob], `${cleanName}-latar-merah.webp`, { type: 'image/webp', lastModified: Date.now() }));
            },
            'image/webp',
            quality
          );
        });
      }
      checkCanvas.width = 0;
      checkCanvas.height = 0;
    }

    // 2. Load model AI MediaPipe
    const segmenter = await loadMediaPipeSelfieSegmentation();

    // 3. Jalankan segmentasi siluet AI antrean aman
    const segmentationResults = await runSegmenterInference(segmenter, img);

    const mask = segmentationResults.segmentationMask;

    // 4. Deteksi posisi kepala & hitung Crop 3:4 yang terpusat & aman headroom
    const targetRatio = targetWidth / targetHeight; // 0.75
    const bounds = detectMaskSubjectBounds(mask, imgW, imgH);
    const { sx, sy, sWidth, sHeight } = computeSmartPortraitCrop(imgW, imgH, targetRatio, bounds);

    // Skala koordinat jika dimensi mask berbeda dari img asli
    const maskW = mask.width || imgW;
    const maskH = mask.height || imgH;
    const scaleX = maskW / imgW;
    const scaleY = maskH / imgH;

    // 5. Canvas Pembantu: Simpan versi crop asal (untuk sampling warna dinding) + Cutout Siluet
    const origCropCanvas = document.createElement('canvas');
    origCropCanvas.width = targetWidth;
    origCropCanvas.height = targetHeight;
    const origCropCtx = origCropCanvas.getContext('2d', { willReadFrequently: true });
    origCropCtx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);

    const personCanvas = document.createElement('canvas');
    personCanvas.width = targetWidth;
    personCanvas.height = targetHeight;
    const personCtx = personCanvas.getContext('2d', { willReadFrequently: true });

    // A. Gambar mask segmentasi
    personCtx.drawImage(
      mask,
      sx * scaleX, sy * scaleY, sWidth * scaleX, sHeight * scaleY,
      0, 0, targetWidth, targetHeight
    );

    // B. Potong siluet dengan mode source-in (hanya piksel tubuh siswa yang dipertahankan)
    personCtx.globalCompositeOperation = 'source-in';
    personCtx.drawImage(origCropCanvas, 0, 0, targetWidth, targetHeight);

    // C. Bersihkan halo tepi berbasis warna dinding asli & ukur headroom aktual
    const fgMetrics = refineSilhouetteEdgesAndDetectHeadroom(personCtx, origCropCtx, targetWidth, targetHeight);
    origCropCanvas.width = 0;
    origCropCanvas.height = 0;

    // 6. Canvas Akhir: Gabungkan dengan Latar Belakang Merah Pas Foto + Jamin Ruang Kepala (Headroom)
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = targetWidth;
    finalCanvas.height = targetHeight;
    const finalCtx = finalCanvas.getContext('2d', { willReadFrequently: true });

    // A. Isi Latar Belakang Merah Solid
    finalCtx.fillStyle = bgColor;
    finalCtx.fillRect(0, 0, targetWidth, targetHeight);

    // B. Tempelkan Siluet Siswa di Atas Latar Merah (beri headroom aman >= 11% bila foto asli terlalu mepet atas)
    finalCtx.globalCompositeOperation = 'source-over';
    const minSafeHeadroom = Math.round(targetHeight * 0.11); // ~66 px
    if (fgMetrics && fgMetrics.fgTopY < minSafeHeadroom) {
      const availableBottomGap = Math.max(0, targetHeight - 1 - fgMetrics.fgBottomY);
      const neededDrop = minSafeHeadroom - fgMetrics.fgTopY;
      if (availableBottomGap >= neededDrop) {
        finalCtx.drawImage(personCanvas, 0, 0, targetWidth, targetHeight - neededDrop, 0, neededDrop, targetWidth, targetHeight - neededDrop);
      } else {
        const span = Math.max(100, targetHeight - fgMetrics.fgTopY);
        const fitScale = Math.max(0.78, Math.min(0.98, (targetHeight - minSafeHeadroom) / span));
        const destW = targetWidth * fitScale;
        const destH = targetHeight * fitScale;
        const destX = (targetWidth - destW) / 2;
        const destY = targetHeight - destH; // jangkar rapat ke bawah agar badan tidak melayang
        finalCtx.drawImage(personCanvas, destX, destY, destW, destH);
      }
    } else {
      finalCtx.drawImage(personCanvas, 0, 0, targetWidth, targetHeight);
    }

    // C. Bersihkan sisa halo tipis tepi peci putih di atas merah studio sebelum export
    try {
      const finalData = finalCtx.getImageData(0, 0, targetWidth, targetHeight);
      cleanStudioRedHaloPixels(finalData);
      finalCtx.putImageData(finalData, 0, 0);
    } catch {}

    // 7. Ekspor Hasil ke WebP
    return await new Promise((resolve, reject) => {
      finalCanvas.toBlob(
        (blob) => {
          // Langsung bersihkan kanvas agar memori tekstur GPU segera dibebaskan
          try {
            personCanvas.width = 0;
            personCanvas.height = 0;
            finalCanvas.width = 0;
            finalCanvas.height = 0;
          } catch {
            // Abaikan jika sudah dibersihkan
          }

          if (!blob) return reject(new Error('Gagal mengekspor canvas ke WebP'));
          const cleanName = filename.replace(/\.[^/.]+$/, '');
          const file = new File([blob], `${cleanName}-latar-merah.webp`, {
            type: 'image/webp',
            lastModified: Date.now(),
          });
          resolve(file);
        },
        'image/webp',
        quality
      );
    });
  } catch (err) {
    console.warn('AI Cutout gagal/fallback:', err);
    if (strict) {
      throw err;
    }
    // Fallback darurat: Jika AI gagal/koneksi CDN offline, gunakan crop 3:4 biasa tanpa error crash
    return await fallbackCropAndCompress(img, targetWidth, targetHeight, quality, filename);
  }
}

// Fallback jika browser offline atau CDN MediaPipe tidak terjangkau
function fallbackCropAndCompress(img, targetWidth = 450, targetHeight = 600, quality = 0.85, filename = 'foto.webp') {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');

    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    const { sx, sy, sWidth, sHeight } = computeSmartPortraitCrop(imgW, imgH, targetWidth / targetHeight, null);

    ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);

    canvas.toBlob(
      (blob) => {
        const cleanName = filename.replace(/\.[^/.]+$/, '');
        if (!blob) {
          // Fallback kedua jika webp tidak didukung
          canvas.toBlob((pngBlob) => {
            const fallbackFile = new File([pngBlob || new Blob()], `${cleanName}-3x4.png`, {
              type: 'image/png',
              lastModified: Date.now(),
            });
            resolve(fallbackFile);
          }, 'image/png');
          return;
        }
        const file = new File([blob], `${cleanName}-3x4.webp`, {
          type: 'image/webp',
          lastModified: Date.now(),
        });
        resolve(file);
      },
      'image/webp',
      quality
    );
  });
}
