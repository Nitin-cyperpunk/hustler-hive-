# Local development setup

## Requirements and install

The root manifest requires Node.js `>=20` and pins the package manager declaration to pnpm `11.9.0`. Supabase CLI is a root dev dependency (`^2.121.0`); Docker is required for local Supabase services.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

The `cp` command is for Git Bash/WSL. In PowerShell, use `Copy-Item .env.example .env.local`. The root dev command runs workspace development tasks through Turbo: web on port 3000 and admin on port 3001.

## Environment variables

`.env.example` is tracked at the repository root; `.gitignore` ignores `.env`, `.env.local`, and `.env.*.local`. Use only isolated local/development credentials. Do not put credentials in source, issues, PRs, screenshots, or logs.

| Variable | Used by | Browser exposure | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Both apps/shared clients | Public | Development project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Both apps/shared clients | Public | Code also accepts `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Both apps, notably callback | Public | Alternate public key name; set the publishable key or anon key consistently |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin privileged server client | Server only | Required only for code paths using privileged admin operations; never expose to browser |
| `NEXT_PUBLIC_SITE_URL` | Site metadata and links | Public | Local site URL is in example |
| `NEXT_PUBLIC_ADMIN_URL` | Admin URL helper | Public | Local dashboard URL is in example |
| `NEXT_PUBLIC_WHATSAPP_INVITE_URL` | Example/community configuration | Public | Optional; verify current consuming code before relying on it |
| `INITIAL_SUPER_ADMIN_EMAIL` | `scripts/bootstrap-super-admin.mjs` | Server/local only | One-time bootstrap input; remove after bootstrap |
| `INITIAL_SUPER_ADMIN_PASSWORD` | `scripts/bootstrap-super-admin.mjs` | Server/local only | One-time secret; never commit; remove after bootstrap |
| `RESEND_API_KEY` | Admin email helper | Server only | Used to send email |
| `EMAIL_FROM` | Admin email helper | Server config | Optional sender identity |

Next.js exposes values prefixed with `NEXT_PUBLIC_` to browser bundles. The repository does not provide per-app example env files or document a safe development Supabase project. Ask a maintainer for the approved development project and local bootstrap procedure; do not infer production settings from fallback URLs or private local CLI state.

## Local database

With Docker running, use the checked-in Supabase CLI configuration:

```bash
pnpm exec supabase start
pnpm exec supabase db reset
```

`db reset` recreates the local database, applies timestamped migrations, and runs `supabase/seed.sql`. It destroys local database contents. Never point this workflow at a production project. To stop local services, use `pnpm exec supabase stop`.

Do not use `supabase link` or `db push` against production as contributor setup. Remote project association and deployment operations are maintainer responsibilities and are not configured in tracked files.
