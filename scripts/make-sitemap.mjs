/**
 * Membuat `sitemap.xml` dan `robots.txt` dari hasil build.
 *
 * Sumber kebenaran `noindex` adalah HTML yang benar-benar dihasilkan, bukan
 * perhitungan ulang aturan bisnisnya di sini. Kalau suatu halaman ditandai
 * noindex di komponen, halaman itu otomatis tidak masuk sitemap tanpa perlu
 * menduplikasi kondisinya.
 *
 * Dijalankan setelah `astro build` lewat `npm run build`.
 */

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
const SITE = (process.env.SITE_URL ?? 'https://gamein.pages.dev').replace(/\/+$/, '');
const NOINDEX = /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i;

/** Semua berkas .html di dist, diurutkan agar hasilnya deterministik. */
function htmlFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (entry.endsWith('.html')) out.push(full);
  }
  return out;
}

/** `dist/id/katalog/index.html` menjadi `/id/katalog/`. */
function toPath(file) {
  const rel = relative(DIST, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

const urls = [];
let skippedNoindex = 0;
let skippedError = 0;

for (const file of htmlFiles(DIST)) {
  const path = toPath(file);

  // Halaman error tidak boleh masuk sitemap. Astro membangun dua bentuk:
  // `404.html` di root dan `/<lang>/404/index.html`, jadi yang diperiksa adalah
  // segmennya, bukan akhiran nama berkas.
  const segments = path.split('/').filter(Boolean);
  if (segments[segments.length - 1] === '404' || path.endsWith('404.html')) {
    skippedError += 1;
    continue;
  }

  const html = readFileSync(file, 'utf8');
  if (NOINDEX.test(html)) {
    skippedNoindex += 1;
    continue;
  }

  urls.push(`${SITE}${path}`);
}

urls.sort();

// Penjaga: build yang lupa mengisi SITE_URL pernah menghasilkan 5.004 canonical
// menunjuk localhost. Kalau itu terulang, build harus gagal di sini, bukan
// diam-diam menghasilkan sitemap yang salah.
if (urls.length === 0) {
  console.error('sitemap: tidak ada URL yang lolos filter, periksa konfigurasi noindex');
  process.exit(1);
}
if (/localhost|127\.0\.0\.1|0\.0\.0\.0/.test(SITE)) {
  console.error(`sitemap: SITE_URL tidak boleh menunjuk host lokal (${SITE})`);
  process.exit(1);
}
const outside = urls.filter((url) => !url.startsWith(`${SITE}/`));
if (outside.length > 0) {
  console.error(`sitemap: ${outside.length} URL di luar ${SITE}, contoh: ${outside[0]}`);
  process.exit(1);
}

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((url) => `  <url><loc>${url}</loc></url>`),
  '</urlset>',
  '',
].join('\n');

writeFileSync(join(DIST, 'sitemap.xml'), sitemap, 'utf8');

const robots = [
  'User-agent: *',
  'Allow: /',
  '',
  `Sitemap: ${SITE}/sitemap.xml`,
  '',
].join('\n');

writeFileSync(join(DIST, 'robots.txt'), robots, 'utf8');

console.log(
  `sitemap.xml: ${urls.length} URL (lewati ${skippedNoindex} noindex, ${skippedError} halaman error)`,
);
console.log(`robots.txt : sitemap -> ${SITE}/sitemap.xml`);
