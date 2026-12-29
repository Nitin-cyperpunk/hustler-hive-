# Hustlers Hive

Built by students. For students. Run by students.

A student-driven technology community based in Nashik, Maharashtra, organizing meetups, hackathons, workshops, and open-source collaborations. This repository contains the public website, organizer dashboard, shared packages, and Supabase database assets.

## Repository at a glance

| Path | Responsibility |
| --- | --- |
| `apps/web` | Public community website, Next.js App Router, port 3000 |
| `apps/admin` | Organizer dashboard and server actions, port 3001 |
| `packages/shared` | Shared Supabase clients, environment access, database types, and common types |
| `packages/ui` | Shared UI exports |
| `packages/typescript-config` | Shared TypeScript configuration presets |
| `supabase/migrations` | Ordered database and storage schema migrations |
| `supabase/config.toml` | Supabase local development configuration |
| `supabase/seed.sql` | Development seed data; local only |
| `scripts` | Administrative/bootstrap scripts; review before use |

See [architecture overview](docs/architecture/overview.md) and [repository structure](docs/architecture/repository-structure.md).

## Stack

- Node.js 20 or newer; pnpm 11.9.0 as declared in the root manifest
- pnpm workspaces and Turborepo 2
- Next.js 15 App Router, React 19, and TypeScript 5
- Tailwind CSS 4, with Radix UI primitives in the admin app
- Supabase PostgreSQL, Auth, Storage, and RLS; `@supabase/ssr` for cookie-aware clients

Dependency ranges are declared in each package manifest; see those manifests and `pnpm-lock.yaml` for installed resolutions.

## Local setup

1. Install Node.js 20+ and pnpm 11.9.0. Docker is needed when running the local Supabase stack.
2. Fork and clone the repository using the [contributor workflow](CONTRIBUTING.md).
3. Install dependencies and create local settings:

   ```bash
   pnpm install
   cp .env.example .env.local
   ```

4. Fill in local or development Supabase values in `.env.local`. `SUPABASE_SERVICE_ROLE_KEY` is server-only. Never use production credentials for local development. The example includes bootstrap variables; use them only for the documented one-time local bootstrap and remove them afterwards.
5. Start the apps with `pnpm dev`. The site is at `http://localhost:3000`; the dashboard is at `http://localhost:3001`.

The tracked `.env.example` currently does not provide a complete standalone local Supabase setup. See [local setup](docs/development/local-setup.md) for variable scope and the database workflow.

## Commands

Run from the repository root:

| Command | Purpose |
| --- | --- |
| `pnpm install` | Install workspace dependencies |
| `pnpm dev` | Start workspace development tasks |
| `pnpm build` | Build workspace packages and applications |
| `pnpm lint` | Run configured workspace lint tasks |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm format` | Run configured format tasks (no package currently declares a `format` script) |
| `pnpm clean` | Run workspace cleanup tasks |

There is no `test` script or unit, integration, or browser test setup declared in the checked-in package manifests. Do not report automated tests as passing when none ran. Details are in [testing](docs/development/testing.md).

## Supabase and data safety

The migration history covers organizer roles and permissions, profiles and invitations, events and event images, projects, gallery images, site settings, audit logs, certificates, and later team/operations data. SQL migrations also define constraints, indexes, functions, triggers, RLS policies, and the `community-media` Storage bucket. Inspect migrations for exact current behavior; the standalone `supabase/fix_migration.sql` is not part of the ordered migration stream.

For local-only database work, start Docker and use:

```bash
pnpm exec supabase start
pnpm exec supabase db reset
```

Reset is destructive to the local database and applies migrations plus `supabase/seed.sql`. Never point it at production. Create migrations with `pnpm exec supabase migration new descriptive_name`; see [migration guidelines](docs/database/migration-guidelines.md) before changing schema, RLS, or Storage.

## Contributing

External contributors should fork the official repository, work on a feature branch, and open a pull request to `main`. Direct pushes to official `main` are not the contributor workflow. Start with [CONTRIBUTING.md](CONTRIBUTING.md), then review [coding standards](docs/development/coding-standards.md), [database migration guidelines](docs/database/migration-guidelines.md), [security guidance](docs/security/security-guidelines.md), and the [pull request template](.github/PULL_REQUEST_TEMPLATE.md).

## Community

Community destinations are managed in site settings and app configuration. This repository does not establish a canonical contribution discussion or support URL; use the official repository’s Issues and Discussions, if enabled, for project questions. For suspected vulnerabilities, follow [security reporting guidance](docs/security/security-guidelines.md) and do not post exploitable details publicly.
