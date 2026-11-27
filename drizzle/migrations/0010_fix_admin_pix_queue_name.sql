CREATE OR REPLACE FUNCTION public.admin_pix_queue()
RETURNS TABLE (id uuid, name text, kind text, pix_payer text, pix_requested_at timestamptz, customer_name text, customer_email text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'not allowed'; END IF;
  RETURN QUERY
    SELECT c.id, c.name, c.kind, c.pix_payer, c.pix_requested_at, p.display_name::text, u.email::text
      FROM public.companions c
      LEFT JOIN public.profiles p ON p.id = c.user_id
      LEFT JOIN auth.users u ON u.id = c.user_id
     WHERE c.status = 'pix_review'
     ORDER BY c.pix_requested_at;
END $$;