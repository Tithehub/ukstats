ALTER TABLE public.sponsors ADD COLUMN kind text NOT NULL DEFAULT 'paying';
UPDATE public.sponsors SET kind = 'listed' WHERE stripe_subscription_id IS NULL;
ALTER TABLE public.sponsors ADD CONSTRAINT sponsors_kind_check CHECK (kind IN ('paying','listed','connected','internal','expired'));