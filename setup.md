# Task: Low-friction ESLint, TypeScript and Prettier setup for my shadcn Turborepo

## 0. Goal and philosophy

This repo was created from the official shadcn monorepo template (https://ui.shadcn.com/docs/monorepo). I want a **lightweight, low-friction** lint setup that catches real bugs and keeps imports and formatting clean, **without** a strict style guide fighting the code.

Principles:

- Build on the template's existing `packages/eslint-config`. Do **not** replace it with a large style-guide config.
- **Do not use** `eslint-config-airbnb-extended`, `eslint-plugin-unicorn` or `eslint-plugin-promise`.
- Prettier runs **separately** (CLI and editor). ESLint only uses `eslint-config-prettier` to turn off conflicting rules. **Do not** use `eslint-plugin-prettier`.
- Prefer `warn` over `error` for style-like rules. `error` is for real bugs.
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

Keep the package's current structure and exports (`@workspace/eslint-config/base`, `/next`, `/react-internal`). Extend the existing files instead of creating a new architecture. All files are ESM and use flat config with `defineConfig` from `eslint/config` (ESLint 9.22+; if the installed ESLint is older, upgrade it or use `tseslint.config`).

### 2.1 Base config (`base.js`): used by every workspace

Keep what the template already has (`@eslint/js` recommended, `typescript-eslint` recommended, `eslint-config-prettier`, turbo plugin if present). Then add, in this order:

1. `@eslint/js` recommended
2. `typescript-eslint` **recommended** (not `strict`, not type-checked). Do not enable type-aware linting (`projectService`) unless I ask later, because it slows lint a lot in a monorepo.
3. `eslint-plugin-import-x` with a small rule set (see 2.3)
4. `eslint-plugin-unused-imports` (see 2.4)
5. A few low-friction rules (see 2.5)
6. `eslint-config-prettier` **last**

### 2.2 Next.js config (`next.js`) and React library config (`react-internal.js`)

- `next.js`: base config + the official Next.js flat config (`eslint-config-next`, with `core-web-vitals` and TypeScript variants). Check how the installed Next.js version exposes it (Next 16 exports flat config arrays from `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`; older versions need `@next/eslint-plugin-next` plus `FlatCompat` or manual plugin setup). Use whichever matches the installed version.
- `react-internal.js`: base config + `eslint-plugin-react` (recommended + jsx-runtime), `eslint-plugin-react-hooks` (recommended), and `eslint-plugin-jsx-a11y` only if the template already uses it. Set `react.settings.version: 'detect'`.
- Replace any `next lint` script with `eslint .`.

### 2.3 Import rules (`eslint-plugin-import-x`)

Only these, keep it small:

```js
{
  name: 'x/import-x/rules',
  plugins: { 'import-x': importX },
  rules: {
    'import-x/no-duplicates': 'warn',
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

### 2.5 A few low-friction general rules

```js
{
  name: 'x/general/rules',
  rules: {
    'no-console': 'off',
    'no-void': 'off',
    'consistent-return': 'off',
    'no-underscore-dangle': ['warn', { allow: ['_id'] }],
    '@typescript-eslint/consistent-type-imports': [
      'warn',
      { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
    ],
  },
}
```

### 2.6 Absolute imports only (workspace-aware, kept as `warn`)

I prefer absolute imports over deep relative ones. Keep it as a **warning**, apply to TypeScript files only, and make the alias workspace-aware:

- `apps/web`: message says use `@/*`
- `packages/ui`: message says use `@workspace/ui/*`

Implement it by exporting a small factory, for example `createAbsoluteImportsConfig({ alias: '@/*' })`, from the shared package and calling it in each workspace's own `eslint.config.js`. Use this shape:

```js
{
  name: 'x/general/absolute-imports',
  files: ['**/*.{ts,cts,mts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'warn',
      {
        patterns: [
          {
            group: ['../*'],
            message: `Please use the absolute path '${alias}' instead of parent-relative imports.`,
          },
        ],
      },
    ],
  },
}
```

Only `../*` is restricted. Same-folder imports (`./foo`) stay allowed, because shadcn and Next.js files use them a lot. If I say later that I want `./*` blocked too, it is a one-line change.

### 2.7 What is intentionally NOT included

Do not add these, because they cause friction with shadcn and Next.js:

- bans on `for`, `while`, `continue`, `do...while` loops
- bans on `React.xxx` usage (shadcn code uses `React.forwardRef`, `React.ComponentProps`)
- `eslint-plugin-unicorn`, `eslint-plugin-promise`
- Airbnb rule sets
- `typescript-eslint` `strict` or type-checked rule sets
- `react/jsx-props-no-spreading`, `react/require-default-props`

### 2.8 Global ignores

Add a shared ignores config: `node_modules`, `.next`, `.turbo`, `dist`, `build`, `coverage`, `next-env.d.ts`, `.vercel`, and generated files.

### 2.9 Per-workspace `eslint.config.js`

Each workspace keeps a tiny file that imports the right shared config (`next` for apps, `react-internal` for `packages/ui`, `base` for plain TypeScript packages) plus the absolute-imports factory with that workspace's alias.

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

1. One Prettier config for the whole repo, `prettier.config.js` at the root (ESM). Keep the template's existing options and plugins (such as `prettier-plugin-tailwindcss`) if present. If none exist, use: `singleQuote: true`, `semi: true`, `trailingComma: 'all'`, `printWidth: 100`, `tabWidth: 2`.
2. Add `.prettierignore`: `node_modules`, `.next`, `.turbo`, `dist`, `coverage`, and the lockfile.
3. Root scripts: `format` → `prettier --write .`, `format:check` → `prettier --check .`.
4. ESLint only uses `eslint-config-prettier` (last in the config). No `prettier/prettier` ESLint rule.

---

## 5. Step 5: Turborepo wiring

- Each workspace: `"lint": "eslint ."`, `"lint:fix": "eslint . --fix"`, `"typecheck": "tsc --noEmit"`.
- `turbo.json`: tasks `lint`, `lint:fix`, `typecheck` exist, with the right `dependsOn`. Add `packages/eslint-config/**`, `**/eslint.config.*` and `prettier.config.*` to `inputs` so the cache invalidates when config changes.
- Root scripts: `lint`, `lint:fix`, `typecheck`, `format`, `format:check` through `turbo run ...` or Prettier.
- Each consuming workspace has `@workspace/eslint-config` as a `devDependency` using the package manager's workspace protocol.

---

## 6. Step 6: Dependencies

Install in the right workspace (lint tooling in `packages/eslint-config`, Prettier at the root). Only add what is not already there:

- `eslint` (9+), `@eslint/js`, `typescript-eslint`
- `eslint-config-next` (match the installed Next.js version) or `@next/eslint-plugin-next`
- `eslint-plugin-react`, `eslint-plugin-react-hooks`, and `eslint-plugin-jsx-a11y` only if already used
- `eslint-plugin-import-x`, `eslint-import-resolver-typescript` (only if needed for alias resolution)
- `eslint-plugin-unused-imports`
- `eslint-config-prettier`, `prettier`
- `typescript` (one version repo-wide)

Align versions across the repo. If peer dependencies conflict, stop and explain instead of using `--force` or `--legacy-peer-deps`.

---

## 7. Optional (do last, only if everything above passes)

- husky `pre-commit` + `lint-staged`: run `eslint --fix` on staged `*.{js,mjs,cjs,ts,tsx}` and `prettier --write` on staged `*.{json,md,css,yml,yaml}`. Keep it simple and easy to remove.
- `.vscode/settings.json`: flat config enabled, `source.fixAll.eslint` on save, Prettier as the default formatter. `.vscode/extensions.json`: ESLint and Prettier. Do not overwrite existing settings.

---

## 8. Verification (do this before saying you are finished)

1. Clean install works with no important peer-dependency warnings.
2. `turbo run lint` runs. Errors should be real code issues only. Run `lint:fix` once and summarize what changed. Warnings are fine, but tell me how many there are.
3. `turbo run typecheck` and `prettier --check .` pass.
4. Quick throwaway checks (delete afterwards):
   - an unused import is auto-removed by `eslint --fix`;
   - `import x from '../foo'` gives a **warning** in a `.ts` file;
   - `React.forwardRef` in `packages/ui` gives **no** error;
   - `console.log` and `null` are allowed.
5. The shadcn CLI still works: add one component with `shadcn add` and confirm it lints without manual edits.

---

## 9. Final report

At the end, give me: the final file tree of `packages/eslint-config`, the dependencies added and where, any rules you relaxed or skipped and why, tsconfig changes, and manual follow-ups for me.
