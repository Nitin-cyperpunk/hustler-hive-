# Contributing to Hustlers Hive

Students, developers, community members, and future team members are welcome to propose focused improvements. All contributions are subject to maintainer review. Changes affecting access control, authentication, database policies, secrets, or releases need explicit maintainer review.

## Fork and branch workflow

The official remote currently recorded by this checkout is `https://github.com/Nitin-cyperpunk/hustler-hive-.git`. Confirm it is still the official repository before using it.

```bash
git clone https://github.com/<your-username>/hustler-hive-.git
cd hustler-hive-
git remote add upstream https://github.com/Nitin-cyperpunk/hustler-hive-.git
git fetch upstream
git switch -c feat/short-description
```

Work on one task per branch. Keep your branch current with `main` without rewriting shared official branches:

```bash
git fetch upstream
git switch main
git merge --ff-only upstream/main
git switch feat/short-description
git rebase main
```

After making changes, run the checks available for the affected area, inspect `git diff`, commit, then push to your fork:

```bash
git status --short
git diff --check
git diff
git add <paths>
git commit -m "docs(contributing): describe contributor workflow"
git push -u origin feat/short-description
```

Open a pull request from your fork branch to the official repository’s `main` branch. Cloning the official repository directly is not the normal external-contributor workflow unless a maintainer explicitly grants write access. Never push directly to official `main` or force-push to the official repository.

## Branch names

Use lowercase, hyphen-separated, short descriptive names, one task per branch. Avoid `changes`, `update`, and `my-branch`.

Prefixes: `feat/`, `fix/`, `docs/`, `refactor/`, `test/`, `chore/`, `perf/`, `style/`, `ci/`, `build/`, and `security/`.

Examples: `feat/event-filter`, `fix/invitation-callback`, `docs/contributor-guide`, `refactor/supabase-client`.

## Commits

Use Conventional Commit format: `<type>(<optional-scope>): <imperative short description>`. Allowed types: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `chore`, `style`, `ci`, `build`, `security`, and `revert`.

Scopes should name a real area, such as `web`, `admin`, `auth`, `supabase`, `database`, `docs`, or `github`. Examples:

```text
feat(web): add event category filter
fix(auth): validate invitation callback
docs(database): explain migration review
security(admin): validate permissions on the server
```

Keep messages concise and imperative. Do not bundle unrelated work or commit secrets/generated build outputs.

## Development and review

Follow [local setup](docs/development/local-setup.md), [coding standards](docs/development/coding-standards.md), and [testing expectations](docs/development/testing.md). Database changes must follow [migration guidelines](docs/database/migration-guidelines.md). Read [high-risk files and protected areas](docs/contribution/high-risk-files.md) before changing those paths.

Each PR must target official `main`, describe the problem and implementation, list affected apps/packages, state checks actually run and their results, and identify security, production, environment, database, and breaking-change impact. UI changes need screenshots. Use the [PR template](.github/PULL_REQUEST_TEMPLATE.md).

Maintainers review scope, behavior, security boundaries, migrations, and evidence; request changes or approve. Authors should respond to each review thread and push follow-up commits to their fork branch. Update the PR by fetching/rebasing against `upstream/main` when needed. Only an authorized maintainer should merge, and only after required checks and reviews have passed. Repository settings for required approvals/checks are not verifiable from this checkout; see [production release](docs/deployment/production-release.md).

## Common commands

```bash
git status --short
git diff --check
git fetch upstream
git switch -c docs/topic
git push -u origin docs/topic
```

Please keep PRs focused, reviewable, tested where a check exists, free of unrelated formatting, and free of secrets or unnecessary dependencies.
