# Migration guidelines

Every schema, function, trigger, index, RLS, or storage-policy change must be an ordered Supabase migration. Use the preferred format `YYYYMMDDHHMMSS_descriptive_name.sql`, matching the timestamped files under `supabase/migrations` (existing files currently use 14-digit timestamps).

Create a file with the installed Supabase CLI:

```bash
pnpm exec supabase migration new descriptive_name
```

Review the generated filename and ensure it sorts after its dependencies. Do not edit an already shared/applied migration to change history; add a new forward migration.

## Local authoring and validation

1. Start Docker and run `pnpm exec supabase start`.
2. Add the SQL migration and update related typed application code as needed.
3. Run `pnpm exec supabase db reset` against the local stack. This resets local data, applies all migrations in order, then runs `supabase/seed.sql`.
4. Exercise affected queries, policies, and flows locally. Inspect the resulting schema and verify constraints/indexes and RLS behavior with relevant roles. There is no automated migration test suite in the repo.
5. Update `packages/shared/src/database.types.ts` from the local schema when types changed. Review the generated diff; never generate types from a production connection as routine contributor work.
6. Include migration name, compatibility, data impact, and validation evidence in the PR.

## Safe evolution

- **Add columns:** consider nullability/defaults and deployed app compatibility. Prefer a staged nullable/additive rollout before backfill and `NOT NULL` when existing rows need migration.
- **Rename/remove columns:** treat as breaking and destructive. Use expand/migrate/contract across deployments; remove only after dependent versions and data are accounted for and maintainers approve.
- **Constraints:** inspect existing data and define a safe backfill/validation path before enforcing a new constraint.
- **Indexes:** explain query need and operational impact. Consider concurrent index creation where supported and ensure migration transaction/tool behavior is understood.
- **RLS:** specify SELECT/INSERT/UPDATE/DELETE behavior for anonymous, authenticated, and each intended role. Test positive and negative cases. Never disable RLS to make a feature pass.
- **Storage:** account for public visibility, object path rules, upload/update/delete permissions, size and MIME restrictions, and existing objects.
- **Seed data:** `supabase/seed.sql` is local-only and currently contains development sample rows. Never use it against production.

Drop table/column, bulk deletion, role/auth table, RLS, storage policy removal, and production-critical constraint changes require explicit maintainer review and a data/backfill/recovery plan before merge. Preserve data by default.

## Rollback and production

Do not assume every SQL migration is automatically reversible. DDL and data transformations can lose information or have dependencies. Where rollback is unsafe or incomplete, define a forward-fix plan and recovery steps. Test any reversal on disposable local data first.

Contributors must not apply migrations directly to production or use a production database as their test target. The repo has no checked-in production deployment workflow. Maintainers must review the migration and execute it through the owner-approved release procedure after confirming target, backup/recovery posture, application compatibility, and monitoring. Do not use `db push` as normal contributor workflow. `supabase/fix_migration.sql` is standalone, not an automatically ordered migration; do not apply it without maintainers converting/reviewing its intent.
