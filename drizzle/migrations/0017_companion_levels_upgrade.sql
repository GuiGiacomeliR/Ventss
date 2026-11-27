ALTER TABLE public.companions
  ADD COLUMN IF NOT EXISTS xp integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS extras jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS extras_paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS extras_session_id text;

-- Users may only change descriptive/care/game columns; payment state is webhook-only.
REVOKE UPDATE ON public.companions FROM authenticated;
GRANT UPDATE (name, species, age, gender, appearance, personality, interests, image_path, fullness, fun, energy, cared_at, xp, extras) ON public.companions TO authenticated;

CREATE OR REPLACE FUNCTION public.companion_guard_extras()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.extras IS DISTINCT FROM OLD.extras AND OLD.extras_paid_at IS NULL
     AND current_user NOT IN ('service_role','postgres','supabase_admin') THEN
    RAISE EXCEPTION 'Level 10 extras are locked';
  END IF;
  IF NEW.xp < OLD.xp - 0 AND current_user NOT IN ('service_role','postgres','supabase_admin') THEN
    NEW.xp := OLD.xp;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS companion_guard_extras ON public.companions;
CREATE TRIGGER companion_guard_extras BEFORE UPDATE ON public.companions
  FOR EACH ROW EXECUTE FUNCTION public.companion_guard_extras();