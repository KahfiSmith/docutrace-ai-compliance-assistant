import js from '@eslint/js';

/** Shared ESLint flat config for the monorepo. */
export default [
  js.configs.recommended,
  {
    ignores: ['dist/**', '.next/**', 'node_modules/**'],
  },
];
