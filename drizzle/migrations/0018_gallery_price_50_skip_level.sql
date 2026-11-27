ALTER TABLE public.gallery_custom ALTER COLUMN price_cents SET DEFAULT 5000;
DROP POLICY IF EXISTS "Own gallery custom create pending" ON public.gallery_custom;
CREATE POLICY "Own gallery custom create pending" ON public.gallery_custom FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending' AND price_cents = 5000 AND paid_at IS NULL AND payment_env IS NULL AND checkout_session_id IS NULL);
-- Pending (unpaid) rows from the old price follow the new one.
UPDATE public.gallery_custom SET price_cents = 5000 WHERE status = 'pending';