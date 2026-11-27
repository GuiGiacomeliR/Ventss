ALTER TABLE public.companions ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
GRANT UPDATE (deleted_at) ON public.companions TO authenticated;