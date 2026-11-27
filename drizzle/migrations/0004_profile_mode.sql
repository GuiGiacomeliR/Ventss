ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'dark';
ALTER TABLE public.profiles ADD CONSTRAINT profiles_mode_check CHECK (mode IN ('dark', 'light'));