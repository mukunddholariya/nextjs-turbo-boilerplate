import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import importX from 'eslint-plugin-import-x';
import unusedImports from 'eslint-plugin-unused-imports';
import turboPlugin from 'eslint-plugin-turbo';
import tseslint from 'typescript-eslint';

export const config = defineConfig([
  globalIgnores([
    '**/node_modules/**',
    '**/.next/**',
    '**/.turbo/**',
    '**/dist/**',
    '**/build/**',
    '**/out/**',
    '**/coverage/**',
    '**/.vercel/**',
    '**/next-env.d.ts',
    '**/generated/**',
    '**/*.generated.*',
  ]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    name: 'x/import-x/rules',
    plugins: { 'import-x': importX },
    rules: {
      'import-x/no-duplicates': 'warn',
      'import-x/no-extraneous-dependencies': [
        'error',
        {
          devDependencies: [
            '**/*.{test,spec}.{ts,tsx,js,jsx}',
            '**/*.config.{js,mjs,cjs,ts}',
            '**/eslint.config.*',
            '**/prettier.config.*',
            '**/lint-staged.config.*',
            'tests/**',
            'scripts/**',
          ],
          optionalDependencies: false,
        },
      ],
    },
  },
  {
    name: 'x/unused-imports/rules',
    plugins: { 'unused-imports': unusedImports },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      'unused-imports/no-unused-imports': 'error',
      'unused-imports/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          varsIgnorePattern: '^_',
          args: 'after-used',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
    },
  },
  {
    name: 'x/general/rules',
    rules: {
      'no-console': 'off',
      'no-void': 'off',
      'consistent-return': 'off',
      'no-underscore-dangle': ['warn', { allow: ['_id'] }],
      '@typescript-eslint/consistent-type-imports': [
        'warn',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
    },
  },
  {
    name: 'x/turbo/rules',
    plugins: { turbo: turboPlugin },
    rules: { 'turbo/no-undeclared-env-vars': 'warn' },
  },
  eslintConfigPrettier,
]);

/** @param {{ alias: string }} options */
export function createAbsoluteImportsConfig({ alias }) {
  return {
    name: 'x/general/absolute-imports',
    files: ['**/*.{ts,cts,mts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'warn',
        {
          patterns: [
            {
              group: ['../*'],
              message: `Please use the absolute path '${alias}' instead of parent-relative imports.`,
            },
          ],
        },
      ],
    },
  };
}
