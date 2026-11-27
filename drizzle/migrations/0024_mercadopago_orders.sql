CREATE TABLE public.mp_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  purchase text NOT NULL CHECK (purchase IN ('companion','gallery','skip','unlimited')),
  companion_id uuid,
  amount numeric(10,2) NOT NULL,
  currency text NOT NULL DEFAULT 'BRL',
  status text NOT NULL DEFAULT 'pending',
  mp_payment_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
GRANT SELECT ON public.mp_orders TO authenticated;
GRANT ALL ON public.mp_orders TO service_role;
ALTER TABLE public.mp_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own orders" ON public.mp_orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE INDEX mp_orders_user_idx ON public.mp_orders(user_id);