// POST /api/upload — pengganti Apps Script type:'UPLOAD' (yang menaruh file ke
// Google Drive). Sekarang ke Cloudflare R2, disajikan lewat /uploads/<key>
// (functions/uploads/[[path]].js). Dipakai dashboard-guru (AdminSection.jsx) untuk
// Gallery/Teachers/News/Videos — jadi wajib login.
import { requireSession, json } from '../_lib/auth.js';

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB — cukup untuk foto galeri/berita, cegah penyalahgunaan
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const EXT_BY_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

export async function onRequestPost({ request, env }) {
  try {
    const session = await requireSession(request, env);
    if (!session) return json({ success: false, error: 'Sesi login telah berakhir. Silakan login kembali.' }, { status: 401 });

    if (!env.BUCKET) {
      return json({ success: false, error: 'Penyimpanan R2 (BUCKET) belum terkonfigurasi di server.' }, { status: 500 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ success: false, error: 'Format data request tidak valid.' }, { status: 400 });
    }

    const dataUrl = String(body.imageBase64 || '');
    const m = dataUrl.match(/^data:([^;]+);base64,(.*)$/s);
    if (!m) return json({ success: false, error: 'Format gambar tidak valid atau kosong.' }, { status: 400 });
    const mime = m[1];
    if (!ALLOWED_MIME.has(mime)) return json({ success: false, error: 'Tipe file tidak didukung: ' + mime }, { status: 400 });

    let bytes;
    try {
      // Decode Base64 hemat memori (menghindari OOM 128MB pada Cloudflare Workers)
      const binStr = atob(m[2]);
      bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) {
        bytes[i] = binStr.charCodeAt(i);
      }
    } catch (e) {
      return json({ success: false, error: 'Data base64 gambar rusak: ' + e.message }, { status: 400 });
    }

    if (bytes.byteLength > MAX_BYTES) {
      return json({ success: false, error: `Ukuran file melebihi batas maksimum ${MAX_BYTES / 1024 / 1024} MB.` }, { status: 400 });
    }

    const ext = EXT_BY_MIME[mime] || 'bin';
    const key = `img-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

    try {
      await env.BUCKET.put(key, bytes, { httpMetadata: { contentType: mime } });
    } catch (err) {
      console.error('R2 put error:', err);
      return json({ success: false, error: 'Gagal menyimpan ke penyimpanan R2: ' + err.message }, { status: 500 });
    }

    const url = new URL(request.url);
    const publicUrl = `${url.origin}/uploads/${key}`;
    return json({ success: true, url: publicUrl, fileId: key });
  } catch (err) {
    console.error('Fatal upload error:', err);
    return json({ success: false, error: 'Terjadi kesalahan internal server: ' + err.message }, { status: 500 });
  }
}

export async function onRequestDelete({ request, env }) {
  try {
    const session = await requireSession(request, env);
    if (!session) return json({ success: false, error: 'Belum login' }, { status: 401 });

    const url = new URL(request.url);
    const key = url.searchParams.get('key');
    if (!key) return json({ success: false, error: 'Key file wajib disertakan' }, { status: 400 });

    // Cegah path traversal
    const cleanKey = key.replace(/^.*[\\/]/, '');
    if (!cleanKey.startsWith('img-')) {
      return json({ success: false, error: 'Key file tidak valid' }, { status: 400 });
    }

    if (!env.BUCKET) {
      return json({ success: false, error: 'Penyimpanan R2 belum terhubung' }, { status: 500 });
    }

    try {
      await env.BUCKET.delete(cleanKey);
      return json({ success: true, message: 'File berhasil dihapus dari R2' });
    } catch (err) {
      return json({ success: false, error: err.message }, { status: 500 });
    }
  } catch (err) {
    return json({ success: false, error: err.message }, { status: 500 });
  }
}
