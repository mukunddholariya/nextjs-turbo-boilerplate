<!-- BEGIN:nextjs-agent-rules -->
This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in node_modules/next/dist/docs/ (resolved from this file's directory; in monorepos the next package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by next dev — verify at node_modules/next/dist/server/lib/generate-agent-files.js. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
AGENTS.md

Instructions for AI coding agents (Cursor, Claude Code, Copilot, Codex, Windsurf and others) working in this repository. Read this file fully before making any change. Follow it even when the user's request does not mention these rules.

If a request conflicts with this file, say so and ask before proceeding.

0. Next.js (read first)
The block above is managed by next dev. Do not edit, move or delete anything between the BEGIN:nextjs-agent-rules and END:nextjs-agent-rules markers. Put all project rules outside it, as below.
Before writing or changing any Next.js code (routing, data fetching, caching, config, middleware or proxy files, metadata, server actions), read the relevant guide in the installed Next.js docs: node_modules/next/dist/docs/. In this monorepo, next is installed for apps/web, so look in apps/web/node_modules/next/dist/docs/ (or wherever the package manager actually places it; check with the package manager if it is not found).
Do not rely on memory of older Next.js versions. Heed deprecation notices in the docs and in build/lint output.
If the docs and this file disagree on a Next.js API, the installed docs win. Tell the user about the conflict.
1. Project overview
Turborepo monorepo created from the shadcn/ui monorepo template (https://ui.shadcn.com/docs/monorepo).
Typical layout (verify against the actual repo before assuming):
apps/web: Next.js app
packages/ui: shared shadcn/ui components, imported as @workspace/ui/...
packages/eslint-config: shared ESLint flat config (@workspace/eslint-config)
packages/typescript-config: shared tsconfig bases (@workspace/typescript-config)
Use the package manager already used by the repo (check the lockfile and the packageManager field). Never mix package managers and never create a second lockfile.
Node version comes from .nvmrc or engines. Do not change it without being asked.
2. Commands

Run commands from the repo root through Turborepo unless a single workspace is clearly the target.

Purpose	Command
Lint everything	turbo run lint
Lint and auto-fix	turbo run lint:fix
Type check	turbo run typecheck
Format whole repo	<pm> run format from the root (Prettier, writes)
Check formatting, whole repo	<pm> run format:check from the root
Format one workspace	<pm> --filter <workspace> format, turbo run format --filter=<workspace>, or <pm> run format inside the workspace
Check formatting, one workspace	the same with format:check
Build	turbo run build

Use the repo's scripts (<pm> run <script>) rather than guessing. If a script listed here does not exist, tell the user instead of inventing one.

3. Definition of done (mandatory before finishing any task)

Before reporting a task as complete, you must have run, on the affected workspaces:

lint: no errors. Do not add new warnings if you can avoid them.
typecheck: passes.
format:check: passes. If it fails, run format on the files you changed.
build: if you changed anything that could affect the build (config, dependencies, routes, exports).

If something fails and you cannot fix it, say exactly what failed and why. Never claim success without running these checks.

4. ESLint rules (the config is the source of truth)

The shared config lives in packages/eslint-config. It is intentionally lightweight:

@eslint/js recommended
typescript-eslint recommended (not strict, no type-aware linting)
Next.js config (eslint-config-next or equivalent) for the app
React and React Hooks rules for React packages
eslint-plugin-import-x (small rule set)
eslint-plugin-unused-imports
eslint-config-prettier last, which only disables conflicting rules

Import the shared config through @workspace/eslint-config/base, @workspace/eslint-config/next or @workspace/eslint-config/react-internal. The old @workspace/eslint-config/next-js path no longer exists.

Hard bans (lint errors)

These are enforced as errors. Write code that complies from the start:

No namespace import of React. Both import * as React from "react" and import type * as React from "react" are forbidden. Use named imports, with types in their own import type statement: import { useState, Component } from "react" and import type { ComponentProps, ReactNode } from "react". So React.Component becomes Component.
No React. prefix in code or types (React.useState, React.ReactNode, React.ComponentProps). Import the name instead. The new JSX transform means React does not need to be imported just for JSX.
No classic loops: for (;;), while, do...while, continue and with. Use for...of, for...in, or array methods (map, filter, reduce, some, every, find, flatMap) instead.
No relative imports (./x, ../x) in TypeScript files. Use the workspace alias (see section 5).
No underscore-dangling identifiers except _id (no-underscore-dangle). Prefixing an unused function parameter with _ is allowed. Variables must not start with _; remove unused variables instead.

The only exception is shadcn-generated code in packages/ui/src/components/**, where the React namespace rules (1 and 2) are lifted (see section 8). Everything else, including my own components inside packages/ui, follows the full rules.

Do
Fix lint problems by changing the code.
Use eslint --fix for auto-fixable issues.
Prefix intentionally unused function parameters with _ (for example _event). Remove unused variables instead of prefixing them.
Write type-only imports as a separate top-level statement, for example import type { Layout } from "@repo/types";. Do not use inline type specifiers (import { useState, type ReactNode } from "react"); both consistent-type-imports (separate style) and import-x/consistent-type-specifier-style (prefer-top-level) are errors. A value import and an import type from the same module are two separate statements, and that is correct.
Keep imports free of duplicates.
Do not
Do not add eslint-disable comments to silence a rule unless there is no reasonable code fix. If you must, disable the single rule on the single line and add a short reason: // eslint-disable-next-line <rule> -- <reason>.
Do not weaken, remove or reorder rules in packages/eslint-config to make your change pass.
Do not add eslint-config-airbnb-extended, eslint-plugin-unicorn, eslint-plugin-promise, eslint-plugin-only-warn or eslint-plugin-prettier. They were deliberately left out. only-warn would turn the hard bans above into warnings.
Do not turn on typescript-eslint strict or type-checked presets, or type-aware linting, unless the user asks.
Do not change the order of configs in packages/eslint-config. Third-party presets (eslint-config-next, typescript-eslint, React plugins) can re-enable rules, so the project rule blocks (projectRules: import-x, unused-imports, general rules, restricted syntax) must stay after all presets, with eslint-config-prettier last. For example, the Next.js TypeScript preset turns @typescript-eslint/no-unused-vars back on if it comes after the unused-imports config.
After any change to the ESLint config or its presets, verify the effective config with eslint --print-config <file> (for one file in apps/web and one in packages/ui), not just the source. Confirm @typescript-eslint/no-unused-vars is off and unused-imports/no-unused-imports is an error.
Do not leave unused imports or unused variables in the code.
Do not use legacy .eslintrc* files. This repo uses flat config only (eslint.config.js).
Do not use next lint. Lint scripts use eslint ..
5. Imports
Always use absolute imports. Relative imports are not allowed.
In apps/web: use @/...
In packages/ui: use @workspace/ui/...
Both ../ and ./ imports are lint errors in TypeScript files (no-restricted-imports). This includes same-folder imports and side-effect imports like import "./globals.css".
Import shared UI from the workspace package, for example import { Button } from "@workspace/ui/components/button". Never import from another workspace using a relative path (../../packages/ui/...).
Do not import from a package that is not declared in the current workspace's package.json (import-x/no-extraneous-dependencies). If you need a new dependency, add it to the correct workspace (see section 9).
Do not create circular imports between workspaces.
Remove unused imports. eslint --fix does this automatically (unused-imports/no-unused-imports).
Do not manually reorder imports. Formatting tools handle it.
6. TypeScript
TypeScript is strict. Do not loosen compiler options in packages/typescript-config or any tsconfig.json to make code compile.
Avoid any. Prefer unknown plus narrowing, or a proper type. If any is unavoidable, add a short comment explaining why.
Do not use // @ts-ignore. Use // @ts-expect-error -- <reason> only when truly necessary.
Do not use non-null assertions (!) to bypass checks without a reason.
Remember noUncheckedIndexedAccess may be on (if it is in the tsconfig): array and record indexing can return undefined, so handle it.
Shared tsconfig bases come from @workspace/typescript-config. Extend them, do not copy their contents.
Keep path aliases in each workspace's tsconfig.json consistent with section 5. Do not add new aliases without being asked.
Every workspace must keep a working typecheck script (tsc --noEmit).
7. Formatting (Prettier)
Prettier is the only formatter. It runs separately from ESLint (CLI, editor, optionally lint-staged). ESLint uses eslint-config-prettier only to disable conflicting rules. Never add eslint-plugin-prettier or a prettier/prettier ESLint rule.
One shared config at the repo root (prettier.config.js, ESM) plus a root .prettierignore and .editorconfig. Do not add per-workspace Prettier configs and do not change formatting options without being asked.
Current style (prettier.config.js is the source of truth if it differs): LF line endings, semicolons, double quotes (singleQuote: false), 2-space indent, printWidth 80, trailingComma: 'es5', always-parenthesized arrow params.
prettier-plugin-tailwindcss sorts Tailwind classes, including inside cn(...) and cva(...). Do not hand-sort classes and do not remove the plugin. It must stay last in the plugins array.
Do not add an import-sorting plugin, and do not manually reorder imports to match a preferred style.
Use double quotes in all code (strings, imports, JSX attributes). Do not write single-quoted strings by hand; Prettier would rewrite them anyway.
Do not hand-format code against Prettier's output (spacing, quotes, commas, line width, class order). Run the formatter instead: format for write, format:check to verify.
After editing files, run Prettier on the files you changed (prettier --write <files>) or the format script of the affected workspace. Do not run the repo-wide format as part of an unrelated change, so the diff stays focused. Use the root format only when the task is about formatting.
Workspace format scripts pass --ignore-path ../../.prettierignore, because Prettier only reads .prettierignore from the current directory. Keep that flag, and add the same scripts to any new workspace.
Do not reformat generated shadcn components by hand. Let Prettier handle them, and do not add them to .prettierignore to avoid formatting.
Lockfiles, .next, .turbo, dist, coverage and other generated output stay in .prettierignore. Do not format them.
Editor settings live in .vscode/settings.json (format on save, 2-space indent, LF line endings, final newline, trimmed trailing whitespace, Prettier as default formatter, ESLint fix on save). Do not remove or change these keys, and merge into the file instead of overwriting it. There is no .editorconfig; do not add one unless asked.
8. shadcn/ui and packages/ui rules
Components in packages/ui/src/components are mostly generated by the shadcn CLI. Add them with the CLI (shadcn add <component>, run in the correct workspace as described in the shadcn monorepo docs) instead of writing them by hand.
Do not rewrite or restyle generated components just to satisfy lint or taste. If lint complains about generated code, fix the config with a narrow override, or tell the user. Do not mass-edit generated files.
Generated files in packages/ui/src/components/** may keep import * as React from "react", React.forwardRef and React.ComponentProps. The React namespace rules are lifted only there (narrow override in packages/ui). All other rules, including the loop ban and the relative-import ban, still apply.
Your own code, including your own components in packages/ui, must use named React imports. Do not copy the generated style into hand-written code.
Custom, project-specific components go in a clearly separate place from generated ones when possible, so regeneration does not overwrite them.
Use the cn helper from @workspace/ui/lib/utils for class names. Do not duplicate it.
Styling uses Tailwind. Do not add a second styling system.
Do not import app code from packages/ui. Dependencies go one way: apps depend on packages, never the reverse.
9. Dependencies
Add a dependency to the workspace that uses it, not to the root, unless it is repo-wide tooling (Prettier, Turborepo, husky, lint-staged).
Use the package manager's workspace protocol for internal packages (for example workspace:*).
Keep one version of typescript, eslint, prettier, react and next across the repo.
Do not use --force or --legacy-peer-deps to get around peer-dependency conflicts. Report the conflict instead.
Do not add a dependency for something the repo already solves (for example another date, class-name, or icon library) without asking.
Do not commit lockfile changes unrelated to the task.
10. Code style and conventions
File names: kebab-case by default (matches shadcn). PascalCase or camelCase only where the surrounding code already does so.
Prefer named exports. Default exports only where Next.js requires them (page.tsx, layout.tsx, route.ts, config files).
console.log is allowed, but do not leave debugging output in finished code.
null is allowed.
Keep functions small and focused. Match the style of the surrounding code.
Do not add comments that restate the code. Comment the reason, not the action.
Server and client components: add 'use client' only when required (state, effects, browser APIs, event handlers). Prefer server components in apps/web.
11. Turborepo and config files
Do not rename, move or delete turbo.json, eslint.config.js, prettier.config.js, .prettierignore, tsconfig*.json or workspace config files unless asked.
If you add a new workspace, it needs: a package.json with lint, lint:fix and typecheck scripts, a tsconfig.json extending @workspace/typescript-config, an eslint.config.js importing the right shared config, and @workspace/eslint-config and @workspace/typescript-config as devDependencies.
If a task or lint cache seems stale after config changes, check the inputs in turbo.json instead of deleting caches blindly.
12. Git and safety
Make focused changes. Do not refactor unrelated code or reformat unrelated files.
Do not commit, push, force-push or rewrite history unless the user asks.
Never commit secrets. Do not edit .env* files with real values. Use .env.example for documenting variables.
Do not bypass hooks (--no-verify) unless the user explicitly asks.
Do not delete files you did not create unless the task requires it.
13. When in doubt
Look at how similar code in the repo already does it, and follow that.
Check the shared configs in packages/eslint-config and packages/typescript-config instead of assuming rules.
If a rule seems wrong for the task, do not work around it silently. Explain the conflict to the user and propose a change.
Keep the final summary short: what changed, which checks you ran (lint, typecheck, format, build), and anything the user must do manually.
