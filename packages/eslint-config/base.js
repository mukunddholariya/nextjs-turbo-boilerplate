import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import importX from "eslint-plugin-import-x";
import unusedImports from "eslint-plugin-unused-imports";
import turboPlugin from "eslint-plugin-turbo";
import globals from "globals";
import tseslint from "typescript-eslint";

export const presets = defineConfig([
  globalIgnores([
    "**/node_modules/**",
    "**/.next/**",
    "**/.turbo/**",
    "**/dist/**",
    "**/build/**",
    "**/out/**",
    "**/coverage/**",
    "**/.vercel/**",
    "**/next-env.d.ts",
    "**/generated/**",
    "**/*.generated.*",
  ]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    name: "x/presets/plugins",
    plugins: {
      "import-x": importX,
      turbo: turboPlugin,
    },
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
  },
]);

export const baseRestrictedSyntax = [
  "ForStatement",
  "ContinueStatement",
  "DoWhileStatement",
  "WhileStatement",
  "WithStatement",
];

export const reactRestrictedSyntax = [
  {
    selector:
      'ImportDeclaration[source.value="react"] ImportNamespaceSpecifier',
    message:
      "Namespace import of React is not allowed. Use named imports instead, e.g. import { useState } from 'react' and import type { ReactNode } from 'react'.",
  },
  {
    selector: 'MemberExpression[object.name="React"]',
    message: "Use of React.method is not allowed.",
  },
  {
    selector: 'TSTypeReference[typeName.left.name="React"]',
    message: "Use of React.type is not allowed.",
  },
];

export const projectRules = defineConfig([
  {
    name: "x/import-x/rules",
    rules: {
      "import-x/no-duplicates": "warn",
      "import-x/consistent-type-specifier-style": ["error", "prefer-top-level"],
      "import-x/no-extraneous-dependencies": [
        "error",
        {
          devDependencies: [
            "**/*.{test,spec}.{ts,tsx,js,jsx}",
            "**/*.config.{js,mjs,cjs,ts}",
            "**/eslint.config.*",
            "**/prettier.config.*",
            "**/lint-staged.config.*",
            "base.js",
            "next.js",
            "react-internal.js",
            "tests/**",
            "scripts/**",
          ],
          optionalDependencies: false,
        },
      ],
    },
  },
  {
    name: "x/unused-imports/rules",
    plugins: { "unused-imports": unusedImports },
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
          caughtErrors: "all",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    name: "x/general/rules",
    rules: {
      "no-console": "off",
      "no-void": "off",
      "consistent-return": "off",
      "no-array-constructor": "off",
      "no-underscore-dangle": ["error", { allow: ["_id"] }],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "@typescript-eslint/no-import-type-side-effects": "error",
      "turbo/no-undeclared-env-vars": "warn",
      "no-restricted-syntax": [
        "error",
        ...baseRestrictedSyntax,
        ...reactRestrictedSyntax,
      ],
    },
  },
]);

export const prettierConfig = eslintConfigPrettier;

export const baseConfig = defineConfig([
  ...presets,
  ...projectRules,
  prettierConfig,
]);
export const config = baseConfig;

/** @param {{ alias: string }} options */
export function createAbsoluteImportsConfig({ alias }) {
  return {
    name: "x/general/ts-only",
    files: ["**/*.{ts,cts,mts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["./*", "../*"],
              message: `Please use the absolute path '${alias}' instead.`,
            },
          ],
        },
      ],
    },
  };
}
