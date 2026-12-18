# Engineering Audit 002 remediation — release separation

Status: HOLD commercial and transactional payment changes. No release, deployment, migration,
production data/secret access or provider operation is authorized. Audit score remains external.

## Pinned evidence

- PR #2 base develop `f738c8260d298e5b0d8efb297095129d383b4c37`, pre-remediation head
  `224b0927575dcb5356f79457b01d1b8686b79983`.
- Recursive tree comparison: 767 added/modified blob paths, zero removed blob paths; 340 commits
  ahead of base. REST compare file listing is capped at 300; do not treat it as complete.
- Phase 84 checkpoint: 929 application tests, strict lint/typecheck, dependency audit and 33
  isolated PostgreSQL groups; three successful workflows 49335601500, 49335601531, 49335601421.
  New commits require fresh exact-source validation.
- Browser wrapper, error renderer and error capture are byte-identical at the pinned base and
  pre-remediation head. The header patch has no payment imports or dependency additions.

## Separation rules (not an approved release branch)

| Batch | Disposition and dependency gate |
| --- | --- |
| Browser-document header patch | Independently portable candidate: server wrapper plus helper and tests. Verify deployed edge forwards the response, streaming, cookies, error page, both domains, external widgets and OBS embeds. |
| Formatting-only changes | Reapply formatter on develop, review semantic equivalence and test; do not cherry-pick a mixed file simply because it is labelled cleanup. |
| Dependency and build upgrades | Keep manifest + lockfile + build configuration + asset pipeline + compatible generated routes together. Re-run build, lint, dependency audit, route checks and asset-size comparisons on the separated base. Verify Stripe SDK compatibility without turning on new payment handlers. |
| Globe, playback, parsers, UX | Review each feature's import closure and shared auth/cache/router dependencies. Keep coherent groups and tests, verify public source/figure semantics and real browser playback. |
| Sponsor public read isolation | Permission candidate outside migration journal. Require authoritative schema, grants, RLS/policies, views/RPCs, reader inventory and isolated database acceptance before activation. |
| Stripe, rent, reports, sponsorship mutations | HOLD: active handlers, shared customer/price/return/identity helpers, candidate tests and SQL, generated DB types and migration journal. Do not cherry-pick payment changes disguised as formatting. |
| Shared auth, Supabase clients, router, root, funding policy | Review individually. These may change commercial behavior even without a Stripe import. No blanket path exclusion or inclusion. |
| Admin PR #1 | Independent review; no automatic merge. |

Start from a fresh develop-based review branch only after approval; take only independently
reviewed groups. Compare effective checkout/portal/webhook/entitlement code and their transitive
imports against develop. No candidate migration journal entries, no commercial gate changes.
Run the complete application/DB regression suite on the candidate, plus browser tests, route
smoke tests and independent audit. Review differences from both base and the held payment branch.
Do not assume the full 767-file split is complete or that 929 tests on PR #2 prove the split.

## Audit findings

1. Browser headers: source wrapper previously returned normal and fallback HTML without a shared
   policy. Added nosniff and strict-origin-when-cross-origin when absent, retaining response status,
   cookies, body and explicit existing policies. Do not add global frame denial, COEP or a guessed
   enforcing CSP: legitimate embeds and third-party content are intentional. CSP inventory,
   report-only policy, HSTS ownership/HTTPS verification and deployed header checks remain open.
2. Sponsor Stripe identifier: generated sponsor types include stripe_subscription_id; sampled
   UI reads explicitly project public columns. Client projection alone is not database authorization.
   Authoritative grants/policies and production exposure are not independently verified. Candidate
   SQL in tests/security-candidate is not executable release work; it removes table-wide read
   grants then grants explicit nonbilling columns, asserts effective access, leaves RLS unchanged.
   Before migration review all caller projections, wildcard reads, inherited grants, views/RPCs
   and nonbrowser role privileges. Test anon public rows, authenticated own rows, other-user denial,
   direct billing column denial, service-role billing reads/writes and rollback using disposable DB.
3. Returning stream: Phase 57 intentionally blocks replacing existing legacy entitlement identity,
   including expired/canceled rows, before provider access. Added handler regression coverage for
   returning customers, ambiguous/manual-like rows, sandbox mismatches and active billing guidance.
   This locks in containment, NOT the desired resubscription fix. Require scoped environment and
   old-subscription ownership reconciliation, authoritative terminal status and expiry, atomic
   reservation and projection, replay/stale event fencing, manual-grant precedence and no double
   charge before allowing resubscription. Reuse existing transactional candidates. No bypass.
