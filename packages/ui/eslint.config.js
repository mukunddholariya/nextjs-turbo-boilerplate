import {
  config,
  createAbsoluteImportsConfig,
} from '@workspace/eslint-config/react-internal';

/** @type {import("eslint").Linter.Config} */
const eslintConfig = [
  ...config,
  createAbsoluteImportsConfig({ alias: '@workspace/ui/*' }),
];

export default eslintConfig;
