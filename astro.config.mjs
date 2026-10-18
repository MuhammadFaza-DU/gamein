import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import icon from 'astro-icon';

// SITE_URL diisi saat deploy (keputusan domain menyusul). Default lokal.
export default defineConfig({
  output: 'static',
  site: process.env.SITE_URL ?? 'http://localhost:4321',
  redirects: {
    '/': '/id/',
  },
  integrations: [icon()],
  vite: {
    plugins: [tailwindcss()],
  },
});
