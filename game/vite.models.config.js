import { defineConfig } from 'vite';

// Этап 16: витрина новых моделей героя (models.html) - отдельная сборка, чтобы не трогать сборку игры (её куски и имена файлов).
//   cd game && npx vite build -c vite.models.config.js   -> ../next-models (models.html, assets/, models16/)
//   sh tools/deploy.sh models                            -> выложить только витрину в корень (models.html, assets/, models16/)
export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: '../next-models',
    emptyOutDir: true,
    target: ['es2020', 'safari15'],
    assetsInlineLimit: 4096,
    chunkSizeWarningLimit: 2000,
    rollupOptions: { input: { models: 'models.html' } },
  },
});
