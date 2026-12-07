import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://eval.idrock.uz',
  outDir: 'dist',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
