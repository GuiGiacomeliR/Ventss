ALTER TABLE public.companions DROP CONSTRAINT companions_payment_env_check;
ALTER TABLE public.companions ADD CONSTRAINT companions_payment_env_check CHECK (payment_env IS NULL OR payment_env = ANY (ARRAY['sandbox','live','mercadopago']));
ALTER TABLE public.companions DROP CONSTRAINT companions_payment_method_check;
ALTER TABLE public.companions ADD CONSTRAINT companions_payment_method_check CHECK (payment_method IS NULL OR payment_method = ANY (ARRAY['card','pix','mercadopago']));
UPDATE public.companions c SET status='paid', paid_at=o.paid_at, payment_env='mercadopago', payment_method='mercadopago', checkout_session_id=o.mp_payment_id
FROM public.mp_orders o WHERE o.purchase='companion' AND o.status='paid' AND o.companion_id=c.id AND c.status IN ('pending','pix_review');