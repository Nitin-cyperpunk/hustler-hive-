# Supabase overview

Supabase is configured locally by `supabase/config.toml` (project id label `Hustler_hive`, PostgreSQL major version 17, local API/database ports 54321/54322). The repo has 15 timestamped migrations, `supabase/seed.sql`, and shared generated-style types in `packages/shared/src/database.types.ts`.

The migrations define public content tables (events and images, projects, gallery, site settings), organizer/profile/invitation and audit records, certificate records, and later team/operations data. Foreign keys link content and user records; indexes and checks are declared in SQL. Inspect the migration files directly for the authoritative current shape: the standalone `supabase/fix_migration.sql` and historical migration names do not necessarily reflect the current deployed schema by themselves.

RLS is enabled and policies/functions are defined in migrations for application and storage data. `public.is_admin` and `public.has_permission` are security-sensitive database helpers. The `community-media` bucket migration sets public reads and role-gated writes/deletes. Public bucket reads mean uploaded objects are publicly retrievable; do not store private data there.

No dedicated local/remote schema comparison, migration CI, or production migration deployment workflow is checked in. Do not claim migrations have been applied to production based on repository history alone. See [migration guidelines](migration-guidelines.md), [RLS guidance](rls-and-security.md), and [storage guidance](storage-guidelines.md).
