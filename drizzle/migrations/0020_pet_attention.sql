ALTER TABLE public.companions ADD COLUMN IF NOT EXISTS attention smallint NOT NULL DEFAULT 80;
GRANT UPDATE (attention) ON public.companions TO authenticated;