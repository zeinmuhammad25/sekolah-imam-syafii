import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, Move, ZoomIn, RotateCcw, Sparkles, Loader2, Check, Pencil, Eraser } from 'lucide-react';
import {
  loadImageElement,
  replacePhotoBackgroundWithRed,
  cleanStudioRedHaloPixels,
  OFFICIAL_PAS_FOTO_RED,
} from '../../services/photoSegmenter';
import { normalizeImageUrl, clearCircularPhotoCache } from '../../services/studentIdCardPdf';

const PREVIEW_W = 240;
const PREVIEW_H = 320;
const OUT_W = 450;
const OUT_H = 600;
const CIRCLE_SIZE = 136;

/**
 * Modal editor posisi (drag X/Y), zoom, auto-bersih halo merah/putih di peci,
 * kuas touch-up merah/putih, dan pratinjau langsung bentuk lingkaran ID Card (TK/SD).
 */
export default function PhotoAdjustModal({
  isOpen,
  imageUrl,
  studentName = 'Siswa',
  onClose,
  onSaveFile,
}) {
  const [loadedImg, setLoadedImg] = useState(null);
  const [loadingImg, setLoadingImg] = useState(false);
  const [processingAi, setProcessingAi] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [bgMode, setBgMode] = useState('auto'); // 'auto' | 'red' | 'white'
  const [sampledBg, setSampledBg] = useState(OFFICIAL_PAS_FOTO_RED);
  const [autoCleanHalo, setAutoCleanHalo] = useState(true);

  const [toolMode, setToolMode] = useState('move'); // 'move' | 'red' | 'white'
  const [brushSize, setBrushSize] = useState(14);
  const [brushTick, setBrushTick] = useState(0);
  const [hasBrushStrokes, setHasBrushStrokes] = useState(false);

  const canvasRectRef = useRef(null);
  const circleRef = useRef(null);
  const cleanedCanvasRef = useRef(null);
  const brushCanvasRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, baseOX: 0, baseOY: 0 });
  const paintRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const ensureBrushCanvas = useCallback(() => {
    if (!brushCanvasRef.current) {
      const c = document.createElement('canvas');
      c.width = OUT_W;
      c.height = OUT_H;
      brushCanvasRef.current = c;
    }
    return brushCanvasRef.current;
  }, []);

  const clearBrushStrokes = useCallback(() => {
    const c = brushCanvasRef.current;
    if (c) {
      c.getContext('2d').clearRect(0, 0, c.width, c.height);
    }
    setHasBrushStrokes(false);
    setBrushTick((t) => t + 1);
  }, []);

  // Muat gambar sumber, buat salinan versi auto-bersih halo, & sampel warna sudut latar
  const loadSource = useCallback(
    async (src) => {
      if (!src) return;
      setLoadingImg(true);
      setErrMsg('');
      try {
        const target = src instanceof File || src instanceof Blob ? src : normalizeImageUrl(src);
        const img = await loadImageElement(target);

        // Siapkan salinan kanvas yang sudah dibersihkan halo merah-putihnya agar slider tetap instan
        try {
          const nw = img.naturalWidth || img.width || OUT_W;
          const nh = img.naturalHeight || img.height || OUT_H;
          const scale = Math.min(1, 900 / Math.max(nw, nh));
          const cw = Math.max(1, Math.round(nw * scale));
          const ch = Math.max(1, Math.round(nh * scale));
          const cleanCanvas = document.createElement('canvas');
          cleanCanvas.width = cw;
          cleanCanvas.height = ch;
          const cctx = cleanCanvas.getContext('2d', { willReadFrequently: true });
          cctx.drawImage(img, 0, 0, cw, ch);
          const imgData = cctx.getImageData(0, 0, cw, ch);
          cleanStudioRedHaloPixels(imgData);
          cctx.putImageData(imgData, 0, 0);
          cleanedCanvasRef.current = cleanCanvas;
        } catch {
          cleanedCanvasRef.current = null;
        }

        clearBrushStrokes();
        setLoadedImg(img);
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
        setToolMode('move');

        // Sampel warna sudut kanan/kiri atas sebagai warna latar default bila sudah studio merah
        try {
          const tmp = document.createElement('canvas');
          const w = img.naturalWidth || img.width || 100;
          const h = img.naturalHeight || img.height || 100;
          tmp.width = 40;
          tmp.height = 40;
          const tctx = tmp.getContext('2d', { willReadFrequently: true });
          tctx.drawImage(img, 0, 0, w, Math.min(h, w), 0, 0, 40, 40);
          const { data } = tctx.getImageData(0, 0, 40, 40);
          const c1 = [data[(2 * 40 + 2) * 4], data[(2 * 40 + 2) * 4 + 1], data[(2 * 40 + 2) * 4 + 2]];
          const c2 = [data[(2 * 40 + 37) * 4], data[(2 * 40 + 37) * 4 + 1], data[(2 * 40 + 37) * 4 + 2]];
          const avgR = Math.round((c1[0] + c2[0]) / 2);
          const avgG = Math.round((c1[1] + c2[1]) / 2);
          const avgB = Math.round((c1[2] + c2[2]) / 2);
          if (avgR > 115 && avgR > avgG * 1.45 && avgR > avgB * 1.45) {
            setSampledBg(`rgb(${avgR}, ${avgG}, ${avgB})`);
          } else {
            setSampledBg(OFFICIAL_PAS_FOTO_RED);
          }
          tmp.width = 0;
          tmp.height = 0;
        } catch {
          setSampledBg(OFFICIAL_PAS_FOTO_RED);
        }
      } catch (err) {
        setErrMsg(err?.message || 'Gagal memuat gambar siswa.');
      } finally {
        setLoadingImg(false);
      }
    },
    [clearBrushStrokes]
  );

  useEffect(() => {
    if (isOpen && imageUrl) {
      loadSource(imageUrl);
    } else if (!isOpen) {
      setLoadedImg(null);
      cleanedCanvasRef.current = null;
      setErrMsg('');
      clearBrushStrokes();
    }
  }, [isOpen, imageUrl, loadSource, clearBrushStrokes]);

  const activeFillBg =
    bgMode === 'white'
      ? '#ffffff'
      : bgMode === 'red'
      ? OFFICIAL_PAS_FOTO_RED
      : sampledBg;

  const activeRedBrushColor =
    bgMode === 'red' ? OFFICIAL_PAS_FOTO_RED : sampledBg;

  // Render kanvas 3:4 + kanvas pratinjau bulat ID card
  const drawToTarget = useCallback(
    (ctx, outW, outH, isCircle = false) => {
      if (!loadedImg || !ctx) return;
      const sourceEl =
        autoCleanHalo && cleanedCanvasRef.current ? cleanedCanvasRef.current : loadedImg;
      const iw = sourceEl.naturalWidth || sourceEl.width;
      const ih = sourceEl.naturalHeight || sourceEl.height;
      if (!iw || !ih) return;

      ctx.clearRect(0, 0, outW, outH);
      if (isCircle) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(outW / 2, outH / 2, outW / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      }

      ctx.fillStyle = activeFillBg;
      ctx.fillRect(0, 0, outW, outH);

      // Hitung skala cover terhadap bingkai 3:4 (outW : outH = 3 : 4)
      const frameW = outW;
      const frameH = isCircle ? (outW * 4) / 3 : outH;
      const baseScale = Math.max(frameW / iw, frameH / ih);
      const effScale = baseScale * zoom;

      const dw = iw * effScale;
      const dh = ih * effScale;
      const relX = (offsetX / PREVIEW_W) * frameW;
      const relY = (offsetY / PREVIEW_H) * frameH;

      // Fokus vertikal dari atas (top ~4%) pada bingkai 3:4 agar kepala aman
      const dx = (frameW - dw) / 2 + relX;
      const dy = (frameH > dw ? 0 : Math.max(-dh * 0.05, (frameH - dh) * 0.04)) + relY;
      ctx.drawImage(sourceEl, dx, dy, dw, dh);

      // Lapisan sapuan kuas manual (merah / putih) disinkronkan di atas bingkai 3:4
      if (brushCanvasRef.current) {
        ctx.drawImage(brushCanvasRef.current, 0, 0, OUT_W, OUT_H, 0, 0, frameW, frameH);
      }

      if (isCircle) ctx.restore();
    },
    [loadedImg, autoCleanHalo, activeFillBg, zoom, offsetX, offsetY, brushTick]
  );

  useEffect(() => {
    if (!loadedImg) return;
    if (canvasRectRef.current) {
      drawToTarget(canvasRectRef.current.getContext('2d'), PREVIEW_W, PREVIEW_H, false);
    }
    if (circleRef.current) {
      drawToTarget(circleRef.current.getContext('2d'), CIRCLE_SIZE, CIRCLE_SIZE, true);
    }
  }, [loadedImg, drawToTarget]);

  const toOutCoords = (e) => {
    const rect = canvasRectRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * OUT_W;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * OUT_H;
    return { x, y };
  };

  const paintStroke = (fromX, fromY, toX, toY) => {
    const c = ensureBrushCanvas();
    const bctx = c.getContext('2d');
    const color = toolMode === 'white' ? '#f5f6f7' : activeRedBrushColor;
    const scaledDiameter = Math.max(4, (brushSize / PREVIEW_W) * OUT_W);

    bctx.save();
    bctx.strokeStyle = color;
    bctx.fillStyle = color;
    bctx.lineWidth = scaledDiameter;
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';
    bctx.shadowColor = color;
    bctx.shadowBlur = toolMode === 'white' ? 1.5 : 1;

    bctx.beginPath();
    bctx.moveTo(fromX, fromY);
    bctx.lineTo(toX, toY);
    bctx.stroke();

    if (fromX === toX && fromY === toY) {
      bctx.beginPath();
      bctx.arc(toX, toY, scaledDiameter / 2, 0, Math.PI * 2);
      bctx.fill();
    }
    bctx.restore();

    setHasBrushStrokes(true);
    setBrushTick((t) => t + 1);
  };

  const handlePointerDown = (e) => {
    if (!loadedImg) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    if (toolMode === 'red' || toolMode === 'white') {
      const { x, y } = toOutCoords(e);
      paintRef.current = { active: true, lastX: x, lastY: y };
      paintStroke(x, y, x, y);
      return;
    }

    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseOX: offsetX,
      baseOY: offsetY,
    };
  };

  const handlePointerMove = (e) => {
    if (paintRef.current.active && (toolMode === 'red' || toolMode === 'white')) {
      const { x, y } = toOutCoords(e);
      paintStroke(paintRef.current.lastX, paintRef.current.lastY, x, y);
      paintRef.current.lastX = x;
      paintRef.current.lastY = y;
      return;
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffsetX(Math.max(-160, Math.min(160, Math.round(dragRef.current.baseOX + dx))));
    setOffsetY(Math.max(-160, Math.min(160, Math.round(dragRef.current.baseOY + dy))));
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    paintRef.current.active = false;
  };

  const handleReprocessAi = async () => {
    if (!loadedImg && !imageUrl) return;
    setProcessingAi(true);
    setErrMsg('');
    try {
      const redFile = await replacePhotoBackgroundWithRed(loadedImg || imageUrl, {
        strict: true,
        forceAi: true,
      });
      await loadSource(redFile);
      setBgMode('red');
    } catch (err) {
      setErrMsg(err?.message || 'Gagal memproses ulang latar merah AI.');
    } finally {
      setProcessingAi(false);
    }
  };

  const handleSave = async () => {
    if (!loadedImg || !onSaveFile) return;
    setSaving(true);
    setErrMsg('');
    try {
      const outCanvas = document.createElement('canvas');
      outCanvas.width = OUT_W;
      outCanvas.height = OUT_H;
      drawToTarget(outCanvas.getContext('2d'), OUT_W, OUT_H, false);

      const file = await new Promise((resolve, reject) => {
        outCanvas.toBlob(
          (blob) => {
            outCanvas.width = 0;
            outCanvas.height = 0;
            if (!blob) return reject(new Error('Gagal menyimpan canvas ke WebP'));
            const safeName = String(studentName || 'siswa').toLowerCase().replace(/[^a-z0-9]+/g, '-');
            resolve(
              new File([blob], `${safeName}-adjusted-3x4.webp`, {
                type: 'image/webp',
                lastModified: Date.now(),
              })
            );
          },
          'image/webp',
          0.88
        );
      });

      clearCircularPhotoCache(imageUrl);
      await onSaveFile(file);
      onClose();
    } catch (err) {
      setErrMsg(err?.message || 'Gagal menyimpan penyesuaian foto.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[170] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Move size={18} />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-sm sm:text-base">
                Atur Posisi, Rapikan Tepi &amp; Pratinjau Foto ID Card
              </h3>
              <p className="text-xs font-bold text-slate-400 truncate max-w-[380px]">
                {studentName} •{' '}
                {toolMode === 'move'
                  ? 'Seret foto atau atur slider hingga peci & wajah pas di lingkaran'
                  : toolMode === 'red'
                  ? 'Sapukan kuas di area buram tepi kepala/telinga untuk menutup dengan merah'
                  : 'Sapukan kuas untuk memutihkan kembali tepi peci yang termakan'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || processingAi}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Kolom Kiri: Kanvas Interaktif 3:4 & Lingkaran ID Card */}
          <div className="md:col-span-6 flex flex-col items-center gap-3">
            {loadingImg ? (
              <div className="w-[240px] h-[320px] rounded-2xl bg-slate-100 flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="animate-spin" size={26} />
                <span className="text-xs font-bold">Memuat foto...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div
                  className={`relative rounded-2xl overflow-hidden shadow-md border-2 border-slate-200 touch-none ${
                    toolMode === 'move'
                      ? 'cursor-grab active:cursor-grabbing'
                      : 'cursor-crosshair'
                  }`}
                >
                  <canvas
                    ref={canvasRectRef}
                    width={PREVIEW_W}
                    height={PREVIEW_H}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="block select-none"
                  />
                  {/* Lingkaran panduan tipis agar pengguna tahu area aman kartu pelajar */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[240px] border-2 border-dashed border-white/75 rounded-full" />
                </div>

                {/* Pratinjau Lingkaran ID Card Real-Time */}
                <div className="flex items-center gap-3 bg-emerald-50/70 border border-emerald-200 rounded-2xl px-3.5 py-2.5">
                  <div className="w-[54px] h-[54px] rounded-full bg-gradient-to-br from-[#06573a] to-[#0a7a50] p-[2px] shrink-0 shadow-xs">
                    <div className="w-full h-full rounded-full overflow-hidden border border-white bg-white flex items-center justify-center">
                      <canvas
                        ref={circleRef}
                        width={CIRCLE_SIZE}
                        height={CIRCLE_SIZE}
                        className="w-full h-full block"
                      />
                    </div>
                  </div>
                  <div className="text-[11px] leading-snug text-emerald-950">
                    <p className="font-black">Pratinjau Lingkaran ID Card</p>
                    <p className="text-emerald-700 font-semibold">
                      Pastikan tepi peci bersih &amp; tidak menyentuh garis putih tepi.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Kolom Kanan: Alat Kuas, Auto De-Halo, Zoom, Posisi, Latar & AI Re-process */}
          <div className="md:col-span-6 space-y-3.5">
            {/* Pemilih Alat: Geser / Kuas Merah / Kuas Putih */}
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Alat Edit Kanvas
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setToolMode('move')}
                  className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-[11px] font-black transition-all ${
                    toolMode === 'move'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Move size={13} />
                  <span>Geser</span>
                </button>
                <button
                  type="button"
                  onClick={() => setToolMode('red')}
                  className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-[11px] font-black transition-all ${
                    toolMode === 'red'
                      ? 'border-rose-600 bg-rose-50 text-rose-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Pencil size={13} />
                  <span>Kuas Merah</span>
                </button>
                <button
                  type="button"
                  onClick={() => setToolMode('white')}
                  className={`inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-[11px] font-black transition-all ${
                    toolMode === 'white'
                      ? 'border-sky-600 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Eraser size={13} />
                  <span>Kuas Putih</span>
                </button>
              </div>

              {(toolMode === 'red' || toolMode === 'white') && (
                <div className="mt-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-black text-slate-700">
                    <span>Ukuran Kuas</span>
                    <span className="font-mono text-emerald-700">{brushSize} px</span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="34"
                    step="1"
                    value={brushSize}
                    onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
                    className="w-full accent-emerald-700 cursor-pointer"
                  />
                </div>
              )}

              {hasBrushStrokes && (
                <button
                  type="button"
                  onClick={clearBrushStrokes}
                  className="mt-1.5 text-[11px] font-black text-rose-600 hover:text-rose-800 underline"
                >
                  Hapus semua sapuan kuas
                </button>
              )}
            </div>

            {/* Toggle Otomatis Bersihkan Halo Peci / Tepi */}
            <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoCleanHalo}
                onChange={(e) => setAutoCleanHalo(e.target.checked)}
                className="mt-0.5 accent-emerald-700 rounded cursor-pointer"
              />
              <span className="text-[11px] leading-snug text-amber-950 font-bold">
                Auto Rapikan Halo Peci/Tepi{' '}
                <span className="block font-semibold text-amber-800/90">
                  Hapus bayangan merah-muda/buram otomatis di tepi peci putih &amp; kerah.
                </span>
              </span>
            </label>

            <div>
              <div className="flex justify-between text-xs font-black text-slate-700 mb-1">
                <span className="flex items-center gap-1"><ZoomIn size={13} /> Zoom Foto</span>
                <span className="font-mono text-emerald-700">{Math.round(zoom * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.65"
                max="1.8"
                step="0.01"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] font-black text-slate-700 mb-1">
                  <span>Geser X</span>
                  <span className="font-mono text-slate-600">{offsetX}</span>
                </div>
                <input
                  type="range"
                  min="-160"
                  max="160"
                  step="1"
                  value={offsetX}
                  onChange={(e) => setOffsetX(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-black text-slate-700 mb-1">
                  <span>Geser Y</span>
                  <span className="font-mono text-slate-600">{offsetY}</span>
                </div>
                <input
                  type="range"
                  min="-160"
                  max="160"
                  step="1"
                  value={offsetY}
                  onChange={(e) => setOffsetY(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-700 cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Warna Pengisi Ruang Kosong (Latar)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  ['auto', 'Otomatis'],
                  ['red', 'Merah Resmi'],
                  ['white', 'Putih'],
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setBgMode(val)}
                    className={`py-2 px-2 rounded-xl border text-xs font-black transition-all ${
                      bgMode === val
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleReprocessAi}
                disabled={processingAi || saving || loadingImg}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-black text-xs transition-all disabled:opacity-50"
              >
                {processingAi ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                <span>Proses Ulang Latar Merah AI</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setOffsetX(0);
                  setOffsetY(0);
                }}
                disabled={saving || processingAi}
                className="inline-flex items-center gap-1 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs transition-all"
              >
                <RotateCcw size={13} /> Reset Posisi
              </button>
            </div>

            {errMsg && (
              <p className="text-xs font-bold text-rose-600">{errMsg}</p>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving || processingAi}
            className="px-4 py-2 rounded-xl text-xs font-black text-slate-600 hover:bg-slate-200/70"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || processingAi || loadingImg || !loadedImg}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs shadow-md disabled:opacity-50 transition-all"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            <span>Simpan Perubahan Foto</span>
          </button>
        </div>
      </div>
    </div>
  );
}
