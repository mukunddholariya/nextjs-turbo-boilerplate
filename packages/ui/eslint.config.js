import {
  baseRestrictedSyntax,
  config,
  createAbsoluteImportsConfig,
} from "@workspace/eslint-config/react-internal";

/** @type {import("eslint").Linter.Config} */
const eslintConfig = [
  ...config,
  createAbsoluteImportsConfig({ alias: "@workspace/ui/*" }),
  {
    name: "x/shadcn/generated-components",
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error", ...baseRestrictedSyntax],
    },
  },
];

export default eslintConfig;
