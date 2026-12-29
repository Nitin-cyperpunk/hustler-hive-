# Coding standards

Use the existing code as the source of style. Apps use TypeScript strict settings and Next.js App Router conventions. Route entry points are `page.tsx`, `layout.tsx`, and `route.ts`; app-local imports use the `@/*` alias to `src/*`. Shared code belongs in `packages/shared` or `packages/ui` only when it is truly consumed across apps.

## UI and components

- Reuse `packages/ui` and existing app components before building another implementation. Admin has local Radix-based primitives in `apps/admin/src/components/ui`.
- Keep components focused. Use descriptive lowercase kebab-case filenames already common in `src/components`; React component/type names use PascalCase.
- Tailwind CSS 4 is configured through PostCSS. Follow existing class and design conventions, including branding assets and responsive layouts.
- Add accessible labels, keyboard behavior, visible focus, semantic structure, and reduced-motion support. The web app already has motion helpers and a reduced-motion hook; preserve that support.
- Include useful loading, error, and empty states where the existing flow needs them. Use the existing `sonner` toast system in the admin app rather than adding a notification package.
- Prefer Next.js image handling and existing asset conventions. Check whether an asset is already present before adding a duplicate.
- Do not add animation libraries or other dependencies without a clear need and maintainer review.

## Server, client, and data

- Keep modules server-rendered by default. Add `"use client"` only for browser state, effects, or event handlers.
- Follow the current Supabase client split: browser/client-safe public client, cookie-aware server client, and admin-only service-role client. Never import privileged code into a client component.
- Admin pages and every server action must enforce server-side authentication and permission checks. Middleware refreshes sessions but does not replace authorization.
- Validate all form/action input on the server. Existing code commonly uses `FormData` and explicit allowlists; follow nearby patterns. Client values, including roles and IDs, are untrusted.
- Keep RLS enabled and meaningful. Service-role queries bypass RLS, so they require explicit server-side permission checks and narrowly scoped operations.
- Follow local Supabase query and error patterns, but do not silently swallow failures in new security-sensitive flows. Avoid logging credentials, tokens, session cookies, personal data, or privileged query details.
- Use existing Supabase-generated `Database` types; when schema changes, update types from the reviewed local schema and include the type diff.

There is no repository-wide test framework or schema validation command configured. State exactly which existing lint, typecheck, build, and manual checks you ran.
