import { defineConfig } from "eslint/config";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

import { presets, prettierConfig, projectRules } from "./base.js";

export { baseRestrictedSyntax, createAbsoluteImportsConfig } from "./base.js";

export const config = defineConfig([
  ...presets,
  react.configs.flat.recommended ?? {},
  react.configs.flat["jsx-runtime"] ?? {},
  reactHooks.configs.flat.recommended ?? {},
  {
    settings: { react: { version: "detect" } },
  },
  ...projectRules,
  prettierConfig,
]);
