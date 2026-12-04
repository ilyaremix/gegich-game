// Этап 13: ESLint только как проверка после переноса кода - пропущенный импорт видно сразу (no-undef),
// а не по чёрному экрану. Стиль кода не проверяем.  Запуск: cd game && npx eslint src
import globals from 'globals';
export default [
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser } },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: { 'no-undef': 'error', 'no-unused-vars': ['warn', { vars: 'all', args: 'none', caughtErrors: 'none' }] },
  },
];
