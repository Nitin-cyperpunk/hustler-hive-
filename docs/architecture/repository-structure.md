# Repository structure

| Path | What it contains | Change notes |
| --- | --- | --- |
| `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `turbo.json` | Root scripts, workspace membership, dependency lock, task graph | Root-wide impact; keep manifests and lockfile in sync |
| `apps/web/src/app` | Public website routes, layouts, metadata | Public rendering and SEO behavior |
| `apps/web/src/components`, `apps/web/src/lib` | Website components, data queries, storage, motion helpers | Prefer existing patterns and shared components |
| `apps/admin/src/app` | Login, callback, dashboard pages, server actions, forms | Authentication, role, and data mutation risk |
| `apps/admin/src/lib` | Auth, Supabase clients, email, audit, URLs | Privileged server code; security review needed |
| `apps/admin/src/components/ui` | Admin UI primitives | Reuse before adding duplicates |
| `packages/shared/src` | Shared database types and Supabase helpers | Can affect both apps; review both consumers |
| `packages/ui/src` | Shared UI exports | Can affect both apps |
| `packages/typescript-config` | Shared TS presets | Compiler-wide effects |
| `supabase/config.toml` | Local Supabase CLI configuration | Auth/database behavior; maintainer review |
| `supabase/migrations` | Timestamped schema, policy, function, and storage changes | Ordered, persistent database history; maintainer review required |
| `supabase/seed.sql` | Local sample records | Never run against production |
| `supabase/fix_migration.sql` | Standalone SQL not managed as timestamped migration | Treat as historical/high risk; do not apply as a standard workflow |
| `scripts` | Bootstrap and migration helper scripts | Inspect source and intended environment before running |
| `.env.example`, `.gitignore` | Variable names/placeholders and ignore rules | Keep examples secret-free; preserve secret exclusions |
| `.github` | No tracked workflow/governance files found in this checkout | PR template can guide contributions; owner must configure repository controls |

Next.js `.next`, `node_modules`, `dist`, `.turbo`, build output, and local environment files are generated/local and ignored by `.gitignore`; do not commit them. `packages/shared/src/database.types.ts` is generated-style schema output and must stay aligned with migrations.
