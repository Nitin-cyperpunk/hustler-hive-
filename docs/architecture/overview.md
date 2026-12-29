# Architecture overview

This is a pnpm workspace orchestrated by Turborepo. The two Next.js 15 applications use the App Router and share TypeScript packages.

## Application boundaries

- `apps/web` is the public community site. Its routes and page-level metadata are under `src/app`; shared visual pieces are under `src/components`. It reads public-facing content through Supabase server clients and query helpers.
- `apps/admin` is the organizer dashboard. Dashboard pages are under `src/app/(dashboard)`, with route-local `actions.ts` server actions and client components where interaction needs browser state. `src/lib/auth.ts` provides role and permission checks; `src/lib/supabase/admin.ts` creates a privileged service-role client and must stay server-only.
- `packages/shared` exports generated database types, common types, and Supabase environment/client helpers.
- `packages/ui` currently exports a small shared button component. App-specific UI also lives in each app; inspect before duplicating components.
- `packages/typescript-config` supplies shared compiler presets.

Both apps use `src/app` layouts/pages and `src/middleware.ts`. The middleware refreshes Supabase sessions; it is not the sole authorization boundary. Admin pages and server actions use server-side checks, and database access also depends on RLS except where the service-role client bypasses it.

## Data flow and security boundaries

Supabase is the PostgreSQL, Auth, and Storage provider. Browser and cookie-aware server clients use the public publishable/anon key. The admin service-role client is privileged and bypasses RLS, so code using it must perform authentication, authorization, and input validation on the server before sensitive operations. `packages/shared/src/database.types.ts` represents the typed database shape and is generated/maintained from the schema.

Database source-of-truth changes belong in ordered SQL files under `supabase/migrations`. `supabase/seed.sql` is local development seed data. The root-level `supabase/fix_migration.sql` is a standalone SQL file, not a timestamped migration and is not part of the normal ordered migration workflow; do not apply it casually.

## Verified boundaries and gaps

The repository contains no Vercel project configuration, GitHub Actions workflow, CODEOWNERS file, or checked-in branch-protection configuration. The Git remote URL identifies the repository and `main` is the current local branch, but repository settings such as production branch, preview behavior, required reviews, and required checks cannot be confirmed from these files. Owner configuration is required; see [production release](../deployment/production-release.md).

The manifests define build, lint, and typecheck scripts for the apps, but no `test` script or test framework configuration is present. See [testing](../development/testing.md).
