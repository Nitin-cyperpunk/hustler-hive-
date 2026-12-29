-- Keep historical application records while allowing an Auth account to be
-- removed. Membership and profile rows retain their existing CASCADE rules.
DO $$
DECLARE
  fk RECORD;
  column_name TEXT;
BEGIN
  FOR fk IN
    SELECT c.conrelid::regclass AS table_name, c.conname, c.conkey,
           array_agg(a.attname ORDER BY k.ord) AS columns
      FROM pg_constraint c
      JOIN pg_class r ON r.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = r.relnamespace
      JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS k(attnum, ord) ON TRUE
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
     WHERE c.contype = 'f'
       AND c.confrelid = 'auth.users'::regclass
       AND n.nspname = 'public'
       AND r.relname NOT IN ('admin_users', 'profiles')
     GROUP BY c.conrelid, c.conname, c.conkey
  LOOP
    IF cardinality(fk.columns) = 1 THEN
      column_name := fk.columns[1];
      EXECUTE format('ALTER TABLE %s ALTER COLUMN %I DROP NOT NULL', fk.table_name, column_name);
      EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', fk.table_name, fk.conname);
      EXECUTE format('ALTER TABLE %s ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES auth.users(id) ON DELETE SET NULL', fk.table_name, fk.conname, column_name);
    END IF;
  END LOOP;
END $$;

COMMENT ON COLUMN public.audit_logs.actor_id IS
  'Null after the actor is deleted; the audit event and metadata are retained.';
