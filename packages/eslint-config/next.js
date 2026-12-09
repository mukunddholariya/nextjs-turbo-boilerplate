import { defineConfig } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

import { config as baseConfig } from './base.js';

export { createAbsoluteImportsConfig } from './base.js';

export const nextJsConfig = defineConfig([
  ...baseConfig,
  ...nextVitals,
  ...nextTypescript,
  {
    name: 'x/unused-imports/next-overrides',
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
]);
