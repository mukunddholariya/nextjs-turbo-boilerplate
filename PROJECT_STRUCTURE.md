# Project Structure

This repository is a pnpm and Turborepo monorepo for two Next.js applications
and shared workspace packages.

## Technology Summary

| Area                   | Technology                          |
| ---------------------- | ----------------------------------- |
| Package manager        | pnpm 11.25.0                        |
| Monorepo runner        | Turborepo 2.11.13                   |
| Applications           | Next.js 16.4.6, React 19.3.1        |
| Language               | Strict TypeScript                   |
| Styling                | Tailwind CSS 4, shadcn/ui, Radix UI |
| UI themes              | `next-themes`                       |
| Component icons        | Phosphor Icons                      |
| Linting                | ESLint 9.22 flat configuration      |
| Formatting             | Prettier 3.10.1                     |
| Git hooks              | Husky 9 with lint-staged 17         |
| Environment validation | T3 Env 0.13.11 with Zod 4.6.7       |

The root package requires Node.js 20.9 or newer, while each Next.js application
currently declares Node.js 24 or newer. Use Node.js 24 with pnpm 11 for the
most consistent setup.

There is currently no `.nvmrc` file.

## Repository Tree

```text
seo-manager/
├── apps/
│   ├── agency/
│   │   ├── app/
│   │   │   ├── favicon.ico
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/
│   │   │   └── theme-provider.tsx
│   │   ├── components.json
│   │   ├── eslint.config.js
│   │   ├── next.config.ts
│   │   ├── next-env.d.ts
│   │   ├── package.json
│   │   ├── postcss.config.mjs
│   │   └── tsconfig.json
│   └── super-admin/
│       ├── app/
│       │   ├── favicon.ico
│       │   ├── layout.tsx
│       │   └── page.tsx
│       ├── components/
│       │   └── theme-provider.tsx
│       ├── components.json
│       ├── eslint.config.js
│       ├── next.config.ts
│       ├── next-env.d.ts
│       ├── package.json
│       ├── postcss.config.mjs
│       └── tsconfig.json
├── packages/
│   ├── eslint-config/
│   │   ├── base.js
│   │   ├── eslint.config.js
│   │   ├── next.js
│   │   ├── package.json
│   │   ├── react-internal.js
│   │   ├── README.md
│   │   └── tsconfig.json
│   ├── typescript-config/
│   │   ├── base.json
│   │   ├── eslint.config.js
│   │   ├── nextjs.json
│   │   ├── package.json
│   │   ├── react-library.json
│   │   ├── README.md
│   │   ├── tsconfig.json
│   │   └── typecheck.d.ts
│   ├── env/
│   │   ├── src/
│   │   │   ├── agency.ts
│   │   │   ├── shared.ts
│   │   │   └── super-admin.ts
│   │   ├── eslint.config.js
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── ui/
│       ├── src/
│       │   ├── components/
│       │   │   └── button.tsx
│       │   ├── lib/
│       │   │   └── utils.ts
│       │   └── styles/
│       │       └── globals.css
│       ├── components.json
│       ├── eslint.config.js
│       ├── package.json
│       ├── postcss.config.mjs
│       ├── tsconfig.json
│       └── tsconfig.lint.json
├── .husky/
├── .editorconfig
├── .gitignore
├── .prettierignore
├── AGENTS.md
├── CLAUDE.md
├── PROJECT_STRUCTURE.md
├── README.md
├── eslint.config.mjs
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── prettier.config.js
├── setup.md
├── tsconfig.json
└── turbo.json
```

Generated directories such as `node_modules`, `.next`, `dist`, `build`,
`.turbo`, `coverage`, and `.vercel` are not source directories and must not be
edited manually.

## Workspace Boundaries

### `apps/agency`

Agency-facing Next.js application.

- Uses the App Router.
- Root route: `app/page.tsx`.
- Root layout and font setup: `app/layout.tsx`.
- Shared theme provider: `components/theme-provider.tsx`.
- Uses `@/*` absolute imports.
- Imports shared UI through `@workspace/ui/*`.
- Its shadcn configuration points generated app components to `@/components`
  and shared UI components to `@workspace/ui/components`.

### `apps/super-admin`

Super-admin Next.js application.

- Uses the App Router.
- Mirrors the initial structure of `apps/agency`.
- Root route: `app/page.tsx`.
- Root layout and font setup: `app/layout.tsx`.
- Shared theme provider: `components/theme-provider.tsx`.
- Uses `@/*` absolute imports.
- Imports shared UI through `@workspace/ui/*`.

The applications currently use separate Next.js source trees but share common
UI and styling packages.

### `packages/env`

Shared environment validation package.

- Package name: `@workspace/env`.
- `src/shared.ts` contains server variables used by both applications.
- `src/agency.ts` validates Agency-specific variables.
- `src/super-admin.ts` validates Super Admin-specific variables.
- Uses `@t3-oss/env-nextjs` and Zod.
- Exports `@workspace/env/agency`, `@workspace/env/shared`, and
  `@workspace/env/super-admin`.

The current baseline validates:

| Variable              | Scope                   | Type          | Requirement                                                  |
| --------------------- | ----------------------- | ------------- | ------------------------------------------------------------ |
| `NODE_ENV`            | Shared                  | Server        | Required by the Next.js runtime; development fallback in Zod |
| `NEXT_PUBLIC_APP_URL` | Agency                  | Public client | Required, valid URL                                          |
| `NEXT_PUBLIC_APP_URL` | Super Admin             | Public client | Required, valid URL                                          |
| `SKIP_ENV_VALIDATION` | Shared operational flag | Server        | Optional; set to `true` to bypass validation                 |

Environment modules are imported in both Next.js configuration and root layouts
so invalid configuration fails during configuration loading and layout
initialization.

### `packages/ui`

Shared React and shadcn/ui package.

- Package name: `@workspace/ui`.
- Shared exports include:
  - `@workspace/ui/components/*`
  - `@workspace/ui/lib/*`
  - `@workspace/ui/hooks/*`
  - `@workspace/ui/globals.css`
  - `@workspace/ui/postcss.config`
- `src/components/button.tsx` contains the shared Button component.
- `src/lib/utils.ts` exports the `cn` helper.
- `src/styles/globals.css` contains Tailwind styles and the light/dark design
  tokens.
- `@workspace/ui/*` is the package alias for imports from both applications.

### `packages/eslint-config`

Shared flat ESLint configuration package.

- `base.js`: base JavaScript/TypeScript presets and project rules.
- `next.js`: Next.js Core Web Vitals and TypeScript presets.
- `react-internal.js`: React and React Hooks presets.
- `eslint.config.js`: lint configuration for the package itself.
- Exported package paths:
  - `@workspace/eslint-config/base`
  - `@workspace/eslint-config/next`
  - `@workspace/eslint-config/react-internal`

The configuration enforces absolute imports, top-level type imports, no classic
loops, and no React namespace imports in project code. Generated shadcn
components receive a narrow exception for React namespace syntax.

### `packages/typescript-config`

Shared strict TypeScript configuration package.

- `base.json`: common strict compiler settings.
- `nextjs.json`: Next.js bundler and JSX settings.
- `react-library.json`: React JSX library settings.
- Workspaces extend these base configurations rather than duplicating compiler
  options.

## pnpm Workspace Configuration

`pnpm-workspace.yaml` declares:

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

It also declares a pnpm catalog for shared React, Next.js, React DOM, and theme
versions. Workspaces use `catalog:` in dependencies when the version is owned
by the catalog.

Internal dependencies use the pnpm workspace protocol, for example:

```json
"@workspace/ui": "workspace:*"
"@workspace/eslint-config": "workspace:*"
"@workspace/typescript-config": "workspace:*"
```

## Path Aliases

| Workspace          | Alias              | Resolves to          |
| ------------------ | ------------------ | -------------------- |
| `apps/agency`      | `@/*`              | `apps/agency/*`      |
| `apps/agency`      | `@workspace/ui/*`  | `packages/ui/src/*`  |
| `apps/super-admin` | `@/*`              | `apps/super-admin/*` |
| `apps/super-admin` | `@workspace/ui/*`  | `packages/ui/src/*`  |
| `packages/env`     | `@workspace/env/*` | `packages/env/src/*` |
| `packages/ui`      | `@workspace/ui/*`  | `packages/ui/src/*`  |

Relative imports are prohibited in TypeScript and TypeScript React source files.
Use the workspace alias instead. Side-effect styles are imported through
workspace exports, for example:

```tsx
import "@workspace/ui/globals.css";
```

## Environment Files

Next.js loads `.env*` files from the application directory. The repository therefore
stores one committed example file in each app:

```text
apps/agency/.env.example
apps/super-admin/.env.example
```

Create local values in app-specific ignored files:

```text
apps/agency/.env.local
apps/super-admin/.env.local
```

Do not commit `.env.local`, `.env.production.local`, or other files containing
real secrets. `.env.example` files are intentionally allowed by `.gitignore`.

For Vercel, configure variables separately for each app/project, or use:

```bash
vercel env pull apps/agency/.env.local
vercel env pull apps/super-admin/.env.local
```

Next.js loads variables in this order: `process.env`, environment-specific local
files, `.env.local`, environment-specific files, then `.env`.

## Root Commands

Run all root commands from the repository root.

### Install dependencies

```bash
pnpm install
```

### Start all applications

```bash
pnpm dev
```

This runs `turbo dev` and starts every workspace that defines a `dev` script.
Running an individual app avoids starting the whole monorepo:

```bash
pnpm --filter agency dev
pnpm --filter super-admin dev
```

To choose explicit ports:

```bash
pnpm --filter agency dev -- --port 3000
pnpm --filter super-admin dev -- --port 3001
```

### Build

```bash
pnpm build
```

Equivalent to `turbo build`. Turborepo first builds dependencies required by
the configured workspaces.

Build one application:

```bash
pnpm --filter agency build
pnpm --filter super-admin build
```

### Start a built Next.js application

```bash
pnpm --filter agency start
pnpm --filter super-admin start
```

Run these only after a successful build.

### Lint

```bash
pnpm lint
pnpm lint:fix
```

Lint checks every workspace; lint fix also runs workspace lint-fix scripts.

Lint one workspace:

```bash
pnpm --filter agency lint
pnpm --filter super-admin lint
pnpm --filter @workspace/ui lint
pnpm --filter @workspace/eslint-config lint
pnpm --filter @workspace/typescript-config lint
```

### Type checking

```bash
pnpm typecheck
```

Turborepo runs each workspace's `typecheck` script. Check one workspace with:

```bash
pnpm --filter agency typecheck
pnpm --filter super-admin typecheck
pnpm --filter @workspace/ui typecheck
```

### Formatting

```bash
pnpm format
pnpm format:check
```

The format command writes repository-wide changes. Use workspace formatting for
a focused change:

```bash
pnpm --filter agency format
pnpm --filter agency format:check
pnpm --filter super-admin format
pnpm --filter @workspace/ui format
```

### Turborepo utility commands

```bash
pnpm exec turbo run build --dry
pnpm exec turbo run lint --filter=agency
pnpm exec turbo run typecheck --filter=@workspace/ui
```

## Workspace Scripts

### Root `package.json`

| Script         | Command               |
| -------------- | --------------------- |
| `dev`          | `turbo dev`           |
| `build`        | `turbo build`         |
| `lint`         | `turbo run lint`      |
| `lint:fix`     | `turbo run lint:fix`  |
| `typecheck`    | `turbo run typecheck` |
| `format`       | `prettier --write .`  |
| `format:check` | `prettier --check .`  |
| `prepare`      | `husky`               |

### Application scripts

Both `agency` and `super-admin` expose the same scripts:

| Script         | Command                                                  |
| -------------- | -------------------------------------------------------- |
| `dev`          | `next dev`                                               |
| `build`        | `next build`                                             |
| `start`        | `next start`                                             |
| `lint`         | `eslint .`                                               |
| `lint:fix`     | `eslint . --fix`                                         |
| `typecheck`    | `tsc --noEmit`                                           |
| `format`       | `prettier --write . --ignore-path ../../.prettierignore` |
| `format:check` | `prettier --check . --ignore-path ../../.prettierignore` |

### `packages/ui`

| Script         | Command                                                  |
| -------------- | -------------------------------------------------------- |
| `lint`         | `eslint .`                                               |
| `lint:fix`     | `eslint . --fix`                                         |
| `typecheck`    | `tsc --noEmit`                                           |
| `format`       | `prettier --write . --ignore-path ../../.prettierignore` |
| `format:check` | `prettier --check . --ignore-path ../../.prettierignore` |

### Shared config packages

`packages/eslint-config`, `packages/env`, and `packages/typescript-config`
expose `lint`, `lint:fix`, `typecheck`, `format`, and `format:check` scripts.

## Turborepo Task Configuration

`turbo.json` defines task dependencies and cache outputs:

| Task        | Behavior                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------- |
| `build`     | Depends on upstream `^build` tasks and outputs `.next/**`, except Next.js cache directories |
| `dev`       | Not cached and marked persistent                                                            |
| `lint`      | Depends on upstream `^lint` tasks                                                           |
| `lint:fix`  | Not cached and depends on upstream `^lint` tasks                                            |
| `typecheck` | Depends on upstream `^typecheck` tasks                                                      |
| `format`    | Not cached                                                                                  |

`build`, `lint`, and `typecheck` include relevant workspace, configuration,
environment, and TypeScript inputs. Generated `.next`, `.turbo`, `node_modules`,
and build outputs are excluded or ignored.

The `build` task declares `NODE_ENV`, `NEXT_PUBLIC_APP_URL`, and
`SKIP_ENV_VALIDATION` as environment inputs. This makes the same variable
values affect Turborepo cache keys and prevents strict environment mode from
dropping required values. CI secrets and remote-cache credentials should only
be added to Turborepo configuration after the application actually consumes
them.

## Adding Code

### Add an application route

Create files below `apps/agency/app` or `apps/super-admin/app`:

```text
app/
├── dashboard/
│   └── page.tsx
└── layout.tsx
```

Use Next.js App Router conventions. Read the installed Next.js documentation
before changing routing, server actions, caching, metadata, middleware, proxy,
or server/client component behavior.

### Add an application component

Prefer:

```text
apps/agency/components/feature-name/
```

Use absolute imports such as `@/components/feature-name/example`.

### Add a shared UI component

Use the existing shadcn monorepo command at the repository root:

```bash
pnpm dlx shadcn@latest add button -c apps/agency
```

The UI package's `components.json` and shared alias configuration place
component source in `packages/ui/src/components`. Replace `button` with the
desired component name.

Use the shared component from either application:

```tsx
import { Button } from "@workspace/ui/components/button";
```

Do not import application code from `packages/ui`. UI dependencies only flow
one way: applications depend on `packages/ui`.

## Styling

`packages/ui/src/styles/globals.css` is the shared Tailwind 4 stylesheet.

- Tailwind and shadcn imports are centralised in this file.
- Shared light and dark CSS variables are defined in `:root` and `.dark`.
- Brand tokens include evergreen, forest, signal, canopy, paper, and ink.
- Prettier sorts Tailwind classes with `prettier-plugin-tailwindcss`.
- Use `cn` from `@workspace/ui/lib/utils` for conditional class names.
- App PostCSS files re-export the shared UI PostCSS configuration.

## Theming

Both applications include a client-side `ThemeProvider` backed by `next-themes`.

- Default theme: `system`.
- Attribute: `class`.
- System themes are enabled.
- The `D` keyboard shortcut toggles between resolved light and dark themes.
- Keyboard input targets do not trigger the theme shortcut.

## Code Conventions

- Use 2-space indentation and LF line endings.
- Use double quotes and semicolons.
- Keep Prettier as the formatter.
- Use named exports and named React imports in project code.
- Use separate type imports:

  ```tsx
  import { useState } from "react";
  import type { ComponentProps, ReactNode } from "react";
  ```

- Do not use `React.useState`, `React.ReactNode`, or namespace React imports in
  project code.
- Use `for...of` and `for...in`; classic `for`, `while`, `do...while`,
  `continue`, and `with` are prohibited.
- Relative imports are prohibited in TypeScript source files.
- Remove unused variables and imports; `eslint --fix` removes unused imports.
- `_id` is the only explicitly allowed underscore-dangling identifier.
- Prefixing intentionally unused function parameters with `_` is permitted.
- Do not add Strict or type-aware TypeScript ESLint presets.

## Git Hooks

The root `prepare` script runs Husky.

The `lint-staged` configuration runs:

- ESLint fix and Prettier on JavaScript and TypeScript files.
- Prettier on JSON, Markdown, MDX, CSS, SCSS, YAML, and YML files.

Do not bypass hooks with `--no-verify` unless the repository owner explicitly
requests it.

## Definition of Done

Before completing a change, run the smallest relevant checks:

```bash
pnpm --filter <workspace> lint
pnpm --filter <workspace> typecheck
pnpm --filter <workspace> format:check
```

For a repository-wide or cross-workspace change, also run:

```bash
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

## Change Log

| Date       | Change                                                                    |
| ---------- | ------------------------------------------------------------------------- |
| 2026-12-17 | Added `packages/env` with shared and app-specific Zod/T3 Env schemas.     |
| 2026-12-17 | Added app-local `.env.example` files and allowed them in `.gitignore`.    |
| 2026-12-17 | Added environment validation imports to both Next.js configs and layouts. |
| 2026-12-17 | Added environment variables to the Turborepo `build` cache inputs.        |
| 2026-12-17 | Added Vercel environment-pull and app-local env-file guidance.            |
