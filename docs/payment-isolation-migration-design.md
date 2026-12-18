# Payment isolation and replay safety — migration design

Status: Phase 32 proposal only. Not an executable migration. Do not apply to the shared backend until the isolated PostgreSQL/Supabase acceptance suite and rollout plan are approved.

## Current evidence

- Migration 0015 defines rent_entitlements.user_id as its primary key. Migration 0017 adds nullable environment without changing that key.
- The webhook syncRent upserts by the existing user-only key and updates the single rent_channels status by user_id. Manual rows are protected by a preceding read, not an atomic write condition.
- get_public_rent_channel in migration 0044 joins on user_id and checks active/expiry, but does not filter environment. A sandbox grant can therefore qualify for the public lookup.
- rent-channel.functions.ts contains owner, preview, admin, checkout and portal paths assuming at most one entitlement row per user. commercial.functions.ts counts active live rows. All callers must be reviewed before changing the key.
- Existing report and sponsor Stripe identifiers are unique in the checked migrations. This is not a complete replay or ordering guarantee.

## Proposed target

1. Introduce an explicit non-null entitlement scope (live, sandbox, manual) and a unique (user_id, scope) identity. Preserve existing feature, expiry and Stripe references. A separate manual scope preserves intentional administrative grants without treating null environment as live.
2. Inventory existing rows, constraints, policies, functions and grants. Backfill only unambiguous Stripe rows whose environment is verified; classify genuine manual grants separately. Quarantine ambiguous legacy rows for reconciliation, never silently promote sandbox data to live. Preserve a rollback snapshot.
3. Change public entitlement resolution to use only eligible live/manual records with a documented precedence rule. Keep one deterministic result per channel. Do not expose sandbox rights or private Stripe identifiers in public RPC results. Decide manual precedence explicitly with the product owner before implementation.
4. Make owner/admin reads and billing actions explicitly scoped; sandbox preview must require owner/admin access. Keep production channel status derived only from approved live/manual eligibility. Use transactional RPCs with fixed search paths, explicit grants and verified role checks; preserve owner read and admin-only writes.
5. Add a durable webhook inbox keyed by (environment, event_id) with unique claims, retryable failure state and transactionally committed processing markers. Handle duplicate business objects independently of event IDs. Reconcile subscription state from authoritative provider data; created timestamps alone cannot order same-second events. Do not acknowledge unpersisted events.
6. Use a durable checkout intent keyed by user, environment, product and logical purchase attempt; enforce uniqueness for concurrent attempts and reserve capacity atomically where required. Pass a stable Stripe idempotency key for the same request parameters. Expire or reconcile abandoned attempts; do not reuse a key for a different plan or a deliberately new purchase. Never assume local memory locks protect multiple server instances.

## Validation and rollout gates

- Restore a synthetic or sanitized database into an isolated PostgreSQL/Supabase environment. No production credentials or writes.
- Validate same-user live/sandbox/manual coexistence, concurrent upserts, manual grants, canceled and expired subscriptions, and legacy row classification.
- Prove sandbox events cannot activate/deactivate public channels or alter live records; test owner/admin/anonymous RPC and RLS access for every scope.
- Replay identical and concurrent events, distinct IDs for the same business object, out-of-order and same-second events, partial database failure and retry. Confirm no duplicate records and no stale reactivation.
- Exercise simultaneous checkout attempts, repeat requests across instances, capacity limits, changed plans and recovery after a lost Stripe response using mocks or explicitly isolated sandbox credentials.
- Validate compatibility of every reader and writer, migration/backfill integrity, rollback before cutover, generated types and strict CI. No production migration until separate approval.

## Phase 32 validation evidence

An isolated in-memory SQLite key model reproduced the existing user-only overwrite and validated the proposed composite-scope uniqueness, coexistence and cancellation isolation. This is a model of the key invariant, not a PostgreSQL migration or RLS test. No SQL migration has been added to the automatic migration directory and no shared database has been modified.

References: Stripe Event object (https://docs.stripe.com/api/events/object) and webhook event delivery behavior (https://docs.stripe.com/webhooks#event-delivery-behaviors).

## Phase 36 transactional interface candidate

The isolated PostgreSQL suite now includes begin_observation, apply_observation and reserve_checkout RPC candidates. None is installed in the application database or invoked by existing payment handlers.

The intended server flow is: verify signature and mode, reserve an observation generation for the provider subscription ID, fetch current subscription state from the matching Stripe environment, validate identity and derive the existing access policy, then apply the observation and webhook receipt in one database transaction. A stale generation returns a retryable failure; do not acknowledge it. A duplicate committed event may be acknowledged without repeating business writes. A failed provider read must not apply state or record a receipt. Event timestamps are not used as provider versions.

The generation fences concurrent observations, but does not establish provider consistency. Test authoritative reads, provider outages, missing/deleted subscriptions, same-second events and concurrent updates against a synthetic provider before integration. Production projection must retain expiry, feature limits, subscription identity, ownership, sponsor/report behavior and explicit manual grant policy; the candidate public_access view is only a boolean-access model.

reserve_checkout returns the existing open reservation UUID for the same user, environment, product and logical purchase scope. The server must define scope, persist immutable request parameters and reconcile the provider session before releasing an abandoned reservation. No automatic expiry or new Stripe requests are enabled by this candidate.

All SQL remains under tests/payment-candidate. No production migration, generated type changes or Supabase grants have been applied. A rollback of the development candidate requires only reverting the candidate files; actual deployment rollback/backfill is still a separate release gate.
