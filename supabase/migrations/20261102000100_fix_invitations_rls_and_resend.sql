-- Fix invitations RLS to allow admin+ (not just super_admin) to manage invitations,
-- and add resend tracking columns.

-- ============================================================
-- 1. FIX RLS POLICIES
-- ============================================================

-- SELECT: any admin+ can view invitations (was core_team, which no longer exists)
DROP POLICY IF EXISTS invitations_select ON public.invitations;
CREATE POLICY invitations_select ON public.invitations
  FOR SELECT
  USING (public.is_admin('admin'));

-- INSERT: admin+ with users.invite permission can create invitations
DROP POLICY IF EXISTS invitations_insert ON public.invitations;
CREATE POLICY invitations_insert ON public.invitations
  FOR INSERT
  WITH CHECK (
    public.is_admin('admin')
    OR public.has_permission('users.invite')
  );

-- UPDATE: admin+ with users.invite permission can update (revoke, resend, etc.)
DROP POLICY IF EXISTS invitations_update ON public.invitations;
CREATE POLICY invitations_update ON public.invitations
  FOR UPDATE
  USING (
    public.is_admin('admin')
    OR public.has_permission('users.invite')
  )
  WITH CHECK (
    public.is_admin('admin')
    OR public.has_permission('users.invite')
  );

-- ============================================================
-- 2. ADD RESEND TRACKING
-- ============================================================

ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS resent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS resend_count INT NOT NULL DEFAULT 0;

-- ============================================================
-- 3. ADD admin_users SELECT POLICY FOR ADMIN ROLE
-- ============================================================
-- Currently only super_admin can view admin_users via RLS.
-- But the team page queries it as admin. Fix by allowing admin+ to view.

DROP POLICY IF EXISTS admin_users_select ON public.admin_users;
CREATE POLICY admin_users_select ON public.admin_users
  FOR SELECT
  USING (
    public.is_admin('admin')
    OR user_id = auth.uid()
  );

-- Allow admin+ to update admin_users (for role changes, status changes)
DROP POLICY IF EXISTS admin_users_update ON public.admin_users;
CREATE POLICY admin_users_update ON public.admin_users
  FOR UPDATE
  USING (public.is_admin('admin'))
  WITH CHECK (public.is_admin('admin'));

-- Allow admin+ to insert admin_users (during invitation acceptance)
DROP POLICY IF EXISTS admin_users_insert ON public.admin_users;
CREATE POLICY admin_users_insert ON public.admin_users
  FOR INSERT
  WITH CHECK (
    public.is_admin('super_admin')
    OR user_id = auth.uid()
  );
