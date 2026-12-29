# Hustlers Hive Admin: Roles and Access

This guide summarizes the default role permissions defined by the Supabase migrations and used by the admin panel. Access requires both a signed-in Supabase user and an **active** `admin_users` membership. Invited and deactivated memberships cannot enter protected dashboard pages.

## Role hierarchy

The hierarchy is used when assigning roles and for some database policies:

`Member < Volunteer < Logistics / Creative / Social Media < Operations < Admin < Super Admin`

Roles at the same level are peers. A user cannot assign a role equal to or above their own. Permission lists are explicit: a higher role does not automatically inherit every permission from lower roles unless that permission is also granted to it.

## Default access by role

| Role | Main access |
|---|---|
| **Super Admin** | Full team management (view, invite, change roles, deactivate); broad event, project, gallery, task, finance, social, creative, certificate, settings, and audit access. Can manage permissions and sensitive certificate actions. |
| **Admin** | View and invite team members; create, edit, and publish events/projects; submit and publish gallery items; create/assign tasks; manage social and creative work; view/issue certificates; create budgets, review expenses, send team email, manage settings, and view audit logs. Does not have default role-change/deactivation or content-delete permissions. |
| **Operations** | Events; task creation and assigned-task updates; gallery submission; certificate viewing/issuing; budget and expense access (including expense submission); project viewing. |
| **Social Media** | Social post work; event and project viewing; gallery submission; creative-asset viewing; assigned-task updates; certificate viewing. |
| **Creative** | Creative asset viewing/upload; gallery submission; event/project viewing; assigned-task updates. |
| **Logistics** | Expense viewing/submission; budget viewing/creation; event/project viewing; assigned-task updates. |
| **Volunteer** | Assigned-task access and the default volunteer read/submit capabilities for social/creative/gallery, budgets, and expenses. Availability depends on the feature’s own action guard. |
| **Member** | Lowest level. Default seeded permissions include event and project viewing; dashboard navigation is limited by individual feature guards. |

## Feature permission key

| Permission | Allows |
|---|---|
| `users.view` | View team and invitation records |
| `users.invite` | Invite, resend/reset, or revoke pending team invitations |
| `users.update_role` | Change an eligible team member’s role |
| `users.deactivate` | Deactivate or reactivate a team member |
| `events.view/create/update/publish/delete` | Read and manage event content at the named stage |
| `projects.view/create/update/publish/delete` | Read and manage project content at the named stage |
| `gallery.view/submit/publish/delete` | View, upload, publish, or remove gallery items |
| `tasks.view_assigned/update_assigned/create/assign/delete` | View assigned work, update it, create or assign tasks, or delete tasks |
| `social.view/create/publish` | View, draft, review, and publish social posts |
| `creative.view/upload/approve` | View, upload, and review creative assets |
| `budgets.view/create/approve` | View, create, and approve budgets |
| `expenses.view/submit/approve` | View, submit, and review expenses |
| `certificates.view/issue/revoke/manage` | View, issue, revoke, and manage certificates |
| `settings.manage` | Edit public site settings |
| `audit_logs.view` | View administrative audit history |

## Important access rules

- Membership status must be `active` for normal dashboard access. `invited` members finish activation before they gain dashboard access; `deactivated` members are blocked.
- Role and department are stored in trusted database records. User metadata from invitation links is not an authorization source.
- The login form is for activated accounts. New invitees should use the email link, set a password during onboarding, and then sign in normally on later visits.
- Server actions and database Row Level Security enforce access. Hiding a menu item is only a user-interface convenience, not the security boundary.
- Permissions shown here describe migration defaults. A Super Admin can change stored role permissions, so a live project may differ from this default guide.

## Where the defaults come from

Role levels are defined in `apps/admin/src/lib/auth.ts`. Default role permissions are seeded in `supabase/migrations/20261024000200_expand_roles_and_permissions.sql`, `supabase/migrations/20261025000100_create_certificate_tables.sql`, and `supabase/migrations/20261026000100_expand_team_operations.sql`. Dashboard navigation applies permission and minimum-role checks in `apps/admin/src/components/admin-shell.tsx`.
