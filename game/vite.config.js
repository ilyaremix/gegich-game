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
    rollupOptions: { input: { main: 'index.html', pose: 'pose.html' } }, // 15.11: стенд поз (pose.html) - отдельная страница
  },
});
