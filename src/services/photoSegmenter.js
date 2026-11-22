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
      modelSelection: 1, // 1: Landscape (Cepat, stabil, dan presisi untuk portrait 3:4)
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
  } = options;

  // 1. Load elemen gambar sumber & normalisasi resolusi jika screenshot sangat besar (4K / 2K)
  const rawImg = await loadImageElement(source);
  const img = normalizeInputImage(rawImg);

  try {
    // 2. Load model AI MediaPipe
    const segmenter = await loadMediaPipeSelfieSegmentation();

    // 3. Jalankan segmentasi siluet AI antrean aman
    const segmentationResults = await runSegmenterInference(segmenter, img);

    const mask = segmentationResults.segmentationMask;

    // 4. Hitung Crop 3:4 yang proporsional (fokus wajah di area atas ~22%)
    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    const targetRatio = targetWidth / targetHeight; // 0.75
    const imgRatio = imgW / imgH;
    let sWidth, sHeight, sx, sy;

    if (imgRatio > targetRatio) {
      sHeight = imgH;
      sWidth = imgH * targetRatio;
      sx = (imgW - sWidth) / 2;
      sy = 0;
    } else {
      sWidth = imgW;
      sHeight = imgW / targetRatio;
      sx = 0;
      sy = Math.max(0, (imgH - sHeight) * 0.22);
    }

    // Skala koordinat jika dimensi mask berbeda dari img asli
    const maskW = mask.width || imgW;
    const maskH = mask.height || imgH;
    const scaleX = maskW / imgW;
    const scaleY = maskH / imgH;

    // 5. Canvas Pembantu: Isolasi Siluet Tubuh Manusia (Transparent Cutout)
    const personCanvas = document.createElement('canvas');
    personCanvas.width = targetWidth;
    personCanvas.height = targetHeight;
    const personCtx = personCanvas.getContext('2d');

    // A. Gambar mask segmentasi
    personCtx.drawImage(
      mask,
      sx * scaleX, sy * scaleY, sWidth * scaleX, sHeight * scaleY,
      0, 0, targetWidth, targetHeight
    );

    // B. Potong siluet dengan mode source-in (hanya piksel tubuh siswa yang dipertahankan)
    personCtx.globalCompositeOperation = 'source-in';
    personCtx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);

    // 6. Canvas Akhir: Gabungkan dengan Latar Belakang Merah Pas Foto
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = targetWidth;
    finalCanvas.height = targetHeight;
    const finalCtx = finalCanvas.getContext('2d');

    // A. Isi Latar Belakang Merah Solid
    finalCtx.fillStyle = bgColor;
    finalCtx.fillRect(0, 0, targetWidth, targetHeight);

    // B. Tempelkan Siluet Siswa di Atas Latar Merah
    finalCtx.globalCompositeOperation = 'source-over';
    finalCtx.drawImage(personCanvas, 0, 0, targetWidth, targetHeight);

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
    const targetRatio = targetWidth / targetHeight;
    const imgRatio = imgW / imgH;
    let sWidth, sHeight, sx, sy;

    if (imgRatio > targetRatio) {
      sHeight = imgH;
      sWidth = imgH * targetRatio;
      sx = (imgW - sWidth) / 2;
      sy = 0;
    } else {
      sWidth = imgW;
      sHeight = imgW / targetRatio;
      sx = 0;
      sy = Math.max(0, (imgH - sHeight) * 0.22);
    }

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
