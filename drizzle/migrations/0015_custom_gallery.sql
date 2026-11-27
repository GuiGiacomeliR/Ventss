CREATE TABLE public.gallery_custom (
  user_id uuid PRIMARY KEY,
  status text NOT NULL DEFAULT 'pending',
  price_cents integer NOT NULL DEFAULT 8500,
  themes text[] NOT NULL DEFAULT '{}',
  paid_at timestamptz,
  payment_env text,
  checkout_session_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.gallery_custom TO authenticated;
GRANT UPDATE (themes) ON public.gallery_custom TO authenticated;
GRANT ALL ON public.gallery_custom TO service_role;
ALTER TABLE public.gallery_custom ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own gallery custom read" ON public.gallery_custom FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own gallery custom create pending" ON public.gallery_custom FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending' AND price_cents = 8500 AND paid_at IS NULL AND payment_env IS NULL AND checkout_session_id IS NULL);
CREATE POLICY "Own paid gallery themes update" ON public.gallery_custom FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'paid') WITH CHECK (auth.uid() = user_id AND status = 'paid');

CREATE TABLE public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX gallery_photos_user_idx ON public.gallery_photos(user_id);
GRANT SELECT, INSERT, DELETE ON public.gallery_photos TO authenticated;
GRANT ALL ON public.gallery_photos TO service_role;
ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own photos read" ON public.gallery_photos FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own photos delete" ON public.gallery_photos FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Paid users add photos" ON public.gallery_photos FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND path LIKE (auth.uid()::text || '/%')
    AND EXISTS (SELECT 1 FROM public.gallery_custom g WHERE g.user_id = auth.uid() AND g.status = 'paid'));