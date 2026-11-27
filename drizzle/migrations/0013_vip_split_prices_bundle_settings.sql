ALTER TABLE public.companions ADD COLUMN bundle_id uuid;
CREATE INDEX companions_bundle_idx ON public.companions (bundle_id) WHERE bundle_id IS NOT NULL;

DROP POLICY "Users create their own pending companions" ON public.companions;
CREATE POLICY "Users create their own pending companions" ON public.companions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id AND status = 'pending' AND currency = 'BRL'
    AND paid_at IS NULL AND payment_env IS NULL AND checkout_session_id IS NULL
    AND (
      (bundle_id IS NULL AND kind = 'animal' AND price_cents = 1000)
      OR (bundle_id IS NULL AND kind = 'friend' AND price_cents = 1500)
      OR (bundle_id IS NOT NULL AND price_cents = 1000)
    )
  );

-- Owners can fix what they created (looks, personality, etc.), never price or payment fields.
GRANT UPDATE (name, species, age, gender, appearance, personality, interests) ON public.companions TO authenticated;