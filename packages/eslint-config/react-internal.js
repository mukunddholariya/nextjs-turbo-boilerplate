import { defineConfig } from 'eslint/config';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

import { config as baseConfig } from './base.js';

export { createAbsoluteImportsConfig } from './base.js';

export const config = defineConfig([
  ...baseConfig,
  react.configs.flat.recommended ?? {},
  react.configs.flat['jsx-runtime'] ?? {},
  reactHooks.configs.flat.recommended ?? {},
  {
    settings: { react: { version: 'detect' } },
  },
]);
