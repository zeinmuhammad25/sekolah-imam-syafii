// Cloudflare Pages Function untuk /ppdb
// Menyisipkan meta tag OpenGraph & Twitter Card khusus PPDB agar tampil keren saat link /ppdb dibagikan ke WhatsApp/FB.

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/index.html', request.url));

  const canonical = `${url.origin}/ppdb`;
  const title = "Pendaftaran PPDB Online (TK & SD) — Sekolah Islam Imam Syafi'i Percut";
  const desc =
    "Formulir resmi pendaftaran santri baru TK Qur'an & SD Islam Imam Syafi'i Percut. Membina generasi Qur'ani berakhlak mulia, Jl. Lembaga Dusun II Desa Tanjung Rejo.";
  const image = `${url.origin}/avatars/hero.jpeg`;

  const set = (content) => ({ element: (el) => el.setAttribute('content', content) });

  return new HTMLRewriter()
    .on('title', { element: (el) => el.setInnerContent(title) })
    .on('link[rel="canonical"]', { element: (el) => el.setAttribute('href', canonical) })
    .on('meta[property="og:type"]', set('website'))
    .on('meta[property="og:url"]', set(canonical))
    .on('meta[property="twitter:url"]', set(canonical))
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="twitter:title"]', set(title))
    .on('meta[property="og:description"]', set(desc))
    .on('meta[property="twitter:description"]', set(desc))
    .on('meta[name="description"]', set(desc))
    .on('meta[property="og:image"]', set(image))
    .on('meta[property="twitter:image"]', set(image))
    .transform(page);
}
