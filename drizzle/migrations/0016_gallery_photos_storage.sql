CREATE POLICY "Own gallery photos read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'gallery-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Paid users upload gallery photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'gallery-photos' AND (storage.foldername(name))[1] = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.gallery_custom g WHERE g.user_id = auth.uid() AND g.status = 'paid'));
CREATE POLICY "Own gallery photos delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'gallery-photos' AND (storage.foldername(name))[1] = auth.uid()::text);