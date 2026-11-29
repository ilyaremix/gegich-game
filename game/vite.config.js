import { defineConfig } from 'vite';

// Сборка кладётся в ../next (превью). В корень репозитория (прод) её переносит tools/deploy.sh.
export default defineConfig({
  base: './',
  build: {
    outDir: '../next',
    emptyOutDir: true,
    target: ['es2020', 'safari15'],
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 2000,
  },
});
