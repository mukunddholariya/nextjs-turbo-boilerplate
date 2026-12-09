import { config } from './base.js';

export default [
  ...config,
  {
    files: ['*.js'],
    rules: {
      'import-x/no-extraneous-dependencies': [
        'error',
        { devDependencies: true, optionalDependencies: false },
      ],
    },
  },
];
