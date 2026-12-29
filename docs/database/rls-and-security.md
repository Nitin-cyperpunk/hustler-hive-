# RLS and database security

Application tables and Storage policies are defined in SQL migrations. Treat policies and authorization functions as production access-control code. Preserve RLS and test behavior for anonymous users, signed-in users, and the intended active roles.

The admin app checks sessions and permissions in server code. Its service-role client bypasses RLS, so every use must remain server-only and be preceded by a correct permission check. Never trust a submitted role, permission, owner ID, status, or other authorization field. Role assignment and `admin_users`, `role_permissions`, invitation, and authentication-related changes need maintainer security review.

When changing a policy, document each operation and both `USING` and `WITH CHECK` behavior where relevant. Check that public read access exposes only intended published content, that inactive/deactivated users lose access, and that users cannot elevate their own role. Keep security-definer functions narrowly scoped and preserve safe search-path behavior.

Do not include real user data, auth tokens, or service credentials in tests or fixtures. For private vulnerability reports, contact a repository owner through a private channel; this checkout does not publish a verified security contact address. Do not open a public issue containing exploitable details.
