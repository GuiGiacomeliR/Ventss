CREATE TABLE public.companions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL CHECK (kind IN ('animal', 'friend')),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  species text CHECK (species IS NULL OR char_length(species) <= 80),
  appearance text NOT NULL DEFAULT '' CHECK (char_length(appearance) <= 600),
  personality text NOT NULL DEFAULT '' CHECK (char_length(personality) <= 600),
  interests text NOT NULL DEFAULT '' CHECK (char_length(interests) <= 600),
  price_cents integer NOT NULL DEFAULT 2000,
  currency text NOT NULL DEFAULT 'BRL',
  status text NOT NULL DEFAULT 'prototype' CHECK (status IN ('prototype', 'pending', 'paid')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.companions TO authenticated;
GRANT ALL ON public.companions TO service_role;

ALTER TABLE public.companions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see their own companions" ON public.companions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users create their own prototype companions" ON public.companions
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'prototype' AND price_cents = 2000 AND currency = 'BRL');

CREATE POLICY "Users delete their own companions" ON public.companions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX companions_user_id_idx ON public.companions (user_id, created_at DESC);