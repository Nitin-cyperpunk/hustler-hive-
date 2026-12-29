ALTER TABLE public.invitations
  ADD COLUMN IF NOT EXISTS activation_started_at TIMESTAMPTZ;

COMMENT ON COLUMN public.invitations.activation_started_at IS
  'Set after Supabase verifies an invitation link; cleared when the invite is resent or revoked.';
