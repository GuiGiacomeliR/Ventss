DROP FUNCTION IF EXISTS public.request_pix_review(uuid, text);
DROP FUNCTION IF EXISTS public.admin_pix_queue();
DROP FUNCTION IF EXISTS public.admin_resolve_pix(uuid, boolean);
COMMENT ON COLUMN public.companions.pix_payer IS 'DEPRECATED: manual Pix payments were removed';
COMMENT ON COLUMN public.companions.pix_requested_at IS 'DEPRECATED: manual Pix payments were removed';