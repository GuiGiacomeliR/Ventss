-- Roles (admin = the app owner who confirms Pix payments)
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- Companions: manual Pix flow
ALTER TABLE public.companions DROP CONSTRAINT companions_status_check;
ALTER TABLE public.companions ADD CONSTRAINT companions_status_check
  CHECK (status IN ('prototype', 'pending', 'pix_review', 'paid'));
ALTER TABLE public.companions
  ADD COLUMN payment_method text CHECK (payment_method IS NULL OR payment_method IN ('card', 'pix')),
  ADD COLUMN pix_payer text CHECK (pix_payer IS NULL OR char_length(pix_payer) <= 120),
  ADD COLUMN pix_requested_at timestamptz;

-- Customer: "I sent the Pix" (pending -> pix_review). Only for their own companion.
CREATE OR REPLACE FUNCTION public.request_pix_review(_companion_id uuid, _payer text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.companions
     SET status = 'pix_review', pix_payer = left(trim(coalesce(_payer, '')), 120), pix_requested_at = now()
   WHERE id = _companion_id AND user_id = auth.uid() AND status IN ('pending', 'pix_review');
  IF NOT FOUND THEN RAISE EXCEPTION 'companion not found or already paid'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.request_pix_review(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_pix_review(uuid, text) TO authenticated;

-- Owner: list Pix payments waiting for confirmation.
CREATE OR REPLACE FUNCTION public.admin_pix_queue()
RETURNS TABLE (id uuid, name text, kind text, pix_payer text, pix_requested_at timestamptz, customer_name text, customer_email text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY
    SELECT c.id, c.name, c.kind, c.pix_payer, c.pix_requested_at, p.name::text, u.email::text
      FROM public.companions c
      LEFT JOIN public.profiles p ON p.id = c.user_id
      LEFT JOIN auth.users u ON u.id = c.user_id
     WHERE c.status = 'pix_review'
     ORDER BY c.pix_requested_at;
END $$;
REVOKE ALL ON FUNCTION public.admin_pix_queue() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_pix_queue() TO authenticated;

-- Owner: confirm (money arrived) or send back (not received).
CREATE OR REPLACE FUNCTION public.admin_resolve_pix(_companion_id uuid, _received boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  IF _received THEN
    UPDATE public.companions SET status = 'paid', paid_at = now(), payment_method = 'pix'
     WHERE id = _companion_id AND status = 'pix_review';
  ELSE
    UPDATE public.companions SET status = 'pending', pix_requested_at = NULL
     WHERE id = _companion_id AND status = 'pix_review';
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'nothing to resolve'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_resolve_pix(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_resolve_pix(uuid, boolean) TO authenticated;