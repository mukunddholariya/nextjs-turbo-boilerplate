import {
  createAbsoluteImportsConfig,
  nextJsConfig,
} from "@workspace/eslint-config/next";

/** @type {import("eslint").Linter.Config} */
const config = [...nextJsConfig, createAbsoluteImportsConfig({ alias: "@/*" })];

export default config;
