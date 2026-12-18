# UKStats release-blocker register — Phase 40

Decision: HOLD production release of transactional payment candidates. Development preview is not a production acceptance environment. Evidence is scoped to tested commits and synthetic data; no production schema or payment provider was accessed.

| Priority | Blocker | Evidence and exit criterion |
| --- | --- | --- |
| P0 | Rented-stream environment isolation | Original repository RPC joins entitlements by user alone; existing webhook also writes one user-level row. Verify scoped backfill, trusted provider reconciliation of ambiguous rows, explicit live/manual precedence and every reader/writer before cutover. |
| P0 | Transactional webhook integration | Isolated PostgreSQL/application candidates pass through Phase 39. Integrate actual server-side RPCs, atomic receipt and business writes, provider error handling, safe retries and cross-product identity binding. Include one-off reports and sponsorship moderation fields. |
| P0 | Durable checkout integration | Concurrent reservation ID reuse passes in isolated CI. Persist immutable provider parameters, reconcile lost responses and expired sessions, enforce capacity and prove concurrent purchases do not create duplicate payable sessions. |
| P0 | Authoritative provider adapter and legacy identity | Synthetic Stripe-shaped responses pass. Validate actual API version and shapes, price mappings, customer ownership, missing metadata, deleted subscriptions and failures with isolated sandbox credentials. No real transactions. |
| P0 | Migration and permission compatibility | Phase 40 tests selected original migrations 0015, 0017 and 0044 with synthetic prerequisites and a transactional shadow backfill. Full migration history, actual Supabase auth/RLS, generated types, production row inventory, backup/restore and cutover/rollback rehearsal remain required. No automatic migration. |
| P0 | Sandbox end-to-end payment acceptance | Exercise all commercial flows with verified isolated test credentials, including refund/cancellation, replay, expiry, manual grants and environment isolation. Confirm production is inaccessible to the harness. |
| P1 | Browser and broadcast reliability | Verify development preview commit, mobile/desktop functionality, WebGL recovery and GPU memory, playback/cache behavior, network failures and extended broadcast endurance. |
| P1 | Performance and operational acceptance | Compare identical production bundle and initial route metrics; profile real browser latency/memory, observability, recovery and operational readiness. |
| P1 | Final release review | Require exact-source CI, audits, migration gates, sandbox results, signed-off business rules and explicit release approval. No merge or publish in this phase. |

## Phase 40 evidence baseline

Phase 39: all 874 application tests, 151 test files, zero TypeScript errors, zero exact-source lint findings, zero known dependency vulnerabilities and nine PostgreSQL regression groups passed. The new shadow migration test is a candidate, not a production migration. It deliberately leaves ambiguous rows in quarantine and does not choose a manual/live precedence rule. Structural classification is not verification of provider ownership or payment state. No actual production database inventory is available.

Phase 40 SQL test validates a selection of checked-in migrations, not a complete production-equivalent database. Synthetic prerequisites are not a substitute for Supabase authentication. The shadow candidate does not replace the existing public RPC or active payment handlers.

## Phase 41 implementation checkpoint

Phase 40 exact-source CI is green: 874 application tests, 151 test files, zero TypeScript/strict lint findings, zero known dependency vulnerabilities and 12 PostgreSQL PASS groups.

- Environment isolation / migration: added a standalone shadow migration and service-only resolver against the selected original migrations. An explicit manual source can retain stale Stripe fields because the old admin upsert does not clear them. The candidate preserves manual features, archives all original records, removes residual billing references from the manual projection and places the originals in a restricted review queue. Manual records take precedence even if inactive or expired, reflecting the existing unconditional manual-source webhook guard. This proposed precedence must be approved before cutover. Provider rows with structural identity ambiguity remain unprojected; valid-looking rows still require authoritative verification.
- Durable checkout: added isolated RPC candidates that bind immutable request parameters to a reservation and reject a different provider session or environment on retry. They are not called by active checkout handlers. Provider response recovery, capacity reservations, session expiration/reconciliation and actual Stripe testing remain open.
- Transactional webhook integration: no changes to active handlers in this phase. Existing isolated candidate evidence remains valid.
- Full Supabase migration history, generated types, actual provider/customer reconciliation, verified isolated Stripe access and browser acceptance remain open. The shadow resolver is not the deployed RPC; the shadow schema is not in the migration journal.

Release decision remains HOLD: **0 of 6 P0 blockers fully closed; 6 remain open**. Two blockers have new implementation candidates and the related migration compatibility gate has additional regression coverage. New Phase 41 results must be checked against exact commit CI before updating any gate. No production database access or changes authorized.

## Phase 42 implementation checkpoint

Phase 41 exact-source CI: 874 application tests, zero TypeScript and strict lint findings, zero known dependency vulnerabilities and 16 PostgreSQL PASS groups. The release decision remains HOLD.

- Durable checkout: isolated application service now reserves the logical purchase in PostgreSQL, derives a stable provider key from the durable reservation, retrieves bound sessions and validates returned reservation identity and environment. Confirmed expired sessions can be released; completed sessions remain reserved pending fulfillment. Old unbound attempts fail closed after a conservative one-hour candidate retry window and require reconciliation. This is a candidate policy, not a verified provider retention guarantee.
- New tests exercise independent checkout callers, a lost creation response, parameter conflicts, session identity conflicts, expiration and recovery against synthetic provider responses and isolated PostgreSQL. Five unit regressions also cover key derivation, bound retrieval, retry limits, environment validation and expiry. Final CI results must be checked before declaring them passed.
- The provider is a synthetic test double, not Stripe. Server-side parameter authorization, actual provider idempotency semantics, ambiguous-result reconciliation, capacity rules, completed-session fulfillment and production integration remain open. No changes to active webhook handlers or deployed entitlement functions.
- P0 status: **0/6 fully closed**; durable checkout advanced, other five gates retain their prior status. No release, real payments or production migration authorized.

## Phase 43 implementation checkpoint

Phase 42 exact-source CI passed: 879 application tests, 152 test files, zero TypeScript errors, zero strict lint findings, zero known dependency vulnerabilities and 17 PostgreSQL PASS groups.

- Added an isolated Stripe SDK-compatible checkout adapter with injected environment-specific session clients, stable request keys and reservation metadata checks. Only synthetic responses are used. Actual SDK transport, API credentials, price/customer retrieval and Stripe idempotency retention remain unverified.
- Corrected the active report catalogue predicate to reject inherited object properties as price IDs, without changing approved prices or legacy download rights. Added a candidate server parameter builder for reports with catalogue amount, currency, interval, date and return URL checks. Customer ownership and provider price normalization must be established by trusted lookups before use.
- Added disposable PostgreSQL capped sponsor reservation and fixed-price daily report fulfillment candidates. Capacity counts candidate reservations only; existing paid inventory, plan changes, release lifecycle, founding-rent capacity and country approval rules must be integrated before release. Daily fulfillment requires authoritative paid-session and line-item verification by a trusted caller; the current SQL models a GBP 75p daily report only, not subscription, discounts, taxes, refunds or the actual report table.
- Ambiguous checkout attempts beyond the candidate retry window remain blocked for manual/provider reconciliation. No active webhook routing or new Stripe calls. New tests require exact-commit CI confirmation.
- Release decision HOLD: **0/6 P0 closed**. Durable checkout, provider validation and transactional fulfillment have advanced at candidate level. Migration/permissions, scoped entitlement rollout and end-to-end sandbox acceptance remain open.

## Phase 44 implementation checkpoint

Phase 43: all 887 application tests, 154 files, both dependency audits and 19 PostgreSQL PASS groups succeeded. One TypeScript fixture error and one strict formatting finding blocked the final application workflows; source corrections use a narrow SDK response contract and typed synthetic fixtures. Fresh exact-source CI is required.

- Added isolated sponsor and rent parameter builders using existing advertised prices and rent pricing rules, trusted account/environment matching, existing subscription status, channel ownership and verified provider price fields. A founding discount requires a trusted allocation input; the actual durable allocation and provider/customer lookups remain unintegrated. No changes to active prices or handlers.
- Added disposable SQL regression reproducing legacy inventory omission, then combining disjoint imported paid inventory with durable reservations. The trusted inventory must be reconciled and nonoverlapping; future inventory writers need the same lock. No production data imported. Full capacity lifecycle, migration mapping and provider synchronization remain open.
- Added operator-assisted ambiguous checkout recovery candidate: retrieve a known provider session, verify reservation, user, customer, environment and line items, and bind it without creating a new session. Discovery of unknown session IDs, provider adapter retrieval of complete line items, payment settlement verification and active webhook fulfillment remain outstanding.
- The fixed-price daily report fulfillment remains the previously verified isolated SQL candidate. Full subscription settlement, actual purchase-table integration and complete Supabase migration compatibility are not resolved.

Release decision HOLD: **0/6 P0 closed**. Durable checkout and provider validation advanced; no production release, database modification or real payments authorized. New tests require exact-commit CI confirmation.

## Phase 45 implementation checkpoint

Phase 44 final CI: 895 application tests, 156 test files, zero TypeScript errors, zero known dependency vulnerabilities and 21 PostgreSQL PASS groups. Exact-source lint found two formatting errors; both corrections are committed, with fresh CI required.

- Extended the existing disposable checkout harness through the daily report parameter builder, injected Stripe SDK-compatible checkout adapter, lost response recovery, authoritative synthetic settlement validation and the transactional report fulfillment RPC. The fixed-price validator checks provider session, reservation, customer, user, environment, exact line item, paid status, amount and currency before invoking fulfillment. It assumes signature verification and a trusted persisted reservation supplied by the caller. Tests cover rejection before event receipt and replay. Provider facts are synthetic; there is no actual Stripe retrieval or active webhook routing.
- Added a durable founding rent allocation candidate that serializes each environment, includes a synthetic legacy count, persists the selected coupon with the checkout parameters and rejects caller-supplied discounts. The existing first-ten 25% offer is retained. This SQL is isolated; the actual stored parameter retrieval and checkout integration, concurrent allocation stress test, real legacy inventory reconciliation and coupon verification remain open. Completed discounted reservations remain counted; confirmed abandonment may release them.
- Prior legacy sponsor inventory and scoped migration tests remain in the same CI suite. Full migration history, production schema compatibility, actual Supabase permissions and provider-backed customer identity remain unverified. The candidate daily flow does not cover repeat purchase prevention after fulfillment, subscription settlement, refunds, discounts or taxes.
- Release decision HOLD: **0/6 P0 closed**. Durable checkout and transactional settlement advanced at isolated candidate level. Actual provider verification, production integration and complete migration/sandbox acceptance remain open. No real payment calls or production database modifications authorized. Exact-commit CI results must be retrieved before claiming the new tests passed.

## Phase 46 implementation checkpoint

Phase 45 exact-commit evidence: 898 application tests, 157 test files, zero TypeScript errors, zero known dependency vulnerabilities and 23 PostgreSQL PASS groups. One strict formatting finding was identified and corrected in source.

- Repeat daily report checkout: reproduce the old open-only uniqueness behavior after fulfillment, then enforce a unique environment/user/report-date identity across open and completed daily report reservations. The candidate blocks alternate scope retries before provider creation while retaining separate dates and environments. It assumes validated canonical dates from the trusted report builder; existing paid report records, refund handling and production purchase-table backfill remain outstanding.
- Founding allocation: checkout coordination now sends the persisted provider parameters returned from the reservation RPC, including the database-allocated coupon, rather than incoming request parameters. The isolated harness exercises two concurrent requests for the last founding slot, retry reuse and the persisted parameters supplied to a synthetic provider. Actual coupon retrieval, legacy inventory reconciliation, production checkout wiring and complete migration history remain outstanding.
- No new active subscription settlement path was introduced. Existing commercial reconciliation tests remain in CI, but checkout-to-subscription fulfillment and production-compatible transactional migration remain open.
- Release decision HOLD: **0/6 P0 closed**; durable checkout advanced at candidate level. Confirm exact-commit tests before marking the new regressions passed. No actual provider calls or production changes.

## Phase 47 implementation checkpoint

Phase 46 exact-source CI passed: 899 application tests, 157 test files, zero TypeScript and strict lint findings, zero known dependency vulnerabilities, and 27 PostgreSQL PASS groups.

- Added a subscription settlement candidate connecting existing authoritative reconciliation services with a locked checkout reservation, verified session/customer/user/environment and line items, entitlement projection, webhook receipt, unique subscription link and checkout completion in a single SQL transaction. Replays for an already linked completed checkout return duplicate without a second projection. A previously claimed but unlinked event fails closed and requires reconciliation.
- The disposable integration harness covers rent, sponsorship and report subscription completion, invalid synthetic provider facts, manual grant preservation, and an injected failure after projection to prove rollback and retry. Initial CI exposed a SQL CASE parsing error and formatting findings; source corrections are committed. Final test evidence is required.
- Added a rollback-only legacy report purchase backfill using original migrations 0018 and 0019. The shadow key deduplicates legacy UK/global purchases for the same user/date/environment while preserving original receipts and quarantining ambiguous environments. This does not yet feed the checkout guard or verify actual legacy payments. Full 49-entry migration replay and production Supabase compatibility remain open.
- Release decision HOLD: **0/6 P0 closed**. Transactional webhook and legacy migration compatibility advanced at candidate level. Provider facts remain synthetic, payment signature verification and authoritative lookup must be supplied by a trusted caller, active handlers remain unchanged, and no production cutover is authorized.

## Phase 48 implementation checkpoint

Phase 47 exact-source CI passed: 899 application tests, 157 test files, zero TypeScript and strict lint findings, zero known dependency vulnerabilities and 31 PostgreSQL PASS groups.

- Corrected an active report checkout defect: retired UK-only purchases already unlock the combined daily report under existing download rules, but the checkout guard recognized only global purchases. Checkout and download now share the same daily purchase predicate, preserving date and existing authenticated user/environment filters. One permanent application regression was added. No prices or production records changed.
- Added isolated subscription ordering/recovery regression using the existing settlement transaction. Previously claimed unscoped receipts remain insufficient proof of subscription identity; a fresh verified event with matching authoritative provider facts can reconcile an unlinked subscription. The regression exercises a newer cancellation, rejected stale observation without receipt, and recovery without reactivating access. This is validation of the existing candidate, not a new active webhook route. Recovery from only the original unscoped event remains deliberately blocked.
- Added a disposable full-journal diagnostic checking migration entries and nonempty files and attempting ordered transactional replay. The checked-in journal has 49 entries and migration 0001 references daily_briefings and metric_changes not created by migration 0000. The known missing pre-journal baseline is reported explicitly; diagnostic success is not full migration certification. Obtain an authoritative sanitized baseline and Supabase prerequisites before full replay. The existing five selected original migration tests remain unchanged.
- Extended the isolated CI harness to export deduplicated synthetic purchase keys from the original report schema, import them into the durable checkout reservation store and reject repeat reservations across alternate scopes. Import and guard tests are pending CI confirmation. Unknown environments are not promoted to valid keys; production cutover requires verified inventory, an explicit reconciliation policy and synchronization with checkout writers. Actual legacy payment reconciliation, provider API verification, production wiring, full migration and sandbox acceptance remain outstanding.

Release decision HOLD: **0/6 P0 closed**. Active legacy report protection improved; ordering/recovery and migration diagnostics advanced. New results require exact-commit CI evidence. No real payments, production database access or release authorized.

## Phase 49 implementation checkpoint

Phase 48 exact-source CI passed: 900 application tests, 157 test files, zero TypeScript and strict lint findings, zero known dependency vulnerabilities, and 33 PostgreSQL PASS groups.

- Located the original checked-in Supabase migrations `20260903014127_341e6771-e270-43fb-bd8e-3ea2610c43b9.sql` (metric snapshots and changes) and `20260903022944_b7addf68-61d3-4aa2-8360-329abf27d821.sql` (daily briefings). The diagnostic now applies these unmodified SQL files before ordered journal replay in disposable PostgreSQL. It still does not certify the full baseline: migration 0003 requires the original payload_cache schema, not found in the examined source searches. GitHub search results were limited and several historical branch refs were unavailable in the Lovable source view. Obtain a sanitized authoritative baseline, exact migration lineage and required Supabase system objects; do not invent placeholder application tables or apply migrations to production.
- Reproduced the active email-fallback ownership defect in all three commercial checkout resolvers: a matching Stripe customer could be reassigned to the current user by overwriting metadata even if already owned by someone else. Shared resolver now validates returned userId metadata, rejects multiple/ambiguous matches and never overwrites another customer's metadata. Correctly mapped customers retain their existing ID. Unmapped legacy email-only customers fail closed and require verified reconciliation rather than automatic adoption; this deliberate security tradeoff may temporarily prevent checkout for those users. Five synthetic regression tests added. Actual Stripe API behavior and legacy account mappings remain unverified.
- No new production-compatible settlement migration or activation of the transactional RPC candidates. Durable legacy inventory still requires verified source records, nonoverlapping backfill and synchronized writers.

### External prerequisites and founder sign-off

| Gate | Required external input or explicit approval | Remaining engineering |
| --- | --- | --- |
| P0 environment isolation | Sanitized entitlement inventory and approval of manual/live precedence and ambiguous-row quarantine policy | Verify all readers/writers and isolated scoped cutover |
| P0 transactional webhook integration | Isolated sandbox webhook signing configuration and provider API access; separate activation approval | Route verified events to production-compatible atomic RPCs and test rollback/replay |
| P0 durable checkout integration | Verified sanitized legacy purchase, sponsor and founding inventory; approval of ambiguous attempt/reconciliation and expiry rules | Integrate reservation RPCs with existing handlers, capacity accounting and completed-session recovery |
| P0 authoritative provider identity | Authorized Stripe sandbox connection and test customer/price/coupon fixtures; explicit approval for verified legacy identity reconciliation | Validate API version, gateway response shapes and environment-specific ownership; no automatic metadata reassignment |
| P0 migration/permissions | Existing sanitized schema-only baseline or approved export supplied by authorized owner, exact migration lineage, isolated Supabase auth/storage prerequisites; separate cutover/rollback approval | Complete 49-entry replay and generated type/RLS comparison, rehearse backup and restore outside production |
| P0 sandbox E2E | Verified isolated Stripe and Supabase test environment and explicit authorization for synthetic sandbox payment simulations only | Run all product flows, refunds, cancellations, expiry, duplicate events and manual-grant acceptance |

Never paste secrets into chat, repository files, or CI logs. Configure credentials only through approved secret management after isolation is verified. No production database access is authorized by this phase. Do not activate a migration, merge or publish without separate explicit approval.

Release decision HOLD: **0/6 P0 closed**. Actual checkout ownership correction and original migration provenance advance provider identity and migration gates, but no production release gate is fully satisfied. New exact-commit CI must be confirmed.

## Phase 50 milestone acceptance checklist

Phase 49 final commit 7069814936bbb850948a4c42e239c9f64a4286f6: workflows 49214609572, 49214609575 and 49214609553 passed. All 905 application tests in 158 files, exact-source strict lint, TypeScript, dependency audits, production build and 33 isolated PostgreSQL regression groups passed. The migration diagnostic is still a partial replay: 49 journal files checked, three applied after two original predecessor migrations. The known migration 0003 failure is not a successful migration certification.

### Engineering and evidence boundaries

- Existing reports, sponsorship and rented-stream billing portals trusted a stored customer ID after checking the local user/environment. They did not independently retrieve and verify the provider customer. The shared ownership module now checks returned ID, user metadata, deleted-record status and provider livemode before requesting a portal session. Three synthetic regression cases cover valid ownership, mismatches and provider outage. Unverified legacy customers require manual reconciliation, not automatic metadata reassignment. This is fail-closed and may temporarily block billing management for legitimate customers whose legacy ownership cannot be verified; provide a verified support reconciliation route before release. No live provider requests or customer updates were performed.
- Source searches for payload_cache and payload_cache_public_read, commit-message searches and inspection of Drizzle snapshots 0000/0003 did not recover original DDL. Generated Supabase types establish only the row contract (id, data, updated_at), not authoritative SQL types, defaults, constraints, indexes, RLS, grants or migration provenance. The original Supabase predecessor files located in Phase 49 remain intact. Do not fabricate a baseline.
- Previously verified isolated checkout reservation, replay, legacy inventory, founding discount, settlement, rollback and entitlement projections remain candidates, not active transactional production handlers. No new schema or pricing policy was introduced in Phase 50.

### Founder action sequence (not authorization to execute)

- [ ] Supply an existing sanitized schema-only baseline and migration history from an authorized owner, including original payload_cache DDL, Supabase system prerequisites, functions, RLS, grants, indexes and defaults. No production connection is authorized here.
- [ ] Confirm an existing separate non-production Supabase project and Stripe sandbox connection, with no live keys or live endpoints available to the test runner. Use approved secret management; never paste keys, signing secrets or customer data into chat, code or logs. No new paid infrastructure.
- [ ] Supply minimized, sanitized legacy inventory and verified environment/customer mapping evidence: reports, sponsor slots, founding rent allocations, existing subscriptions and manual grants. Preserve originals and quarantine unresolved records.
- [ ] Explicitly approve the manual/live precedence, quarantine and legacy identity reconciliation rules, refund/repurchase rules, reservation expiry and capacity-release policies. Do not change existing prices or grants without approval.
- [ ] Separately authorize synthetic sandbox checkout, webhook and refund/cancellation tests (no real funds), after confirming isolation. Verify actual Stripe response shapes, customer/price/coupon ownership, API version and signed event handling.
- [ ] Review all six P0 acceptance evidence packages and P1 browser/operational results. Approve migration/rollback rehearsal, then separately approve any eventual cutover, merge or publication. A green test suite does not authorize release.

### P0 acceptance gates (all remain open)

| Gate | Existing evidence | Required acceptance before closure |
| --- | --- | --- |
| Environment isolation | Scoped shadow migration, manual precedence candidate, synthetic entitlement tests | Verified legacy mapping; every reader and writer uses correct scope; manual/expired grants preserved under approved policy |
| Transactional webhook | Isolated receipt, projection and checkout linkage/rollback/recovery | Production-compatible atomic RPC integration on isolated authoritative schema; real signed sandbox events and reordered/duplicate events pass |
| Durable checkout | Concurrent reservations, founding allocation, repeated purchase and legacy report keys in disposable DB | Integrate actual checkout handlers; reconciled inventory under synchronized writers; test real sandbox idempotency, expiry, recovery and capacity |
| Provider identity | Shared customer lookup and new portal ownership checks with synthetic responses | Actual environment-specific provider identity, price/coupon, response shape and legacy support reconciliation verified |
| Migration and permissions | Five selected original migrations, two original predecessor files and partial journal replay | Complete authoritative replay, generated-type/RLS comparison and isolated backup/restore/cutover/rollback evidence |
| Sandbox end-to-end | Synthetic provider plus disposable PostgreSQL integration | Approved isolated test-mode acceptance of all products, billing portal, refunds, cancellation, expiry, grants and access checks |

Release decision remains HOLD: **0/6 P0 closed**. Final Phase 50 CI must be checked against its exact commit. No production access, real payments, spending or release authorized.

## Phase 51 implementation and acceptance preparation

Phase 50 exact-commit 88f4d3dea9369205a6f4c282383d4ebc50779d36 passed workflows 49215856136, 49215856132 and 49215856135: 908 tests in 158 files, zero TypeScript errors, zero exact-source strict lint findings, zero known dependency vulnerabilities and 33 PostgreSQL PASS groups.

- Active webhook verification previously accepted a correctly signed payload with a matching livemode but no event type or valid data.object. Validate the envelope before dispatch, and use Web Crypto HMAC verification instead of string comparison. Preserve the existing five-minute timestamp window and support multiple v1 signatures during key rotation. This is envelope validation, not full event-specific schema validation or replay deduplication.
- Active sponsor webhook lookup/update and cancellation now include the verified environment. Previously a sponsor row with the same subscription identifier in another environment could be selected or changed. Two route-level synthetic persistence regressions exercise update and cancellation. The legacy rented-stream entitlement table still has a user-level key; its cross-environment writes and channel status projection need the scoped migration and an approved precedence policy. No production migration or active transactional RPC switch.
- Repository source listing inspected the first 1,500 files of the Phase 50 snapshot (not exhaustive), in addition to prior original migration and generated-type searches. No additional authoritative payload_cache DDL recovered; the diagnostic still stops at journal 0003 after 3/49 entries. Do not replace missing DDL with guessed definitions.

### No-cost acceptance runbook — prerequisites before execution

1. Founder/authorized administrator: provide an existing sanitized schema-only export or original migration archive through an approved private channel. Include table constraints, indexes, defaults, RLS, grants, functions and Supabase system prerequisites. Do not supply secrets, live data or a production connection string. Full replay must use disposable PostgreSQL or an already available separate test project.
2. Founder: identify an existing isolated Supabase test project and Stripe sandbox (no new paid services). Confirm test-only project identity, endpoint and credentials are not shared with production. The current Lovable preview alone is not evidence of database isolation. Do not connect a production project to the candidate branch.
3. Administrator: configure only sandbox credentials and signing secret in approved secret management, with no live secrets available to the test runner. Confirm the Stripe gateway routes to the intended sandbox and the test Supabase project is distinct. Do not enter credentials in chat or commit them. No credential access or provider calls have been performed in this phase.
4. Founder: provide minimized sanitized legacy inventory and approve reconciliation, manual grant precedence, refund/repurchase, expiry and capacity-release policies. Then separately authorize isolated test-mode simulations; no real charges.
5. Engineering: integrate the existing transaction/reservation candidates into an isolated production-compatible schema and handler flow, including all product types, verified provider ownership, exact prices, signed webhook retries, rollback and recovery. Record exact commit, isolated environment identity, test outcomes and rollback evidence. Rehearse migrations and compare RLS/types. Keep live handlers unchanged until acceptance.
6. Founder: review six P0 evidence packages and separately approve any cutover, merge or publication. No acceptance gate closes based solely on synthetic tests or green CI.

Release decision HOLD: **0/6 P0 closed**. Two active webhook safeguards advanced provider verification and environment isolation, but complete scoped/transactional integration, authoritative baseline and sandbox acceptance remain open. New application test results require exact-source CI evidence. Existing free CI remains in use; no new service, production access, real payment or Lovable AI prompt authorized.

## Phase 53–54 implementation checkpoint

Phase 53 final commit cba34f7ce5fcb4c288ed48b229827e82829496da passed workflows 49217358215, 49217358242 and 49217358261: 914 application tests in 159 files, zero TypeScript errors, zero exact-source strict lint findings, zero known dependency vulnerabilities and 33 PostgreSQL PASS groups. All five Phase 53 commits were inspected, and Lovable reported the exact source commit ready. The full migration diagnostic still stops at journal 0003 after three applied migrations.

- Phase 53 rejects malformed supported payment-event identity and metadata before persistence. This is not complete event-specific settlement validation, authoritative provider reconciliation or atomic replay protection. Sandbox rent subscription writes fail closed before touching shared entitlement/channel storage; this intentionally suspends sandbox fulfillment pending a scoped replacement.
- Phase 54 introduces a shared live entitlement projection: explicit manual grants retain their existing precedence even with stale environment metadata; Stripe grants require explicit live environment; other sources and unknown environments confer no access. Existing expiry checks still apply. The public server lookup reads the channel and its owner entitlement directly, fails closed on missing or invalid entitlement, clamps features using the same scoped row and preserves owned-logo signing. The customer, owner preview and admin projections share the same policy. The legacy SQL RPC remains unchanged and must not be relied on as an environment-scoped resolver. Previously issued sessions or clients outside these paths are not certified.
- Sandbox rent checkout returns an unavailable error before creating a provider client or payment session, consistent with the existing sandbox webhook containment. No live pricing, discounts or manual grant policy changes. Two application regressions cover legacy sandbox/ambiguous grants and live/manual preservation. Exact-commit CI is required before claiming the new tests passed.
- These are source-level containment changes, not the permanent scoped migration or transactional activation. The existing isolated reservation, receipt, reconciliation and settlement candidates remain the preferred integration path. Do not create another competing transactional implementation or apply a migration against an unverified schema.
- Lovable workspace metadata shows Stripe and Supabase integrations enabled, but establishes neither a separate Stripe sandbox nor a separate Supabase test project. No credentials or provider/database requests were made. The authoritative payload_cache DDL and sanitized complete migration baseline remain outstanding.

### Founder inputs required before isolated acceptance

1. Identify the separate non-production Supabase project and Stripe sandbox using non-secret project/account identifiers and an administrator's confirmation of isolation. No new paid infrastructure or production connection.
2. Supply an existing sanitized schema-only baseline or original migration archive, including payload_cache DDL, Supabase system prerequisites, RLS, grants, functions and migration lineage. Do not export production data or share credentials in chat.
3. Supply minimized sanitized legacy entitlement, subscription, report, sponsor and founding-slot inventory; approve explicit manual/live precedence, ambiguous-row quarantine, verified legacy identity reconciliation, refund/repurchase, reservation expiry and capacity-release rules.
4. Separately authorize sandbox-only test simulations after isolation and approved secret management are verified. Require atomic settlement/retry and migration rollback evidence before considering activation. Any merge, publication or production cutover requires separate approval.

Release decision HOLD: **0/6 P0 blockers closed**. Environment isolation and webhook validation advanced through source-level containment; all six acceptance gates remain open. No production database access, real payment, spending, Lovable AI prompt or migration activation authorized.

## Phase 55 implementation checkpoint

Phase 54 final commit 9dd7013ba5471608a7a826376cb2c27e49f78cef was synchronized to Lovable and all four commits were inspected. Workflows 49217855311, 49217855310 and 49217855314 failed on TS2379 in the new entitlement fixture (explicit undefined with exactOptionalPropertyTypes). The isolated database job still passed all 33 groups; full journal replay remains blocked at migration 0003 after three migrations. Phase 53's 914 application tests remain the last verified green baseline until corrective CI completes.

- Corrected the legacy entitlement projection input type to accept an explicitly undefined environment without weakening compiler settings or the fail-closed runtime policy.
- The active subscription webhook now checks item array/object structure, nonnegative safe-integer quantities (nullable quantities retain existing handling), period timestamps and boolean cancellation flags before persistence. A route regression covers seven malformed projections and verifies that persistence is never accessed. This is structural validation, not complete provider identity, product authorization or settlement validation. Ordinary sponsorship deletion retains its existing identifier-only cancellation path.
- The direct public-channel service-role lookup now selects only the source, environment, access and feature fields needed for entitlement projection; it no longer fetches Stripe subscription/customer identifiers. The existing sandbox checkout and webhook containment remains intact. The two-read public lookup and the legacy RPC are not a replacement for the accepted scoped transactional resolver.
- A source search at the Phase 54 snapshot found only migration definitions, generated types, design notes and isolated regression references to get_public_rent_channel, not another active application caller. A targeted search did not recover CREATE TABLE public.payload_cache. Workspace metadata still only establishes enabled Stripe and Supabase integrations, not independent sandbox identities. No provider, secret or database access.
- Existing scoped-shadow and transactional candidates are retained. Do not activate them until the sanitized baseline, verified isolated environment, legacy inventory and founder policy approvals in the previous runbook are supplied. Cross-product ownership, atomic manual-grant preservation and authoritative settlement remain open. No parallel architecture introduced.

Release decision HOLD: **0/6 P0 blockers closed**. New Phase 55 application results and exact-commit synchronization require verification. No production access, real payments, merge, publication, spending or Lovable AI prompt authorized.

## Phase 56 implementation checkpoint

Phase 55 final commit 43ac4b9914e8b09ab64efccc2e7ec16dfc843d03 was synchronized to Lovable and all five commits inspected. Workflows 49218289199, 49218289273 and 49218289214 verified 917 application tests, zero TypeScript errors, zero known dependency vulnerabilities and 33 PostgreSQL PASS groups. Exact-source and candidate strict lint each reported the same single formatting finding in webhook.ts; independent formatted validation passed. The source formatting correction is committed; fresh CI is required.

- The legacy live rent webhook previously read the entitlement source and then blindly upserted on user_id. A concurrent manual grant could be overwritten. Existing Stripe rows now require matching source, environment, subscription and customer identity in both the initial check and the conditional UPDATE itself. A missing row uses INSERT rather than UPSERT, so a concurrent grant causes a retryable conflict. A zero-row conditional update returns failure before the channel-status write. Explicit manual grants retain their existing precedence. A route regression models the concurrent replacement and verifies the write predicates and absence of channel projection on conflict.
- This fences the entitlement row, not the entire transaction: a subsequent admin write may still race with the separate channel-status update. Legacy sandbox, ambiguous identity and changed subscription/customer rows now require reconciliation rather than automatic reassignment, including legitimate replacement subscriptions. Preserve the existing sandbox checkout/webhook containment and public read guard. No automatic migration or live data changes.
- Reviewed the existing cross-product-regression.sql candidate: it models reciprocal rent/commercial identity guards on the same locked observation row, receipt rollback and environment separation. It is not active production code. Retain that candidate rather than create another competing architecture. Cross-product ownership and atomic channel/entitlement/receipt integration remain open.
- No new authoritative schema source or isolated provider identity was established. The founder prerequisites and acceptance runbook remain controlling. Do not infer isolation from enabled integrations.

Release decision HOLD: **0/6 P0 blockers closed**. The legacy rent overwrite risk is reduced at row-write level, but full transactional and migration acceptance remains outstanding. New application regression results require exact-commit CI. No merge, publication, production access, real payment, spending or Lovable AI prompt authorized.

## Phase 57 implementation checkpoint

Phase 56 final commit 0855b0cf8a34f03f5c86c52b0ee9c2d4640f8983 passed workflows 49219935853, 49219935910 and 49219935852: 918 application tests in 159 files, zero TypeScript errors, zero exact-source strict lint findings, zero known dependency vulnerabilities and 33 PostgreSQL PASS groups. All four Phase 56 commits were individually inspected and Lovable reported the exact final commit ready.

- Legacy rent checkout previously allowed a replacement purchase when a stored entitlement was inactive, ambiguous or from another environment, even though the Phase 56 webhook refuses to overwrite a different identity. Checkout now fails before provider access whenever an existing entitlement needs reconciliation; the existing active-plan billing guidance is preserved. This is temporary containment, including for legitimate returning subscribers and manual grants, not an automated replacement policy.
- Active rent webhook projection now requires a positive-quantity rented-stream base product; unrelated subscriptions or zero-quantity base items cannot confer active rent access based solely on metadata. The route regression exercises both cases; the manual-grant concurrency fixture now includes the legitimate base product. Cancellation that removes access is not prevented by a missing base product. This is a catalogue-key check, not authoritative Stripe price or customer verification.
- The conditional entitlement write remains intact. The separate channel-status projection is still non-atomic, and a later manual grant can race with it. Do not introduce a second transaction mechanism or claim full cross-product binding; use the existing scoped/transactional candidate after authoritative schema and isolated acceptance prerequisites are met.
- No new schema evidence has been supplied. Existing founder requirements remain controlling. No repeated speculative schema searches or production access.

Release decision HOLD: **0/6 P0 blockers closed**. New tests and exact-source validation require final CI. No merge, publication, real payment, spending or Lovable AI prompt authorized.

## Phase 58 implementation checkpoint

Phase 57 final commit edfcad984963825b22799b4632fd6ffac54676ca synchronized to Lovable; all four commits inspected. Workflows 49220935606, 49220935624 and 49220935771 verified 919 tests in 159 files, zero TypeScript errors, zero known dependency vulnerabilities and 33 PostgreSQL PASS groups. Exact-source and bundle lint found the same single formatting issue in rent-channel.functions.ts; independent formatted validation passed. The precise formatting correction is committed.

- Active report checkout now reuses the existing tested report checkout parameter builder instead of duplicating parameter assembly. Before customer resolution or session creation, require exactly one provider price, matching environment, lookup key, active flag, GBP amount and recurring interval/count. Reject impossible calendar dates at input validation. The existing builder still validates the return URL and daily publication date. No provider calls were executed during development.
- Shared report subscription catalogue rules now bind recurring current combined plans to global edition and retired monthly/yearly plans to their original edition. Active report webhook and existing commercial reconciliation candidate both reuse this rule. Unrelated products, one-off daily prices, missing keys and mismatched editions require reconciliation; opaque legacy price identifiers may require verified mapping, including cancellation events. Existing legacy access fixture uses the correct retired price key. One targeted regression covers mismatches. This does not establish authoritative provider identity or atomic settlement.
- Sandbox rent checkout/webhook containment, unsafe replacement checkout protection and conditional manual-grant fencing are unchanged. Atomic channel projection and safe subscription replacement remain dependent on the existing transactional candidate and authoritative migration acceptance. No parallel architecture or speculative schema reconstruction.

Release decision HOLD: **0/6 P0 blockers closed**. Phase 58 exact-source CI and final synchronization must be verified. No production access, secrets, real payments, merge, publication, spending or Lovable AI prompt authorized.

## Phase 59–60 implementation checkpoint

Phase 58 final workflows 49222499875, 49222499880 and 49222499885 verified 920 tests in 159 files, 33 PostgreSQL PASS groups and zero known dependency vulnerabilities. Exact-source and bundle lint failed on one formatting finding in commercial-reconciliation-candidate.ts; independent validation passed. Phase 60 commits the precise formatting correction. All seven Phase 58 and three Phase 59 commits were individually inspected.

Phase 59 integrates the existing sponsor parameter builder and extracts shared provider customer retrieval and catalogue checks. Phase 60 uses the same customer verification in report and rent checkout, and integrates the existing rent parameter builder with provider price environment, amount, currency, interval and unique requested key checks. Sandbox rent containment and existing entitlement restrictions remain. The legacy founding discount count and coupon behavior are preserved separately from the builder's durable allocation flag, which remains false. The legacy offer still has a concurrency risk and is not a verified durable allocation. No provider operations were performed during development.

Release decision HOLD: **0/6 P0 blockers closed**. Atomic channel/entitlement projection, durable checkout and founding allocation, cross-product settlement identity, authoritative migration replay and isolated sandbox acceptance remain outstanding. Fresh exact-source CI and final Lovable synchronization required. No production access, real payments, publication, merge, spending or Lovable AI prompts authorized.

### Phase 66–67 customer creation checkpoint

- Shared checkout customer creation now sends a stable per-user provider idempotency key and metadata-only creation parameters across sponsorship, reports and rented streams. Concurrent email changes are covered by a regression test. Email remains a lookup hint; initial provider email prepopulation and communications require sandbox acceptance.
- Commits `81b6655298e2ff88c0bcffd7ce304657e00e7c1a` and `00afaaa4bd7fd1ed236e1da785ae5301ab8e9d83` verified. PR merge-ref `adf1bf6` passed workflows 49301085759, 49301085742 and 49301085750: 921 tests in 159 files, typecheck, strict lint, dependency audit and isolated payment database validation. Raw branch-head execution and Lovable synchronization remain unverified.
- Provider idempotency is bounded, not durable ownership allocation. Expiry, ambiguous provider responses, customer email compatibility, identifier exposure in provider logs and transactional webhook integration remain release gates. No P0 gate is closed by this change.

### Phase 70–74 report ownership checkpoint

- Report cancellation now conditionally updates an existing matching subscription/customer/user/environment without requiring a single catalogue item. Report updates use ownership-scoped conditional writes and insert rather than unconditional upsert. These are interim safeguards, not atomic receipt settlement. Missing legacy metadata, stale events, authoritative provider ownership and webhook-level regression coverage remain open.
- Phase 70 PR merge-ref `374f610` recorded 923 passing application tests, successful typecheck and dependency audit, and one strict formatting finding corrected in `8fdd36217c6c4f71a0dbedfb07da4074f9df78e9`. Isolated database job 151731690163 passed; complete migration replay still fails because `public.payload_cache` is absent. Obtain authoritative schema-only DDL and migration lineage before release; do not invent a replacement table.
- Fresh exact-source CI and Lovable synchronization require confirmation. No critical release gate is closed by these interim changes.

### Phase 76–79 report webhook validation

- `a572dda` rejects missing report metadata, allows ownership-matched cancellation without edition, prevents canceled subscription reactivation and conditions updates on observed status. `0dff3cf` adds five route-level mocked persistence regressions. PR merge-ref `1839db7` passed 928 application tests (12 webhook route tests), exact-source lint, typecheck, dependency audit and all 33 isolated PostgreSQL groups in workflows 49320636177 and 49320636094. Bundle candidate passed; separate lossless-assets job 151762615022 failed.
- These safeguards do not establish full event ordering, legacy identity reconciliation or atomic cross-product settlement. Authoritative payload_cache DDL, full migration replay, sandbox acceptance and Lovable synchronization remain outstanding. No P0 gate is closed.

### Phase 84 verified legacy cancellation checkpoint

- `d1e1b71` resolves missing user metadata for explicitly identified report cancellations through the existing subscription/customer/environment tuple; `d84a495` covers matching and missing ownership. PR merge-ref `49b790c` passed 929 application tests, including 13 webhook route tests, exact-source lint, typecheck, dependency audit and 33 isolated PostgreSQL regression groups. Workflows 49335601500, 49335601531 and 49335601421 all succeeded, including lossless-assets validation after `9bc1860`.
- Missing product metadata, atomic event receipt and ordering, authoritative payload_cache schema, complete migration replay and isolated provider acceptance remain unresolved. Lovable exact revision synchronization is not verified. No P0 gate is closed.
