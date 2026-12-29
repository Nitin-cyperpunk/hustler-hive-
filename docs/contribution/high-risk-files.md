# High-Risk Files and Protected Areas

These areas can change access, data integrity, multiple applications, or production behavior. They are not forbidden, but changes require a clear rationale, focused tests/evidence, and maintainer review before merge.

| Area | Examples | Why review is needed |
| --- | --- | --- |
| Root tooling | `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `turbo.json` | Affects installs, task execution, and all workspaces |
| Shared packages | `packages/shared/**`, `packages/ui/**`, TypeScript presets | May affect both applications or schema typing |
| Authentication | `apps/admin/src/app/auth/callback/route.ts`, `apps/admin/src/lib/auth.ts`, login/onboarding actions | Session establishment, invitation validation, role gates |
| Middleware | `apps/admin/src/middleware.ts`, `apps/web/src/middleware.ts` | Cookie/session behavior across routes; middleware alone is not authorization |
| Privileged data access | `apps/admin/src/lib/supabase/admin.ts`, server actions using service-role client | Service-role access bypasses RLS |
| Roles and permissions | `apps/admin/src/app/(dashboard)/team/actions.ts`, auth helpers, corresponding SQL | Role escalation or loss of access can affect production users |
| Database history | `supabase/migrations/**`, `supabase/seed.sql`, `packages/shared/src/database.types.ts` | Persistent data, foreign keys, functions, triggers, RLS, and application typing |
| Storage | Storage bucket/policy migrations and upload components/actions | Public exposure, file validation, and write/delete access |
| Environment/deployment | `.env.example`, `.gitignore`, `supabase/config.toml`, deployment-related code | Secret exposure, local/remote targeting, or release behavior |
| Admin/public route boundaries | `apps/admin/src/app/**`, `apps/web/src/app/**` | Role-protected operations or public content behavior |

For high-risk PRs, explain threat/impact, show negative as well as positive authorization tests where applicable, identify migration ordering and recovery, and confirm no secret or production target is involved. Never test destructive work on production.
