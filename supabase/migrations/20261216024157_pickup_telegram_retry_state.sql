CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
REVOKE USAGE ON SCHEMA net FROM PUBLIC, anon, authenticated;

ALTER TABLE public.pickup_orders
  ADD COLUMN telegram_attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN telegram_retry_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN telegram_lease_until timestamptz;

CREATE INDEX pickup_orders_telegram_due ON public.pickup_orders (telegram_retry_at, id)
  WHERE status = 'pending' AND telegram_sent = false;

CREATE FUNCTION public.claim_pickup_telegram(p_id uuid, p_manual boolean DEFAULT false)
RETURNS integer
LANGUAGE sql
SET search_path = ''
AS $$
  UPDATE public.pickup_orders
  SET telegram_attempts = telegram_attempts + 1,
      telegram_lease_until = now() + interval '1 minute',
      telegram_retry_at = now() + interval '1 minute' * least(30, 1 << least(telegram_attempts, 5))
  WHERE id = p_id AND status = 'pending' AND telegram_sent = false
    AND (telegram_lease_until IS NULL OR telegram_lease_until <= now())
    AND (p_manual OR telegram_retry_at <= now())
  RETURNING telegram_attempts
$$;
REVOKE ALL ON FUNCTION public.claim_pickup_telegram(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_pickup_telegram(uuid, boolean) TO service_role;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM vault.secrets WHERE name = 'pickup_retry_worker') THEN
    PERFORM vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'pickup_retry_worker', 'Bottle World pickup notification scheduler');
  END IF;
END $$;