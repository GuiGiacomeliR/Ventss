ALTER TABLE public.companions
  ADD COLUMN paid_at timestamptz,
  ADD COLUMN payment_env text CHECK (payment_env IS NULL OR payment_env IN ('sandbox', 'live')),
  ADD COLUMN checkout_session_id text;

-- New companions start as 'pending' and only the payment webhook (service role) can mark them 'paid'.
DROP POLICY "Users create their own prototype companions" ON public.companions;
CREATE POLICY "Users create their own pending companions" ON public.companions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending' AND price_cents = 2000 AND currency = 'BRL' AND paid_at IS NULL AND payment_env IS NULL AND checkout_session_id IS NULL);