import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

import { presets, prettierConfig, projectRules } from "./base.js";

export { createAbsoluteImportsConfig } from "./base.js";

export const nextJsConfig = defineConfig([
  ...presets,
  ...nextVitals,
  ...nextTypescript,
  ...projectRules,
  prettierConfig,
]);
