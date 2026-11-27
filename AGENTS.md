<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules
- Every purchase uses MpPayButton for provider-issued in-site Pix and hosted card checkout; Pix is server-priced, owner-scoped, idempotent per order and confirmed through the same payment grant as webhooks.
- Onboarding offers the optional unlimited upgrade after the profile saves, reusing PlanDialog and its existing checkout so sign-up never grants paid access.
- Route-download recovery lives in `src/lib/chunk-recovery.ts` and never cancels Vite preload errors; cancellation resolves imports as undefined and breaks lazy route rendering.
- Pet decoration reactions are transient client-only animations mapped in `src/lib/pet-decor.ts`; they never write care stats, XP or payment state, so visual play cannot alter access rules.
- Companion level access and shortcut targets share browser-safe `src/lib/companion-levels.ts` across UI, asset authorization and webhook; the database extras trigger mirrors its per-kind thresholds so free customization cannot be blocked by legacy payment fields.
- Main chat replies stream from `src/routes/api/chat.ts` → `src/lib/chat.server.ts` via Groq Chat Completions (server-only `GROQ_API_KEY`; free GPT-OSS 20B / unlimited GPT-OSS 120B models in `src/lib/plan.ts`), keeping SSE `delta`/`error`/`done` so saved conversations stay compatible; companion AI keeps its existing provider and the saved OpenAI key remains unused.
- The assistant's personality/rules live only in `src/lib/assistant-prompt.server.ts`, so the "orchestration" can be edited in one place.
- Accounts use Lovable Cloud auth; app pages live under `src/routes/_authenticated/` (client-only gate). `/api/chat` verifies the bearer token itself and loads the caller's profile to tell the model their language/country — route guards don't protect server routes.
- Conversations/messages are stored per user in Cloud tables (RLS by `user_id`); the browser writes them and the React Query message cache (staleTime Infinity) holds in-flight streamed replies. Tabs are `/chat?view=hide|imgs`. "Hide" lists archived (`archived_at`) above deleted (`deleted_at`, soft delete); permanent delete removes the row. The Imgs gallery pool, theme mix and row layout live in `src/lib/gallery.ts` (covered by `src/test/gallery.test.ts`).
- UI strings live in `src/lib/i18n.tsx` (a few full translations, English fallback); profile languages can be any code in `src/lib/locales.ts`, and the assistant answers in that language.
- The assistant emits the `[[SIMBOLO_PSI]]` marker for the psychology symbol; `MessageView` swaps it for the CDN image.
- Profile photos live in a private `avatars` bucket (`<userId>/...`) and are shown via signed URLs.
- App looks = color theme × light/dark mode: `[data-theme="<id>"]` blocks plus `[data-mode="light"]` overrides in `src/styles.css` (light blocks generated from each dark theme's hues), applied on `<html>` via `src/lib/theme.ts`; both are saved on the profile and cached in localStorage so the sign-up screen choice carries into the profile step.
- The logo is the `Logo` SVG component (colors from `--logo-bg`/`--logo-fg`, default = theme primary), not a PNG, so it follows every app color; "custom" theme colors are inline `--c-*` vars on `<html>` set by `applyCustomColors` and saved in `profiles.custom_colors`.
- Gallery gender filtering is per-image `hideFor` in `src/lib/gallery.ts` (keys in `PINK` / `HOWLING_WOLF`); new gallery images are picked up by `import.meta.glob` and get captions from `EXTRA_INFO`.
- VIP companions (`/chat?view=vip`, `src/components/vip/`, price/rules in `src/lib/vip.ts`, tested in `src/test/vip.test.ts`) are rows in `companions`; RLS only lets users insert `status='pending'` at the fixed per-kind price (a bundle shares `bundle_id` and is unlocked together via `metadata.bundleId`; owners can later edit only descriptive columns), and only payment confirmation (service role) marks one `paid`. Pending companions can't chat or get pictures (server returns 402).
- Reading/visual preferences (text size, font, reduce motion, Enter-to-send) live in `src/lib/settings.ts`, are saved in `profiles.settings` (jsonb) plus localStorage, and are applied on `<html>` (root font-size %, `data-font`, `data-motion`); the `/settings` page also owns app colors, so the profile page hides the color picker (onboarding still shows it). Covered by `src/test/settings.test.ts`.
- Custom Imgs (R$ 50, `vip_gallery_brl`): one `gallery_custom` row per user (only the webhook, via `metadata.purchase="gallery"`, sets `paid`; users may update only `themes`), own photos in `gallery_photos` + private `gallery-photos` bucket (insert only when paid). UI in `src/components/gallery/GalleryCustomize.tsx`.
- Companion/Pega-pega images come from Cloudflare Workers AI FLUX via `src/lib/image-gateway.server.ts` (server-only `CLOUDFLARE_API_TOKEN`), wrapped in an OpenAI-images-shaped response so the client stream parser stays unchanged.
- Payments use Mercado Pago Checkout Pro through the connector gateway (`src/lib/mercadopago.server.ts`, `src/utils/payments.functions.ts`): server-priced rows in `mp_orders` (external_reference), confirmed by both `/api/public/mercadopago-webhook` and the `mp_order` return check via one guarded `confirmPayment`; Ilimitado and Personalizar Imgs buy 30 stacked days (subscriptions.current_period_end / gallery_custom.paid_until), others are one-time.
