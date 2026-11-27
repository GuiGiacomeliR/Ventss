ALTER TABLE public.companions
  ADD COLUMN age smallint CHECK (age IS NULL OR age BETWEEN 0 AND 150),
  ADD COLUMN gender text CHECK (gender IS NULL OR gender IN ('female', 'male', 'other')),
  ADD COLUMN image_path text,
  ADD COLUMN fullness smallint NOT NULL DEFAULT 80 CHECK (fullness BETWEEN 0 AND 100),
  ADD COLUMN fun smallint NOT NULL DEFAULT 80 CHECK (fun BETWEEN 0 AND 100),
  ADD COLUMN energy smallint NOT NULL DEFAULT 80 CHECK (energy BETWEEN 0 AND 100),
  ADD COLUMN cared_at timestamptz NOT NULL DEFAULT now();

-- Owners may only change the pet's care stats and picture, never price or payment status.
GRANT UPDATE (fullness, fun, energy, cared_at, image_path) ON public.companions TO authenticated;

CREATE POLICY "Users update their own companions" ON public.companions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.companion_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  companion_id uuid NOT NULL REFERENCES public.companions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(content) <= 20000),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.companion_messages TO authenticated;
GRANT ALL ON public.companion_messages TO service_role;

ALTER TABLE public.companion_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see their companion messages" ON public.companion_messages
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users write messages to their own companions" ON public.companion_messages
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.companions c WHERE c.id = companion_id AND c.user_id = auth.uid())
  );

CREATE POLICY "Users delete their companion messages" ON public.companion_messages
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX companion_messages_companion_idx ON public.companion_messages (companion_id, created_at);

CREATE POLICY "Companion picture own read" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'companions' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Companion picture own upload" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'companions' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Companion picture own update" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'companions' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Companion picture own delete" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'companions' AND (storage.foldername(name))[1] = auth.uid()::text);