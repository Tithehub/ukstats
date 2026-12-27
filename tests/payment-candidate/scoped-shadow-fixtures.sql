-- Additional synthetic cases after Phase 40's original schema regression.
INSERT INTO public.rent_channels (user_id, slug, display_name) VALUES
  ('00000000-0000-4000-8000-000000000106', 'manual-residual', 'Manual residual'),
  ('00000000-0000-4000-8000-000000000107', 'manual-paused', 'Manual paused');
INSERT INTO public.rent_entitlements
  (user_id, source, environment, active, max_countries, ai_presenter,
   stripe_subscription_id, stripe_customer_id, sub_status, cancel_at_period_end)
VALUES
  ('00000000-0000-4000-8000-000000000106', 'manual', 'live', true, 9, true,
   'sub_residual', 'cus_residual', 'active', true),
  ('00000000-0000-4000-8000-000000000107', 'manual', 'live', false, 3, false,
   'sub_paused', 'cus_paused', 'active', false);
