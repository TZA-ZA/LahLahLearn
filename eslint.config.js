import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
  { ignores: ['dist', 'public', 'node_modules', 'supabase'] },
  js.configs.recommended,
  {
    // the first version of the app, now in modules
    files: ['src/app/**/*.js', 'src/journey/**/*.js', 'src/shared/**/*.js'],
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_' }],
      'no-cond-assign': 'off',
      'no-misleading-character-class': 'off',
    },
  },
  ...ts.configs.strict.map(c => ({ ...c, files: ['src/**/*.{ts,tsx}', 'tests/**/*.ts', 'tools/**/*.ts', 'vite.config.ts'] })),
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.ts', 'tools/**/*.ts'],
    plugins: { 'react-hooks': hooks },
    rules: {
      ...hooks.configs.recommended.rules,
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-dynamic-delete': 'off',
    },
  },
);
