# Deployment overview

The apps are independently buildable Next.js applications in `apps/web` and `apps/admin`; root `pnpm build` runs workspace builds through Turbo. The admin defaults to port 3001 and the public app to 3000 in development and start scripts.

The code references Vercel environment variables (`VERCEL_ENV`, `VERCEL_URL`) and production URL fallbacks, and Next config includes a Supabase Storage hostname. These are code-level clues, not proof of a configured Vercel project, production branch, preview deployment, environment scopes, or deployment protection. No `vercel.json` or GitHub Actions workflow is present in the checkout. Confirm deployment facts in Vercel and record owner-approved operational steps before changing them.

Preview and production deploy behavior is therefore **unverified** from repository files. Do not connect contributor branches or change project settings without maintainer direction. See [production release](production-release.md) for owner settings and safe release expectations.
