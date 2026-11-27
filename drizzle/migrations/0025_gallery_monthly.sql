ALTER TABLE public.gallery_custom ADD COLUMN IF NOT EXISTS paid_until timestamptz;
CREATE OR REPLACE FUNCTION public.gallery_active(_uid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.gallery_custom WHERE user_id = _uid AND status = 'paid' AND (paid_until IS NULL OR paid_until > now()))
$$;
DROP POLICY IF EXISTS "Paid users add photos" ON public.gallery_photos;
CREATE POLICY "Paid users add photos" ON public.gallery_photos FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND path LIKE auth.uid()::text || '/%' AND public.gallery_active(auth.uid()));
DROP POLICY IF EXISTS "Paid users upload gallery photos" ON storage.objects;
CREATE POLICY "Paid users upload gallery photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'gallery-photos' AND (storage.foldername(name))[1] = auth.uid()::text AND public.gallery_active(auth.uid()));