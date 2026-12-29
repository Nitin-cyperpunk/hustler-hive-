# Security guidelines

## Credentials and configuration

Never commit `.env` values, credentials, passwords, tokens, session cookies, or private keys. `.gitignore` excludes local env files and PEM files; preserve these exclusions. Public-prefixed `NEXT_PUBLIC_*` variables are browser-visible and must contain only values intended to be public. `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and bootstrap password values are server-side secrets.

Use the root `.env.example` as a list of names and placeholders only. Never use production credentials locally or paste secrets into an issue, PR, chat, screenshot, or logs. If a secret is exposed, notify maintainers privately and rotate/revoke it through the credential owner’s process; removing it from a later commit does not make it safe.

## Authentication and authorization

Use Supabase’s existing SSR/browser client patterns. Validate the user server-side with the existing auth helpers, check permissions in every protected page/action, and validate inputs server-side. Middleware refreshes cookies but is not a complete authorization gate. Do not trust client-supplied role claims or user metadata.

The service-role client bypasses RLS. Keep it out of client modules, minimize its use, and add explicit permission checks before privileged reads/writes. Never disable RLS or bypass authorization to make a feature work. Treat auth callbacks, invitations, role changes, and admin actions as high risk.

## Data, uploads, and logs

Keep database operations typed and parameterized through Supabase APIs. Preserve constraints and RLS. Restrict upload type/size and consider public visibility. Do not log secrets, access tokens, or unnecessary personal data. Use clear error handling without returning privileged internals to the browser.

Report suspected vulnerabilities privately to a repository owner. No verified private security contact or disclosure policy is present in the tracked repository, so owner action is needed to publish one. Do not disclose exploitable details in public Issues.
