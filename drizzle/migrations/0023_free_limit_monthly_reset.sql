CREATE OR REPLACE FUNCTION public.enforce_free_conversation_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_unlimited(NEW.user_id)
     AND (SELECT count(*) FROM public.conversations
          WHERE user_id = NEW.user_id AND created_at >= date_trunc('month', now())) >= 5 THEN
    RAISE EXCEPTION 'free_conversation_limit' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;