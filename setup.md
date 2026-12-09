# Task: Low-friction ESLint, TypeScript and Prettier setup for my shadcn Turborepo

## 0. Goal and philosophy

This repo was created from the official shadcn monorepo template (https://ui.shadcn.com/docs/monorepo). I want a **lightweight, low-friction** lint setup that catches real bugs and keeps imports and formatting clean, **without** a strict style guide fighting the code.

Principles:

- Build on the template's existing `packages/eslint-config`. Do **not** replace it with a large style-guide config.
- **Do not use** `eslint-config-airbnb-extended`, `eslint-plugin-unicorn` or `eslint-plugin-promise`.
- Prettier runs **separately** (CLI and editor). ESLint only uses `eslint-config-prettier` to turn off conflicting rules. **Do not** use `eslint-plugin-prettier`.
- **Do not use** `eslint-plugin-only-warn`. It turns every error into a warning, which would defeat the rules I want enforced as errors (sections 2.5 to 2.7).
- Rules from my original strict config that I explicitly want kept (sections 2.5 to 2.7) stay at `error`. For anything else that is style-like, prefer `warn`. `error` is for real bugs and for these kept rules.
- Do not hand-edit shadcn-generated components just to satisfy lint.
- Make small, reviewable changes and do not change application behavior.

---

## 1. Step 1: Inspect before changing anything

Report a short summary first:

1. Package manager and version, workspace config, Node version.
2. Every workspace with its `package.json` scripts and `tsconfig.json`. Typical layout: `apps/web`, `packages/ui`, `packages/eslint-config`, `packages/typescript-config`.
3. Current contents of `packages/eslint-config` (template files such as `base.js`, `next.js`, `react-internal.js`) and what plugins they already use.
4. Installed versions of `eslint`, `typescript`, `prettier`, `next`, `react`.
5. Existing Prettier config, `.prettierignore`, husky or lint-staged setup.
6. How `turbo.json` defines `lint`, `format` and `typecheck`.
7. Path aliases per workspace (for example `@/*` in `apps/web`, `@workspace/ui/*` in `packages/ui`).

Then continue with the plan below unless you find a blocker.

---

## 2. Step 2: Shared ESLint config (`packages/eslint-config`)

Keep the package's current structure. Extend the existing files instead of creating a new architecture. All files are ESM and use flat config with `defineConfig` from `eslint/config` (ESLint 9.22+; if the installed ESLint is older, upgrade it or use `tseslint.config`).

### 2.0 `packages/eslint-config/package.json` (target state)

My old template `package.json` was replaced by a new one. Make the file look **exactly like this** (versions as I chose them; only change a version if install fails, and tell me):

```json
{
  "name": "@workspace/eslint-config",
  "version": "0.0.0",
  "type": "module",
  "private": true,
  "exports": {
    "./base": "./base.js",
    "./next": "./next.js",
    "./react-internal": "./react-internal.js"
  },
  "devDependencies": {
    "@babel/core": "^8.1.4",
    "@eslint/js": "^9.22.0",
    "eslint": "^9.22.0",
    "eslint-config-next": "16.4.6",
    "eslint-config-prettier": "^10.1.9",
    "eslint-plugin-import-x": "^4.16.1",
    "eslint-plugin-react": "^7.37.5",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-turbo": "^2.11.13",
    "eslint-plugin-unused-imports": "^4.3.0",
    "globals": "^17.14.0",
    "prettier": "^3.10.1",
    "typescript-eslint": "^8"
  }
}
```

What changed compared with the old template file, and what to do about it:

| Item                                                                                                                       | Old         | New          | Action                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| export key                                                                                                                 | `./next-js` | `./next`     | **Breaking rename.** Search the whole repo (`eslint.config.*`, docs, scripts) and change every `@workspace/eslint-config/next-js` to `@workspace/eslint-config/next`.         |
| `eslint`, `@eslint/js`                                                                                                     | `^10`       | `^9.22.0`    | Intentional (the plugins below do not all support ESLint 10 yet). Every workspace must resolve the same ESLint version. If install shows peer warnings about ESLint, tell me. |
| `globals`                                                                                                                  | present     | **re-added** | Needed for `globals.node` / `globals.browser` in language options (config files, scripts, browser code). Use it in `base.js`.                                                 |
| `@babel/eslint-parser`, `@babel/preset-typescript`                                                                         | present     | removed      | Replaced by `typescript-eslint` (parser). Do not re-add.                                                                                                                      |
| `@next/eslint-plugin-next`                                                                                                 | present     | removed      | Provided by `eslint-config-next`. Check that the Next.js rules are active (see section 8). If they are not, re-add it.                                                        |
| `@babel/core`                                                                                                              | present     | kept         | Keep it. Remove it only if nothing needs it and install and lint still work, and tell me.                                                                                     |
| `eslint-plugin-only-warn`                                                                                                  | present     | removed      | Do not re-add (see section 0).                                                                                                                                                |
| `eslint-plugin-prettier`                                                                                                   | present     | removed      | Do not re-add. Prettier runs separately (section 4).                                                                                                                          |
| `eslint-plugin-import-x`, `eslint-plugin-react`, `eslint-plugin-unused-imports`, `eslint-config-next`, `typescript-eslint` | absent      | added        | Used by the config below.                                                                                                                                                     |

Also make sure `typescript` is installed once at the root (peer dependency of `typescript-eslint`).

### 2.1 Config layering and order (important)

ESLint flat config applies objects in order and **the last one wins** for the same rule. Third-party presets (`eslint-config-next`, `typescript-eslint`, `eslint-plugin-react`) can switch rules back on. Known case: Next's TypeScript preset re-enables `@typescript-eslint/no-unused-vars` after a shared base has turned it off, so the effective app config reports unused variables twice (and ignores my `_` pattern).

To prevent this, split the shared config into three exported pieces in `packages/eslint-config` and always compose them in this order:

1. **`presets`** (third-party presets only, no project rules):
   - `@eslint/js` recommended
   - `typescript-eslint` **recommended** (not `strict`, not type-checked, no `projectService`)
   - `eslint-plugin-import-x` plugin registration
   - turbo plugin if the template already has it
   - `globals` in `languageOptions`
2. **Environment presets** (added only where they apply, always **before** project rules):
   - Next.js app: official Next.js flat config (see 2.2)
   - React library: `eslint-plugin-react` and `eslint-plugin-react-hooks` (see 2.2)
3. **`projectRules`** (everything that is mine, always **after** all presets):
   - import-x rules (2.3)
   - unused-imports (2.4), including turning off `no-unused-vars` and `@typescript-eslint/no-unused-vars`
   - general rules (2.5)
   - restricted syntax (2.6)
4. `eslint-config-prettier` **last**.

Resulting composition:

- `base.js` = `presets` + `projectRules` + prettier
- `next.js` = `presets` + Next.js presets + `projectRules` + prettier
- `react-internal.js` = `presets` + React presets + `projectRules` + prettier

Per-workspace `eslint.config.js` files add only their own pieces **after** the shared config: the absolute-imports factory (2.7) and, in `packages/ui`, the shadcn override (2.8).

Do **not** build `next.js` as "all of `base.js`, then Next presets". `projectRules` must not live only inside `base.js` and be spread before the environment presets. Export `presets`, `projectRules` and the composed configs as separate named exports so this ordering is easy to keep.

Where this rule says "turn off" for a rule that a preset registers (for example `@typescript-eslint/no-unused-vars`), that off-setting is part of `projectRules` and therefore comes after the preset that enables it.

### 2.2 Next.js config (`next.js`) and React library config (`react-internal.js`)

- `next.js`: `presets`, then the official Next.js flat config (`eslint-config-next`, with `core-web-vitals` and TypeScript variants), then `projectRules`, then prettier. Check how the installed Next.js version exposes it (Next 16 exports flat config arrays from `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`; older versions need other setup). Use whichever matches the installed version.
- `react-internal.js`: `presets`, then `eslint-plugin-react` (recommended + jsx-runtime) and `eslint-plugin-react-hooks` (recommended), then `projectRules`, then prettier. Set `react.settings.version: 'detect'`.
- Replace any `next lint` script with `eslint .`.
- After composing, check the **effective** config with `eslint --print-config` (section 8, check 6), not just the source files.

### 2.3 Import rules (`eslint-plugin-import-x`)

Only these, keep it small:

```js
{
  name: 'x/import-x/rules',
  plugins: { 'import-x': importX },
  rules: {
    'import-x/no-duplicates': 'warn',
    // Type imports must be top-level: import type { X } from "y"
    // (bans inline specifiers like import { type X } from "y")
    'import-x/consistent-type-specifier-style': ['error', 'prefer-top-level'],
    'import-x/no-extraneous-dependencies': [
      'error',
      {
        devDependencies: [
          '**/*.{test,spec}.{ts,tsx,js,jsx}',
          '**/*.config.{js,mjs,cjs,ts}',
          '**/eslint.config.*',
          '**/prettier.config.*',
          '**/lint-staged.config.*',
          'tests/**',
          'scripts/**',
        ],
        optionalDependencies: false,
      },
    ],
  },
}
```

Notes:

- A value import and a type import from the same module are **two separate statements by design** (for example `import { useState } from "react"` and `import type { ReactNode } from "react"`). `import-x/no-duplicates` must not report that pair. Verify it (section 8). If the installed version does report it, tell me and propose the narrowest fix, for example the rule's `prefer-inline: false` option (default) or a version bump, instead of turning the rule off.

- Do **not** enable `import-x/prefer-default-export`, `import-x/no-default-export`, or `import-x/order` (Prettier plugins and the editor handle ordering).
- `no-extraneous-dependencies` must resolve per workspace. If it reports `@workspace/*` packages, fix the consuming `package.json` (declare the dependency) rather than turning the rule off. If it causes more trouble than value in this repo, downgrade it to `warn` and tell me.

### 2.4 Unused imports (`eslint-plugin-unused-imports`)

Place this **after** the `typescript-eslint` config:

```js
import unusedImports from 'eslint-plugin-unused-imports';

{
  name: 'x/unused-imports/rules',
  plugins: { 'unused-imports': unusedImports },
  rules: {
    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': 'off',
    'unused-imports/no-unused-imports': 'error',
    'unused-imports/no-unused-vars': [
      'warn',
      {
        vars: 'all',
        varsIgnorePattern: '^_',
        args: 'after-used',
        argsIgnorePattern: '^_',
        caughtErrors: 'all',
        caughtErrorsIgnorePattern: '^_',
      },
    ],
  },
}
```

`eslint --fix` must remove unused imports automatically. Make sure no later config re-enables the base `no-unused-vars` rules.

### 2.5 General rules (restored from my original config)

These came from my original strict config and must be present again:

```js
{
  name: 'x/general/rules',
  rules: {
    'no-console': 'off',
    'no-void': 'off',
    'consistent-return': 'off',
    'no-array-constructor': 'off',
    'no-underscore-dangle': ['error', { allow: ['_id'] }],
    // Type-only imports use a separate top-level statement:
    //   import type { Layout } from "@repo/types";
    '@typescript-eslint/consistent-type-imports': [
      'error',
      { prefer: 'type-imports', fixStyle: 'separate-type-imports' },
    ],
    // Prevents `import { type X } from "y"` from turning into a side-effect import
    '@typescript-eslint/no-import-type-side-effects': 'error',
  },
}
```

**Required type import style** (together with `import-x/consistent-type-specifier-style` in 2.3):

```ts
import type { Layout } from "@repo/types";
import { useState } from "react";
import type { ComponentProps, ReactNode } from "react";
```

- Use a separate top-level `import type { ... } from "..."` statement for anything that is only a type.
- Do **not** use inline specifiers like `import { useState, type ReactNode } from "react"`. Both rules are auto-fixable, so `eslint --fix` converts them to separate statements.
- Existing code must be converted too (run `lint:fix`, then fix what remains by hand).

Note: because of `no-underscore-dangle`, the `_` prefix for intentionally unused values only works for **function parameters** (allowed by default). Variables starting with `_` are errors, so unused variables must be removed.

### 2.6 Restricted syntax: loops and the React namespace (restored and extended)

Export the lists as two separate arrays so the shadcn override (section 2.8) can reuse them:

```js
export const baseRestrictedSyntax = [
  "ForStatement",
  "ContinueStatement",
  "DoWhileStatement",
  "WhileStatement",
  "WithStatement",
];

export const reactRestrictedSyntax = [
  // import * as React from 'react'  and  import type * as React from 'react'
  {
    selector:
      'ImportDeclaration[source.value="react"] ImportNamespaceSpecifier',
    message:
      "Namespace import of React is not allowed. Use named imports instead, e.g. import { useState } from 'react' and import type { ReactNode } from 'react'.",
  },
  // React.method
  {
    selector: 'MemberExpression[object.name="React"]',
    message: "Use of React.method is not allowed.",
  },
  // React.Type (TypeScript)
  {
    selector: 'TSTypeReference[typeName.left.name="React"]',
    message: "Use of React.type is not allowed.",
  },
];
```

Config object (all workspaces):

```js
{
  name: 'x/general/restricted-syntax',
  rules: {
    'no-restricted-syntax': ['error', ...baseRestrictedSyntax, ...reactRestrictedSyntax],
  },
}
```

Details:

- `for...of` and `for...in` are **allowed**. Only classic `for(;;)`, `while`, `do...while`, `continue` and `with` are banned.
- The first React selector must match **both** `import * as React from 'react'` and `import type * as React from 'react'`. Test both (section 8).
- Required style in my own code: named imports, with types in a separate `import type` statement, for example `import { useState, Component } from "react"` and `import type { ComponentProps, ReactNode } from "react"`. No `React.` prefix anywhere, so `React.Component` becomes `Component`, `React.useState` becomes `useState`, `React.ReactNode` becomes `ReactNode`.
- `no-restricted-syntax` is a single rule, and a later config object **replaces** the value instead of merging. That is why the arrays are exported, and why overrides must spread them.
- ESLint cannot auto-fix these. In **my own code** (not shadcn-generated), convert existing `import * as React` usages and `React.X` references to named imports yourself, then report how many files you changed.

### 2.7 Absolute imports only (workspace-aware, `error`)

Restore my original rule: no relative imports in TypeScript files. Make the alias workspace-aware:

- `apps/web`: use `@/*`
- `packages/ui`: use `@workspace/ui/*`

Export a factory, for example `createAbsoluteImportsConfig({ alias: '@/*' })`, and call it from each workspace's own `eslint.config.js`:

```js
{
  name: 'x/general/ts-only',
  files: ['**/*.{ts,cts,mts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['./*', '../*'],
            message: `Please use the absolute path '${alias}' instead.`,
          },
        ],
      },
    ],
  },
}
```

Consequences to handle (do not weaken the rule):

- Same-folder imports like `./foo` are now errors too. Convert them to the alias.
- Side-effect imports such as `import './globals.css'` in a `.ts`/`.tsx` file are also flagged. Convert them to the alias form, for example `@workspace/ui/globals.css` or `@/app/globals.css`, whichever resolves in that workspace.
- Make sure each workspace's `tsconfig.json` `paths` makes its alias resolve, so the build and typecheck still pass.

### 2.8 shadcn-generated code override

Files in `packages/ui/src/components/**` are generated by the shadcn CLI and typically use `import * as React from 'react'`, `React.forwardRef` and `React.ComponentProps`. Add this override in `packages/ui`'s own `eslint.config.js` (or as a shared export used by `react-internal.js`), **after** the shared config:

```js
{
  name: 'x/shadcn/generated-components',
  files: ['src/components/**/*.{ts,tsx}'],
  rules: {
    // Same list as the shared config, minus the React namespace restrictions
    'no-restricted-syntax': ['error', ...baseRestrictedSyntax],
  },
}
```

- Only the React restrictions are lifted for generated files. Loops stay banned there. If a generated file uses a banned loop, tell me which one and propose the narrowest fix instead of editing the file or turning the loop ban off.
- Do **not** hand-edit generated components to satisfy lint.
- My own components (anything not generated by the shadcn CLI) must follow the full rules, including named React imports.
- The `no-restricted-imports` rule for relative paths stays on everywhere. If generated files break it, tell me before adding any exception.

### 2.9 What is intentionally NOT included

Do not add these, because they cause friction or conflict with the setup above:

- `eslint-config-airbnb-extended`, `eslint-plugin-unicorn`, `eslint-plugin-promise`
- `eslint-plugin-only-warn` and `eslint-plugin-prettier`
- `typescript-eslint` `strict` or type-checked rule sets
- `react/jsx-props-no-spreading`, `react/require-default-props`
- `import-x/prefer-default-export` and `import-x/no-default-export`

Note: my original config also had `unicorn/filename-case` (kebab, camel or Pascal case allowed). Since `unicorn` is excluded, filename casing is **not enforced**. Do not add a replacement unless I ask. A lightweight option would be `eslint-plugin-check-file`.

### 2.10 Global ignores

Add a shared ignores config: `node_modules`, `.next`, `.turbo`, `dist`, `build`, `coverage`, `next-env.d.ts`, `.vercel`, and generated files.

### 2.11 Per-workspace `eslint.config.js`

Each workspace keeps a tiny file that imports the right shared config (`next` for apps, `react-internal` for `packages/ui`, `base` for plain TypeScript packages) plus the absolute-imports factory with that workspace's alias.

Imports must use the new export names: `@workspace/eslint-config/base`, `@workspace/eslint-config/next` (renamed from `next-js`) and `@workspace/eslint-config/react-internal`. Update every existing consumer.

---

## 3. Step 3: TypeScript (`packages/typescript-config`)

Tighten the shared tsconfigs a little while keeping the template's `extends` chain:

- `base.json`: `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, `forceConsistentCasingInFileNames: true`, `isolatedModules: true`, `skipLibCheck: true`, `esModuleInterop: true`, `resolveJsonModule: true`.
- Do not add flags likely to break Next.js or shadcn code (for example, check `verbatimModuleSyntax` and `exactOptionalPropertyTypes` before enabling; skip them if they cause errors).
- Make sure path aliases in each workspace match section 2.6.
- Every workspace has a `typecheck` script: `tsc --noEmit`.

If `noUncheckedIndexedAccess` causes many errors in existing code, tell me the count and ask before keeping it.

List every tsconfig change and why.

---

## 4. Step 4: Prettier (separate from ESLint)

### 4.1 Rules

- One Prettier config for the whole repo, at the repo root. All workspaces use it. No per-workspace Prettier configs.
- Prettier runs from the CLI, the editor and (optionally) lint-staged. ESLint only uses `eslint-config-prettier` (last in the config). **Do not** use `eslint-plugin-prettier`, and do not add a `prettier/prettier` ESLint rule.
- The repo **already has** a root `prettier.config.js` (shown in 4.2). It is the source of truth. **Do not change its options or plugins.** Only verify it works and fill gaps around it (ignore file, scripts, editor settings). If any other Prettier config exists (`.prettierrc*`, a `prettier` field in `package.json`, per-workspace configs), remove it so only this one remains.

### 4.2 Root `prettier.config.js` (existing, keep as is)

```js
/** @type {import('prettier').Config} */
export default {
  endOfLine: "lf",
  semi: true,
  singleQuote: false,
  tabWidth: 2,
  trailingComma: "es5",
  printWidth: 80,
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: "packages/ui/src/styles/globals.css",
  tailwindFunctions: ["cn", "cva"],
  arrowParens: "always",
};
```

Notes:

- Do not rewrite it. Keep the style: **double quotes** (`singleQuote: false`), semicolons, 80 columns, `es5` trailing commas, LF. This also matches the style of shadcn-generated code, so generated components need less reformatting.
- Quote style applies to all code, including the shared ESLint config files. Code samples in this prompt use single quotes for brevity. **Write the real files with double quotes**, or let Prettier convert them.
- `prettier-plugin-tailwindcss` stays the last (and only) plugin. It sorts classes, including inside `cn(...)` and `cva(...)`.
- `tailwindStylesheet` is resolved relative to the Prettier config file, so it works from the repo root and from any workspace. Verify that `packages/ui/src/styles/globals.css` exists and is the file that imports Tailwind. If not, report it instead of guessing.
- Do **not** add an import-sorting Prettier plugin.
- Confirm `prettier` and `prettier-plugin-tailwindcss` are installed at the root.

### 4.3 `.prettierignore` (root)

```
node_modules
.next
.turbo
dist
build
coverage
.vercel
next-env.d.ts
pnpm-lock.yaml
package-lock.json
yarn.lock
bun.lock
```

Keep only the lockfile names that match the package manager actually used. Also ignore anything else generated.

### 4.4 `.editorconfig` (optional, skip by default)

The existing `.vscode/settings.json` (section 4.6) already covers line endings, final newline, trailing whitespace, spaces and tab size for VS Code-based editors, and Prettier enforces the same style. **Do not create `.editorconfig`** unless I say other editors are used on this repo. If I do, it must match exactly: `charset = utf-8`, `end_of_line = lf`, `indent_style = space`, `indent_size = 2`, `insert_final_newline = true`, `trim_trailing_whitespace = true`.

### 4.5 Format commands (root level and project level)

I want one command to fix Prettier formatting for the **whole repo**, and one for **a single project (workspace)**.

**Root `package.json`:**

```json
{
  "scripts": {
    "format": "prettier --write .",
    "format:check": "prettier --check ."
  }
}
```

This formats every workspace in one pass, using the root config and the root `.prettierignore`.

**Every workspace `package.json`** (`apps/web`, `packages/ui`, `packages/eslint-config`, `packages/typescript-config`, any other):

```json
{
  "scripts": {
    "format": "prettier --write . --ignore-path ../../.prettierignore",
    "format:check": "prettier --check . --ignore-path ../../.prettierignore"
  }
}
```

Why `--ignore-path`: Prettier only reads `.prettierignore` from the directory it runs in, so inside a workspace it would ignore nothing from the root file. Prettier still finds the root `prettier.config.js` by walking up the folders. If a workspace is not exactly two levels deep, adjust the `../../` part.

**How I will run them:**

- Whole repo: `<pm> run format` from the root (for example `pnpm format`).
- One project: from the root, filter by workspace name (for example `pnpm --filter web format`, or `turbo run format --filter=web`), or `cd` into the workspace and run `<pm> run format`.
- Check only (no writes): the same commands with `format:check`.

**Turborepo (optional but recommended):** add a `format` task to `turbo.json` with `"cache": false` (it writes files), so `turbo run format --filter=<workspace>` works. Do **not** make the root `format` script call `turbo run format`; the root script formats everything directly to avoid running Prettier twice.

**Optional combined fixer** (ESLint auto-fix, then Prettier), if the repo has `lint:fix`:

- Workspace: `"fix": "eslint . --fix && prettier --write . --ignore-path ../../.prettierignore"`
- Root: `"fix": "turbo run lint:fix && prettier --write ."`

Show me the final list of scripts you added, per workspace, and confirm each one runs.

### 4.6 Editor integration (`.vscode`)

The repo **already has** `.vscode/settings.json` with this content. **Keep every existing key and value unchanged**:

```jsonc
{
  "files.eol": "\n",
  "files.insertFinalNewline": true,
  "files.trimTrailingWhitespace": true,
  "editor.formatOnSave": true,
  "editor.insertSpaces": true,
  "editor.tabSize": 2,
}
```

`editor.formatOnSave` is already on, but no formatter is set, so VS Code may pick the wrong one. **Merge in only these missing keys** (do not replace the file, and do not duplicate keys):

```jsonc
{
  // existing keys stay as they are, plus:
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
  },
  "prettier.requireConfig": true,
  "eslint.workingDirectories": [{ "mode": "auto" }],
  "tailwindCSS.classFunctions": ["cn", "cva"],
}
```

What each added key does:

- `editor.defaultFormatter`: makes format on save use Prettier for all languages Prettier supports.
- `editor.codeActionsOnSave` with `source.fixAll.eslint`: applies ESLint auto-fixes on save (this is what removes unused imports).
- `prettier.requireConfig`: Prettier only formats when a config file exists, so it uses the root `prettier.config.js`.
- `eslint.workingDirectories` with `auto`: lets the ESLint extension find each workspace's own `eslint.config.js` in the monorepo.
- `tailwindCSS.classFunctions`: tells the Tailwind IntelliSense extension about `cn` and `cva`, matching `tailwindFunctions` in the Prettier config.

Do **not** add per-language formatter overrides; `editor.defaultFormatter` is enough. Do **not** change `files.eol`, `editor.tabSize` or the other existing keys.

Create or update `.vscode/extensions.json` (merge, do not overwrite) with recommendations: `dbaeumer.vscode-eslint`, `esbenp.prettier-vscode`, `bradlc.vscode-tailwindcss`.

Check: saving a `.tsx` file with an unused import removes it, reformats the file with Prettier, and sorts Tailwind classes, including inside `cn(...)`.

### 4.7 One-time formatting

After the config is in place, run `prettier --write .` **once** and commit that as a separate formatting-only change, so later diffs stay clean. Tell me how many files it changed. Do not hand-edit shadcn-generated components for formatting; Prettier output is fine.

Expect this run to change quotes in files that currently use single quotes (including the shared ESLint config). That is intended.

### 4.8 Checks

- `prettier --check .` passes.
- `eslint .` reports **no** formatting-rule conflicts (run `npx eslint-config-prettier` against a sample file, or confirm `eslint-config-prettier` is last in the config).
- Tailwind classes get sorted on save in a `.tsx` file, including inside `cn(...)`.

---

## 5. Step 5: Turborepo wiring

- Each workspace: `"lint": "eslint ."`, `"lint:fix": "eslint . --fix"`, `"typecheck": "tsc --noEmit"`.
- `turbo.json`: tasks `lint`, `lint:fix`, `typecheck` exist, with the right `dependsOn`. Add `packages/eslint-config/**`, `**/eslint.config.*` and `prettier.config.*` to `inputs` so the cache invalidates when config changes.
- Root scripts: `lint`, `lint:fix`, `typecheck`, `format`, `format:check` through `turbo run ...` or Prettier.
- Each consuming workspace has `@workspace/eslint-config` as a `devDependency` using the package manager's workspace protocol.

---

## 6. Step 6: Dependencies

The lint tooling lives in `packages/eslint-config` and must match the `package.json` in section 2.0 (that file is the source of truth). Install it with the repo's package manager. Prettier and its Tailwind plugin stay at the root (section 4). `typescript` is installed once at the root.

Rules:

- Align versions across the repo, especially `eslint` (9.x), `typescript` and `prettier`.
- If a peer dependency conflict appears, stop and explain it instead of using `--force` or `--legacy-peer-deps`.
- Do not add `eslint-plugin-only-warn`, `eslint-plugin-prettier`, `eslint-config-airbnb-extended`, `eslint-plugin-unicorn` or `eslint-plugin-promise`.
- Only add `@next/eslint-plugin-next` back if the Next.js rules turn out not to be active (section 8).

---

## 7. Optional (do last, only if everything above passes)

- husky `pre-commit` + `lint-staged`: run `eslint --fix` on staged `*.{js,mjs,cjs,ts,tsx}` and `prettier --write` on staged `*.{json,md,css,yml,yaml}`. Keep it simple and easy to remove.
- `.vscode/settings.json`: flat config enabled, `source.fixAll.eslint` on save, Prettier as the default formatter. `.vscode/extensions.json`: ESLint and Prettier. Do not overwrite existing settings.

---

## 8. Verification (do this before saying you are finished)

1. Clean install works with no important peer-dependency warnings.
2. `turbo run lint` runs. Errors should be real code issues only (including the restored rules). Run `lint:fix` once and summarize what changed. Tell me how many errors and warnings remain and which rule causes most of them. Fix existing code violations (loops, React namespace usage, relative imports) in my own code, and list any you left.
3. `turbo run typecheck` and `prettier --check .` pass.
4. Quick throwaway checks (delete afterwards). In a non-generated `.ts`/`.tsx` file in `apps/web`:
   - an unused import is auto-removed by `eslint --fix`;
   - `import * as React from 'react'` is an **error**;
   - `import type * as React from 'react'` is an **error**;
   - `React.useState(...)` and `React.ReactNode` are **errors**;
   - `import { useState } from "react"` plus `import type { ReactNode } from "react"` (two statements) is fine and not reported by `import-x/no-duplicates`;
   - `import { useState, type ReactNode } from "react"` (inline `type`) is an **error**, and `eslint --fix` rewrites it into two statements;
   - importing something used only as a type with a normal `import { X }` is an **error** and is auto-fixed to `import type { X }`;
   - `for (let i = 0; i < 3; i += 1) {}`, `while (...)`, `do { } while (...)` and `continue` are **errors**, while `for (const x of y)` is fine;
   - `import x from './foo'` and `import x from '../foo'` are **errors**, while `@/foo` is fine;
   - `console.log` and `null` are allowed;
   - an unused `const _x = 1` is reported (no-underscore-dangle), while an unused function parameter `_event` is not;
   - a Next.js-specific rule is active (for example `@next/next/no-img-element` flags a plain `<img>`).
     In `packages/ui/src/components/**` (generated code): `import * as React from 'react'` and `React.forwardRef` give **no** error, loops are still errors.
5. The shadcn CLI still works: add one component with `shadcn add` and confirm it lints without manual edits.
6. **Effective config check** (catches presets overriding my rules). Run `eslint --print-config <file>` from the workspace for one file in `apps/web` (for example `app/page.tsx`) and one in `packages/ui` (for example `src/components/button.tsx`). In the output confirm:
   - `no-unused-vars` is `0`/`off` and `@typescript-eslint/no-unused-vars` is `0`/`off`;
   - `unused-imports/no-unused-imports` is `2`/`error` and `unused-imports/no-unused-vars` is `1`/`warn`;
   - `@typescript-eslint/consistent-type-imports` is `2`/`error` with `fixStyle: 'separate-type-imports'`, and `import-x/consistent-type-specifier-style` is `2`/`error` with `prefer-top-level`;
   - `no-underscore-dangle` is `2`/`error` with `_id` allowed;
   - `no-restricted-syntax` contains the loop bans and, for `apps/web` (not the generated `packages/ui` components), the three React selectors;
   - `no-restricted-imports` contains the `./*` and `../*` patterns with the right alias in the message;
   - `eslint-config-prettier` formatting rules are off.
     Also lint a file with one unused local variable: it must be reported **once**, by `unused-imports/no-unused-vars`, not also by a `@typescript-eslint` rule.
     If any value differs, the cause is composition order. Fix the order (section 2.1) instead of adding more overrides. Report the corrected output to me.

---

## 9. Final report

At the end, give me: the final file tree of `packages/eslint-config`, the dependencies added and where, any rules you relaxed or skipped and why, tsconfig changes, and manual follow-ups for me, and the list of files where you replaced loops, React namespace usage or relative imports.
