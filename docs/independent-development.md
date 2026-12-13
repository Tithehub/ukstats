# Independent UKStats development

## Branch policy
Use feature branches from develop; review changes before integration. Do not merge main, publish, change production data or activate paid services without explicit founder approval. Existing lovable-sync branch is untouched. Verify which branch Lovable tracks and whether pushes trigger deployments before integration. Do not assume main is the deployed revision.

## Local testing
Use the Node version and package manager indicated by the repository lockfile and runtime configuration (verify before installation). Install locked dependencies in an isolated checkout. Run `npm run typecheck`, `npm test`, `npm run lint`, and `npm run build` (or equivalent package-manager commands). Record failures against the unchanged baseline. Use a separate test backend and Stripe test configuration; never copy production secrets or run migrations against production. Do not trigger agent runs, voice generation, real payments or publication during tests.

## Admin pilot
Existing /agents uses Supabase authentication and getAgentDashboard server-side has_role(admin) check. Existing /rent/admin and /racing/admin provide specialist tools. First change adds navigation inside the existing authorised view, sign-in return destination and explicit error state. No new permissions, tables or endpoints. Test signed-out, non-admin, admin, account switching, failed requests, mobile and keyboard navigation. Verify all linked server functions and RLS independently. A dedicated /admin alias remains pending route generation and build verification.

## Backend independence
Supabase client integration and Lovable build dependencies are present; ownership, dashboard access, secrets, backups and hosting configuration remain unverified. Obtain access through authorised provider accounts, never commit secrets. Document backup/restore and test on isolated infrastructure before migration.

## Release gates
Review diff, independent review, passing relevant tests, verify no production data changes, no new costs, confirm sync branch and deployment behaviour, obtain founder approval. Public repository visibility requires separate review; do not store sensitive operational details or credentials here.

## Current verification
Source inspection only; no runtime tests, full security audit or deployment performed.
