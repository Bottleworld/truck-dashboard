SELECT cron.schedule('bottleworld-pickup-telegram-retry', '* * * * *', $job$
  SELECT net.http_post(
    url := 'https://www.bottleworld.lol/api/jobs/pickup-telegram',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || secret.decrypted_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  )
  FROM vault.decrypted_secrets AS secret
  WHERE secret.name = 'pickup_retry_worker'
    AND EXISTS (
      SELECT 1 FROM public.pickup_orders
      WHERE status = 'pending' AND telegram_sent = false AND telegram_retry_at <= now()
        AND (telegram_lease_until IS NULL OR telegram_lease_until <= now())
    );
$job$);