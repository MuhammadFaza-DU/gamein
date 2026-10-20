import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';

// SITE_URL menentukan canonical, hreflang, dan sitemap. Nilai bawaan sengaja
// menunjuk ke domain produksi, bukan localhost: build tanpa SITE_URL sebelumnya
// menghasilkan 5.004 halaman yang canonical-nya "http://localhost:4321",
// sehingga mesin pencari menganggap seluruh situs duplikat dari localhost.
const site = process.env.SITE_URL ?? 'https://gamein.pages.dev';

export default defineConfig({
  output: 'static',
  site,
  redirects: {
    '/': '/id/',
  },
  integrations: [icon()],
  vite: {
    plugins: [tailwindcss()],
  },
});
