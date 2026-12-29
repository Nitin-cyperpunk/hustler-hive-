# Production safety and release

## Verified state

This checkout is on local branch `main` and has an `origin` remote pointing to `https://github.com/Nitin-cyperpunk/hustler-hive-.git`. Repository files do not establish that this is the current official URL, which branch deploys production, whether pull requests create previews, whether production deploys automatically, or whether branch protections/checks are enabled. No GitHub Actions workflow, Vercel config, or CODEOWNERS file was found. These are unverified settings, not safeguards contributors may assume exist.

## Contributor rules

- Never push directly to production `main` or force-push to the official repository.
- Never alter production environment variables or deployment settings without owner authorization.
- Never apply an unreviewed migration to production or delete production data.
- Never disable RLS, bypass server-side authorization, or expose service-role credentials.
- Never change production authentication behavior without security/maintainer review.
- Never merge a PR that fails required checks; report honestly when no automated checks are configured.
- Never introduce breaking changes without a documented compatibility and migration plan.
- Never claim a check or feature was tested when it was not.

## Owner configuration required

Repository owners should verify official repository and production branch, then configure `main` rules in GitHub Settings → Rules → Rulesets (or Branches → branch protection rules): require pull requests before merge; require at least one approval; dismiss stale approvals after new commits if appropriate; require conversation resolution; require status checks once CI exists; block force pushes and deletion; and restrict direct pushes to authorized maintainers/bots. Configure Vercel production branch and preview behavior in the project’s Git settings, and scope development/preview/production secrets separately. Require a protected-environment approval for sensitive production operations where available.

These settings are owner actions; this repository cannot enforce them by itself, and no required check names can be named until CI is added. A separate task should establish CI and then make its successful checks mandatory.

## Release, incident, and recovery expectations

Only authorized maintainers merge approved PRs and perform production releases through the owner-verified deployment process. Review migrations, secrets, compatibility, and monitoring before release. Keep database changes backward compatible where possible. If a release causes an issue, alert maintainers promptly, pause further rollout, and use the owner-approved recovery process. Roll back application code when safe; for irreversible schema/data changes, use a reviewed forward-fix or restore plan. Do not improvise destructive production SQL. Record impact, actions, and follow-up privately where sensitive.
