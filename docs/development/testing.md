# Testing and checks

## Available commands

The root `package.json` declares:

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm build
```

Both Next apps declare `lint` (`next lint --max-warnings 0`) and `typecheck` (`tsc --noEmit`). Both declare `build`. Shared packages declare `typecheck`; none declares a test script. The root `format` task is configured in Turbo, but no workspace manifest declares a `format` script. Do not assume `pnpm format` formats source.

No unit, integration, E2E, or dedicated database validation setup was found in the checked-in files. No GitHub Actions CI workflow was found. Therefore these commands are available locally, but no automated pull request execution is verified. Turbo defines `lint` and `typecheck` dependencies on upstream package builds; run from root and inspect failures rather than assuming checks are isolated.

## Before a pull request

Run relevant commands and report exact results. For app/shared changes, the usual baseline is:

```bash
pnpm lint
pnpm typecheck
pnpm build
git diff --check
```

If an existing command fails due to repository/tooling state, include the exact failure and do not claim success. For database work, reset and validate only a local Supabase database using [migration guidelines](../database/migration-guidelines.md). Add screenshots for visible UI changes and describe manual checks. A future test framework or CI check should be a separate reviewed engineering task; it is not implemented by this documentation update.
