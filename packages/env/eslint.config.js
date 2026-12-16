import {
  config,
  createAbsoluteImportsConfig,
} from "@workspace/eslint-config/base";

/** @type {import("eslint").Linter.Config} */
const eslintConfig = [
  ...config,
  createAbsoluteImportsConfig({ alias: "@workspace/env/*" }),
];

export default eslintConfig;
