<!-- BEGIN:nextjs-agent-rules -->
This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in node_modules/next/dist/docs/ (resolved from this file's directory; in monorepos the next package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by next dev — verify at node_modules/next/dist/server/lib/generate-agent-files.js. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md

Instructions for AI coding agents (Cursor, Claude Code, Copilot, Codex, Windsurf and others) working in this repository. Read this file fully before making any change. Follow it even when the user's request does not mention these rules.

If a request conflicts with this file, say so and ask before proceeding.

## 0. Next.js (read first)

- The block above is managed by `next dev`. Do not edit, move or delete anything between the `BEGIN:nextjs-agent-rules` and `END:nextjs-agent-rules` markers. Put all project rules outside it, as below.
- Before writing or changing any Next.js code (routing, data fetching, caching, config, middleware or proxy files, metadata, server actions), read the relevant guide in the installed Next.js docs: `node_modules/next/dist/docs/`. In this monorepo, `next` is installed for `apps/agency` and `apps/super-admin`, so look in `apps/agency/node_modules/next/dist/docs/` (or wherever the package manager actually places it; check with the package manager if it is not found).
- Do not rely on memory of older Next.js versions. Heed deprecation notices in the docs and in build/lint output.
- If the docs and this file disagree on a Next.js API, the installed docs win. Tell the user about the conflict.

## 1. Project overview

Turborepo and pnpm monorepo created from the shadcn/ui monorepo template (https://ui.shadcn.com/docs/monorepo). See `PROJECT_STRUCTURE.md` for the full tree.

Layout (verify against the actual repo before assuming):

- `apps/agency`: agency-facing Next.js app (port 3000)
- `apps/super-admin`: super-admin Next.js app (port 3001)
- `packages/ui`: shared UI package, imported as `@workspace/ui/...`
  - `src/components/`: shadcn-generated components (`@workspace/ui/components/*`)
  - `src/primitives/`: hand-written layout and typography primitives (`@workspace/ui/primitives/*`)
  - Always check this package before building any UI (see section 8, "Shared primitives and component reuse")
- `packages/env`: validated environment variables, imported as `@workspace/env/<app>`
- `packages/eslint-config`: shared ESLint flat config (`@workspace/eslint-config`)
- `packages/typescript-config`: shared tsconfig bases (`@workspace/typescript-config`)

Use the package manager already used by the repo (check the lockfile and the `packageManager` field). Never mix package managers and never create a second lockfile.

Node 24 is the target (the apps declare Node 24 or newer; the root requires 20.9 or newer). There is no `.nvmrc`. Do not change the Node version without being asked.

## 2. Commands

Run commands from the repo root through Turborepo unless a single workspace is clearly the target.

| Purpose                        | Command                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------ |
| Lint everything                | `turbo run lint`                                                                                 |
| Lint and auto-fix              | `turbo run lint:fix`                                                                             |
| Type check                     | `turbo run typecheck`                                                                            |
| Format whole repo              | `<pm> run format` from the root (Prettier, writes)                                               |
| Check formatting, whole repo   | `<pm> run format:check` from the root                                                            |
| Format one workspace           | `<pm> --filter <workspace> format`, `turbo run format --filter=<workspace>`, or `<pm> run format` inside the workspace |
| Check formatting, one workspace | the same with `format:check`                                                                    |
| Validate env for both apps     | `<pm> run check:env` from the root                                                               |
| Validate env for one app       | `<pm> --filter @workspace/env check:agency` or `check:super-admin`                               |
| Build                          | `turbo run build`                                                                                |
| Run one app in dev             | `<pm> --filter agency dev` or `<pm> --filter super-admin dev`                                    |

Use the repo's scripts (`<pm> run <script>`) rather than guessing. If a script listed here does not exist, tell the user instead of inventing one.

## 3. Definition of done (mandatory before finishing any task)

Before reporting a task as complete, you must have run, on the affected workspaces:

- `lint`: no errors. Do not add new warnings if you can avoid them.
- `typecheck`: passes.
- `format:check`: passes. If it fails, run `format` on the files you changed.
- `build`: if you changed anything that could affect the build (config, dependencies, routes, exports, environment variables).
- `check:env`: if you added, renamed or removed an environment variable.

If something fails and you cannot fix it, say exactly what failed and why. Never claim success without running these checks.

## 4. ESLint rules (the config is the source of truth)

The shared config lives in `packages/eslint-config`. It is intentionally lightweight:

- `@eslint/js` recommended
- `typescript-eslint` recommended (not strict, no type-aware linting)
- Next.js config (`eslint-config-next` or equivalent) for the apps
- React and React Hooks rules for React packages
- `eslint-plugin-import-x` (small rule set)
- `eslint-plugin-unused-imports`
- `eslint-config-prettier` last, which only disables conflicting rules

Import the shared config through `@workspace/eslint-config/base`, `@workspace/eslint-config/next` or `@workspace/eslint-config/react-internal`. The old `@workspace/eslint-config/next-js` path no longer exists.

### Hard bans (lint errors)

These are enforced as errors. Write code that complies from the start:

1. **No namespace import of React.** Both `import * as React from "react"` and `import type * as React from "react"` are forbidden. Use named imports, with types in their own `import type` statement: `import { useState, Component } from "react"` and `import type { ComponentProps, ReactNode } from "react"`. So `React.Component` becomes `Component`.
2. **No `React.` prefix** in code or types (`React.useState`, `React.ReactNode`, `React.ComponentProps`). Import the name instead. The new JSX transform means React does not need to be imported just for JSX.
3. **No classic loops:** `for (;;)`, `while`, `do...while`, `continue` and `with`. Use `for...of`, `for...in`, or array methods (`map`, `filter`, `reduce`, `some`, `every`, `find`, `flatMap`) instead.
4. **No relative imports** (`./x`, `../x`) in TypeScript files. Use the workspace alias (see section 5).
5. **No underscore-dangling identifiers** except `_id` (`no-underscore-dangle`). Prefixing an unused function parameter with `_` is allowed. Variables must not start with `_`; remove unused variables instead.

The only exception is shadcn-generated code in `packages/ui/src/components/**`, where the React namespace rules (1 and 2) are lifted (see section 8). Everything else, including hand-written components inside `packages/ui`, follows the full rules.

### Environment access rule

- Do not read `process.env` directly in application code (`apps/**`) or in `packages/ui`. Import the validated `env` object instead (see section 14).
- The only places allowed to read `process.env` are `packages/env/src/**` (the `runtimeEnv` mapping and `SKIP_ENV_VALIDATION`) and config files that run before the env package can load (for example `next.config.ts`, `eslint.config.js`).
- If a lint rule enforcing this exists (`no-restricted-properties` on `process.env`), do not weaken it. Add narrow overrides only for the locations above.

### Do

- Fix lint problems by changing the code.
- Use `eslint --fix` for auto-fixable issues.
- Prefix intentionally unused function parameters with `_` (for example `_event`). Remove unused variables instead of prefixing them.
- Write type-only imports as a separate top-level statement, for example `import type { Layout } from "@repo/types";`. Do not use inline type specifiers (`import { useState, type ReactNode } from "react"`); both `consistent-type-imports` (separate style) and `import-x/consistent-type-specifier-style` (prefer-top-level) are errors. A value import and an `import type` from the same module are two separate statements, and that is correct.
- Keep imports free of duplicates.

### Do not

- Do not add `eslint-disable` comments to silence a rule unless there is no reasonable code fix. If you must, disable the single rule on the single line and add a short reason: `// eslint-disable-next-line <rule> -- <reason>`.
- Do not weaken, remove or reorder rules in `packages/eslint-config` to make your change pass.
- Do not add `eslint-config-airbnb-extended`, `eslint-plugin-unicorn`, `eslint-plugin-promise`, `eslint-plugin-only-warn` or `eslint-plugin-prettier`. They were deliberately left out. `only-warn` would turn the hard bans above into warnings.
- Do not turn on `typescript-eslint` strict or type-checked presets, or type-aware linting, unless the user asks.
- Do not change the order of configs in `packages/eslint-config`. Third-party presets (`eslint-config-next`, `typescript-eslint`, React plugins) can re-enable rules, so the project rule blocks (`projectRules`: import-x, unused-imports, general rules, restricted syntax) must stay after all presets, with `eslint-config-prettier` last. For example, the Next.js TypeScript preset turns `@typescript-eslint/no-unused-vars` back on if it comes after the unused-imports config.
- After any change to the ESLint config or its presets, verify the effective config with `eslint --print-config <file>` (for one file in an app and one in `packages/ui`), not just the source. Confirm `@typescript-eslint/no-unused-vars` is off and `unused-imports/no-unused-imports` is an error.
- Do not leave unused imports or unused variables in the code.
- Do not use legacy `.eslintrc*` files. This repo uses flat config only (`eslint.config.js`).
- Do not use `next lint`. Lint scripts use `eslint .`.

## 5. Imports

Always use absolute imports. Relative imports are not allowed.

- In `apps/agency` and `apps/super-admin`: use `@/...` for app code.
- In `packages/ui`: use `@workspace/ui/...`.
- In `packages/env`: use `@workspace/env/...`.
- Shared packages are imported from every workspace through their package name, for example `@workspace/ui/components/button` and `@workspace/env/agency`.

Both `../` and `./` imports are lint errors in TypeScript files (`no-restricted-imports`). This includes same-folder imports and side-effect imports like `import "./globals.css"`.

- Import shared UI from the workspace package, for example `import { Button } from "@workspace/ui/components/button"`. Never import from another workspace using a relative path (`../../packages/ui/...`).
- Do not import from a package that is not declared in the current workspace's `package.json` (`import-x/no-extraneous-dependencies`). If you need a new dependency, add it to the correct workspace (see section 9).
- Do not create circular imports between workspaces.
- Remove unused imports. `eslint --fix` does this automatically (`unused-imports/no-unused-imports`).
- Do not manually reorder imports. Formatting tools handle it.

## 6. TypeScript

- TypeScript is strict. Do not loosen compiler options in `packages/typescript-config` or any `tsconfig.json` to make code compile.
- Avoid `any`. Prefer `unknown` plus narrowing, or a proper type. If `any` is unavoidable, add a short comment explaining why.
- Do not use `// @ts-ignore`. Use `// @ts-expect-error -- <reason>` only when truly necessary.
- Do not use non-null assertions (`!`) to bypass checks without a reason.
- Remember `noUncheckedIndexedAccess` may be on (if it is in the tsconfig): array and record indexing can return `undefined`, so handle it.
- Shared tsconfig bases come from `@workspace/typescript-config`. Extend them, do not copy their contents.
- Keep path aliases in each workspace's `tsconfig.json` consistent with section 5. Do not add new aliases without being asked.
- Every workspace must keep a working `typecheck` script (`tsc --noEmit`).
- `packages/env` has no Next.js typings, so it needs `@types/node` in `devDependencies` and `"types": ["node"]` in its `tsconfig.json` for `process.env`. Keep both.

## 7. Formatting (Prettier)

- Prettier is the only formatter. It runs separately from ESLint (CLI, editor, lint-staged). ESLint uses `eslint-config-prettier` only to disable conflicting rules. Never add `eslint-plugin-prettier` or a `prettier/prettier` ESLint rule.
- One shared config at the repo root (`prettier.config.js`, ESM) plus a root `.prettierignore` and `.editorconfig`. Do not add per-workspace Prettier configs and do not change formatting options without being asked.
- Current style (`prettier.config.js` is the source of truth if it differs): LF line endings, semicolons, double quotes (`singleQuote: false`), 2-space indent, `printWidth` 80, `trailingComma: 'es5'`, always-parenthesized arrow params.
- `prettier-plugin-tailwindcss` sorts Tailwind classes, including inside `cn(...)` and `cva(...)`. Do not hand-sort classes and do not remove the plugin. It must stay last in the plugins array.
- Do not add an import-sorting plugin, and do not manually reorder imports to match a preferred style.
- Use double quotes in all code (strings, imports, JSX attributes). Do not write single-quoted strings by hand; Prettier would rewrite them anyway.
- Do not hand-format code against Prettier's output (spacing, quotes, commas, line width, class order). Run the formatter instead: `format` for write, `format:check` to verify.
- After editing files, run Prettier on the files you changed (`prettier --write <files>`) or the `format` script of the affected workspace. Do not run the repo-wide format as part of an unrelated change, so the diff stays focused. Use the root `format` only when the task is about formatting.
- Workspace `format` scripts pass `--ignore-path ../../.prettierignore`, because Prettier only reads `.prettierignore` from the current directory. Keep that flag, and add the same scripts to any new workspace.
- Do not reformat generated shadcn components by hand. Let Prettier handle them, and do not add them to `.prettierignore` to avoid formatting.
- Lockfiles, `.next`, `.turbo`, `dist`, `coverage` and other generated output stay in `.prettierignore`. Do not format them.
- Editor settings live in `.vscode/settings.json` (format on save, 2-space indent, LF line endings, final newline, trimmed trailing whitespace, Prettier as default formatter, ESLint fix on save). Do not remove or change these keys, and merge into the file instead of overwriting it.

## 8. shadcn/ui and packages/ui rules

- Components in `packages/ui/src/components` are mostly generated by the shadcn CLI. Add them with the CLI (`shadcn add <component>`, run in the correct workspace as described in the shadcn monorepo docs, for example `pnpm dlx shadcn@latest add button -c apps/agency`) instead of writing them by hand.
- Do not rewrite or restyle generated components just to satisfy lint or taste. If lint complains about generated code, fix the config with a narrow override, or tell the user. Do not mass-edit generated files.
- Generated files in `packages/ui/src/components/**` may keep `import * as React from "react"`, `React.forwardRef` and `React.ComponentProps`. The React namespace rules are lifted only there (narrow override in `packages/ui`). All other rules, including the loop ban and the relative-import ban, still apply.
- Your own code, including your own components in `packages/ui`, must use named React imports. Do not copy the generated style into hand-written code.
- Custom, project-specific components go in a clearly separate place from generated ones when possible, so regeneration does not overwrite them.
- Use the `cn` helper from `@workspace/ui/lib/utils` for class names. Do not duplicate it.
- Styling uses Tailwind. Do not add a second styling system.
- Do not import app code from `packages/ui`. Dependencies go one way: apps depend on packages, never the reverse.

### Shared primitives and component reuse (mandatory)

Before writing any UI, look in `packages/ui` for an existing component. Reuse it instead of writing new markup and utility classes. Do this even when the request does not mention it.

**Lookup order**

1. `@workspace/ui/primitives/*`: layout and typography.
2. `@workspace/ui/components/*`: shadcn components.
3. `apps/<app>/components/`: only for components that are specific to one app.
4. If nothing fits, create the component (see "Creating a new primitive") rather than inlining one-off markup.

**Available primitives** (verify against `packages/ui/src/primitives/` before assuming; the folder is the source of truth)

| Need                                        | Use              | Import                                       |
| ------------------------------------------- | ---------------- | -------------------------------------------- |
| Page section with a centered, padded container | `SectionWrapper` | `@workspace/ui/primitives/section-wrapper`   |
| Flex, grid or stack layout (gap, align, padding) | `Box`            | `@workspace/ui/primitives/box`               |
| Headings (`h1` to `h6`)                     | `Heading`        | `@workspace/ui/primitives/heading`           |
| Body, lead and muted text                   | `Text`           | `@workspace/ui/primitives/text`              |
| Buttons                                     | `Button`         | `@workspace/ui/components/button`            |

**Rules**

- Wrap every page section in `SectionWrapper`. Do not hand-write `mx-auto max-w-* px-*` containers in pages.
- Use `Box` for containers that exist only for layout. Use its props (`direction`, `gap`, `align`, `padding`) before adding utility classes. Use `as` to render a semantic element (`as="header"`, `as="ul"`) instead of wrapping it in an extra `div`.
- Use `Heading` for headings and `Text` for paragraphs. Do not write raw `<h1>` to `<h6>` or `<p>` with font-size, weight or color classes in app code. When the visual size and the semantic level differ, use the primitive's `size` or `as` prop, and never skip heading levels for styling.
- Use the shared `Button` for buttons. Do not style a raw `<button>` or an `<a>` to look like one.
- Use `className` only for one-off adjustments. If the same override appears in two or more places, add a variant to the primitive instead.
- Never copy a primitive into an app (for example `apps/agency/components/box.tsx`). Never create a second component that duplicates one in `packages/ui`.
- A primitive change affects both apps. After editing one, run typecheck and build for `agency` and `super-admin`, not just `@workspace/ui`.
- ESLint does not currently enforce these reuse rules. They are review rules, so follow them without being reminded.

**Creating a new primitive**

- Create it only when no existing primitive fits and it will be used in more than one place. Used by one app only: put it in `apps/<app>/components/`.
- Place it in `packages/ui/src/primitives/<kebab-case-name>.tsx`. Do not put hand-written components in `src/components/`, which is reserved for shadcn-generated code.
- Use a named export, `cn` from `@workspace/ui/lib/utils`, and `cva` from `class-variance-authority` for variants. Type props as `ComponentProps<"element">` (with `ElementType` for an `as` prop), imported by name. Never use the `React.` namespace, and never use relative imports.
- Accept `className`, merge it last with `cn`, spread the remaining props onto the root element, and set a `data-slot` attribute.
- Do not add `"use client"` unless the component needs state, effects or event handlers. Primitives must work as server components.
- Use semantic design tokens (`bg-background`, `text-muted-foreground`, brand tokens from `globals.css`). Do not hardcode colors or spacing values that a token or variant already covers.
- Update the table above and `PROJECT_STRUCTURE.md` when you add, rename or remove a primitive.

## 9. Dependencies

- Add a dependency to the workspace that uses it, not to the root, unless it is repo-wide tooling (Prettier, ESLint, Turborepo, husky, lint-staged). The root needs `eslint` and `prettier` as `devDependencies` because lint-staged runs them from the root; without them, commits fail with `"eslint" is not recognized`.
- Environment validation dependencies (`@t3-oss/env-nextjs`, `zod`, and the check script runners `tsx` and `dotenv-cli`) belong in `packages/env` only. Apps depend on `@workspace/env`, not on those libraries directly.
- Use the package manager's workspace protocol for internal packages (for example `workspace:*`).
- Use `catalog:` for versions owned by the pnpm catalog in `pnpm-workspace.yaml` (React, Next.js, React DOM, themes). Prefer adding shared versions such as `zod` and `@types/node` to the catalog.
- Keep one version of `typescript`, `eslint`, `prettier`, `react` and `next` across the repo.
- Do not use `--force` or `--legacy-peer-deps` to get around peer-dependency conflicts. Report the conflict instead.
- Do not add a dependency for something the repo already solves (for example another date, class-name, or icon library) without asking.
- Do not commit lockfile changes unrelated to the task.

## 10. Code style and conventions

- File names: kebab-case by default (matches shadcn). PascalCase or camelCase only where the surrounding code already does so.
- Prefer named exports. Default exports only where Next.js requires them (`page.tsx`, `layout.tsx`, `route.ts`, config files).
- `console.log` is allowed, but do not leave debugging output in finished code.
- `null` is allowed.
- Keep functions small and focused. Match the style of the surrounding code.
- Do not add comments that restate the code. Comment the reason, not the action.
- Server and client components: add `'use client'` only when required (state, effects, browser APIs, event handlers). Prefer server components in the apps.
- Never import a server-only env object into a client component. Client code may use only the `client` variables (`NEXT_PUBLIC_*`) from the validated env.

## 11. Turborepo and config files

- Do not rename, move or delete `turbo.json`, `eslint.config.js`, `prettier.config.js`, `.prettierignore`, `tsconfig*.json` or workspace config files unless asked.
- If you add a new workspace, it needs: a `package.json` with `lint`, `lint:fix`, `typecheck`, `format` and `format:check` scripts, a `tsconfig.json` extending `@workspace/typescript-config`, an `eslint.config.js` importing the right shared config, and `@workspace/eslint-config` and `@workspace/typescript-config` as `devDependencies`.
- Turborepo runs in strict env mode: a variable that is not declared in `turbo.json` is not passed to tasks and does not affect the cache hash. When you add an environment variable, declare it in the `env` array of the affected task (`build`), or in `passThroughEnv` for values that should not change the cache (for example `PORT`, `SKIP_ENV_VALIDATION`, CI-only tokens).
- If a task or lint cache seems stale after config changes, check the inputs in `turbo.json` instead of deleting caches blindly.

## 12. Git and safety

- Make focused changes. Do not refactor unrelated code or reformat unrelated files.
- Do not commit, push, force-push or rewrite history unless the user asks.
- Never commit secrets. Do not edit `.env*` files with real values. Document variables in each app's `.env.example`.
- `.env.local` and other real env files are gitignored. `.env.example` must stay committed, so `.gitignore` must ignore `.env*` and then re-include `!.env.example`.
- Do not bypass hooks (`--no-verify`) unless the user explicitly asks.
- Do not delete files you did not create unless the task requires it.

## 13. Ports

- Each app has a fixed port in its own `package.json` scripts: `apps/agency` uses 3000 and `apps/super-admin` uses 3001, for both `dev` and `start`.
- `PORT` cannot be configured through `.env` files. Next.js reads the port in the CLI before it loads `.env*`, so a `PORT` entry in `.env.local` is ignored. Do not add `PORT` to the env schema.
- Do not change a port without being asked. If you do, update the scripts, the matching `NEXT_PUBLIC_APP_URL` default in that app's `.env.example`, and `PROJECT_STRUCTURE.md`.
- Do not use shell-specific syntax such as `${PORT:-3000}` in scripts. The repo is developed on Windows too.
- To override a port on one machine, set it in the shell and drop the flag for that run (`PORT=4000 pnpm --filter agency dev`). If this is used with Turborepo, `PORT` must be in `passThroughEnv` for the `dev` task.

## 14. Environment variables

Environment variables are validated at startup and build time by `packages/env` (`@t3-oss/env-nextjs` with Zod).

- **One schema file per app:** `packages/env/src/agency.ts` and `packages/env/src/super-admin.ts`. Fragments used by both apps live in `packages/env/src/shared.ts`. Each app imports only its own schema, so it requires only the variables it uses.
- **Use the validated object.** In app code, write `import { env } from "@workspace/env/agency"` (or `/super-admin`). Never read `process.env` directly (see section 4).
- **Env files live in each app's own directory**, because Next.js loads `.env*` from the app directory and not the monorepo root:
  - `apps/<app>/.env.example`: committed, no secrets, documents every variable
  - `apps/<app>/.env.local`: gitignored, real values
- **Naming:** variables exposed to the browser must start with `NEXT_PUBLIC_` and go in the schema's `client` section. Everything else goes in `server`. Do not put secrets in `NEXT_PUBLIC_*` variables.
- **Adding a variable** takes all of these steps:
  1. Add it to the `server` or `client` schema and to `runtimeEnv` in the correct `packages/env/src/<app>.ts` (or `shared.ts` if both apps use it).
  2. Add it, with a safe placeholder, to that app's `.env.example`.
  3. Declare it in `turbo.json` (`env` for the `build` task, or `passThroughEnv` if it must not affect the cache).
  4. Run `<pm> run check:env`, then the usual checks from section 3.
- Keep `emptyStringAsUndefined: true`, so an empty value fails validation instead of passing as a valid string.
- `SKIP_ENV_VALIDATION=true` skips validation. Use it only for jobs that do not need real values (for example lint or typecheck in CI), and never in production builds. It must be declared in `turbo.json` to reach tasks.
- `check:env` prints variable names only, never values. Do not change it to print values.
- Do not add `PORT` to the schema (see section 13).

## 15. When in doubt

- Look at how similar code in the repo already does it, and follow that.
- Check `packages/ui` (`primitives/` and `components/`) for a component that already does the job before writing new UI.
- Check the shared configs in `packages/eslint-config` and `packages/typescript-config` instead of assuming rules.
- If a rule seems wrong for the task, do not work around it silently. Explain the conflict to the user and propose a change.
- Keep the final summary short: what changed, which checks you ran (lint, typecheck, format, build, check:env), and anything the user must do manually.
