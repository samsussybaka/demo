# Chichak customer accounts — session handoff

**December 30, 2026 · Local implementation complete; hosted verification pending.**

Work stopped before deployment. No cloud services were provisioned, no production
database was accessed or changed, and nothing was pushed. The next step is to
review the local changes and prepare an isolated Preview environment. Deployment,
provisioning, and production changes remain outside the authorized scope.

## Where to resume

- Workspace: `D:\Projects\ALE_Software\demo`, Windows PowerShell, Node 24.18.0.
- Branch: `main`, base commit `a71d357` (Add demo customer account access).
- The implementation is **uncommitted**. Only `shop.js` was previously tracked.
  Run `git status -sb -uall` before moving or sharing the work. A plain
  `git diff` omits the new backend, migration, build files, lockfile and docs.
- The starting checkout was a static storefront. Neither remote branch supplied
  the expected backend, account documentation or tests. The user explicitly
  chose to continue in this checkout. The Node server, Vercel handler, README
  and account notes were created here. If a separate full project surfaces,
  reconcile its routes, admin boundary and order storage before integrating.

## What a customer sees

The Persian RTL account drawer now accepts email and password. Signup also
collects first and last name, a delivery mobile, optional landline, country,
province, city, postal code and street address. The old simulated SMS challenge
is gone. Passwords are 10–128 characters at signup; the client preserves spaces.
The server normalizes email case and Persian/Arabic phone digits. Iranian postal
codes must contain ten digits after normalization.

Successful signup or login loads the signed-in profile. Refresh asks the server
for the current profile again. Opening the account shows contact details and
the saved delivery address. Logout invalidates that session. Profile and
address editing, additional address creation and account-linked order history
are outside this implementation.

Guest carts and favorites still use browser storage. Checkout and order submission
still target the external demo service at `chichak-demo.vercel.app`. The new
database does not own orders. Even a locally served storefront can submit to
that service: avoid completing checkout during isolated account tests.

## Code map

| File | Responsibility |
| --- | --- |
| `shop.js` | Account UI, validation, API calls, refresh restoration, logout and in-memory demo mode. |
| `build.js` | Copies storefront assets to `public/`; injects the account marker only for the server-backed build. |
| `server.js` | Node HTTP entry point. Serves `public/` through sirv and forwards the account endpoint to the shared handler. |
| `api/handler.js` | Vercel entry point and shared HTTP boundary: methods, origin, JSON, cookies, status codes and no-store responses. |
| `customers.js` | Better Auth, pg pool, Zod validation, database throttling and session-scoped reads. |
| `migrations/001_customers.sql` | Authentication, profile, address and rate-limit tables plus registration trigger. |
| `migrate.js` | Runs pending numeric SQL files under a transaction and advisory lock; records versions in `customer_migration`. |
| `package.json`, `package-lock.json` | Node 24 scripts and pinned dependency tree. Use `npm ci` to reproduce it. |
| `vercel.json`, `.vercelignore`, `.gitignore`, `.env.example` | Build settings, exclusions and configuration placeholders. |
| [README.md](README.md), [CUSTOMER-ACCOUNTS.md](CUSTOMER-ACCOUNTS.md) | Setup, Preview checklist, Liara transfer commands and launch requirements. |

## API and security decisions

The only customer endpoint is `/api/handler?action=...`. Both runtimes use
the same implementation. Writes require JSON and an exact matching Origin.
The browser receives a session cookie; the handler does not forward Better
Auth's token-bearing response body. There are no exposed admin routes here.

| Action | Request | Expected behavior |
| --- | --- | --- |
| `signup` | POST credentials and delivery fields | 200 with session; 422 invalid fields; 409 for a duplicate under the tested configuration. |
| `login` | POST email and password | 200 with session or generic 401. |
| `profile` | GET with cookie | 200 with own contact information or 401. |
| `addresses` | GET with cookie | 200 with own address list or 401. |
| `logout` | POST empty JSON object with cookie | 200 and cookie clearing; replaying the old cookie must fail. |

- Better Auth handles password hashing and database sessions. Cookie prefix:
  `chichak_customer`; HttpOnly, SameSite=Lax and Secure for HTTPS/production.
  Keep credentials, request bodies, session tokens and cookie headers out of logs.
- PostgreSQL enforces unique normalized email in `customer_user`.
  `customer_account` stores credentials and `customer_session` stores sessions.
  The registration trigger writes `customer_profile` and `customer_address`
  and clears the temporary registration field. Both read queries use the
  authenticated user's ID, never a supplied customer ID.
- `customer_attempt` uses atomic PostgreSQL upserts. Per action, the limits
  are 8 attempts per normalized email and 40 per IP per 15 minutes. Successful
  attempts count too. A 429 during repeated tests can be expected. Each server
  must use the same secret and database. Vercel uses `x-real-ip`; Node uses
  the socket peer. Check proxy behavior before relying on IP limits on Liara.
- Add future changes as a new numbered migration. Never edit an applied version.
  Build and startup do not run migrations.

## Local verification performed

There was no existing test suite or test script. The checks were run with
temporary Node HTTP scripts and Playwright against Edge. These scripts were
not committed or added to the project. There is no `npm test` command.

| Check | Observed result |
| --- | --- |
| Disposable PostgreSQL on loopback port 55438 | Initial migration and repeat invocation completed. |
| Signup validation | Missing email returned 422; valid signup returned 200; uppercase duplicate returned 409. |
| Credentials | Wrong password returned 401; correct password created a usable session. |
| Ownership | Two synthetic users received different profiles and addresses. Extra userId query parameters did not change ownership. |
| Logout | Reusing the logged-out cookie or omitting cookies returned 401 on both protected reads. |
| Shared limits | Requests alternating between two handler module instances in one Node process reached 429 on the ninth login attempt for the same email. |
| Cookies | Local checks observed HttpOnly; simulated HTTPS configuration emitted Secure. This was not a live TLS deployment. |
| Browser | Edge completed signup, reload, account reopening, saved-address display, logout and password login. External requests were blocked. |
| Builds | Pages output lacked the account marker; normal build restored it. JavaScript syntax and tracked diff whitespace checks passed. |

The temporary PostgreSQL server was stopped. Ignored `.verify/` contains local
tooling and disposable test data. Its loopback cluster used trust authentication;
do not publish or reuse it as a hosted database. No persistent app secret from
the test runs is needed. The generated `public/` directory was last built in
server-backed mode.

## Reproduce locally

1. Use Node 24 and a dedicated empty local PostgreSQL database. Copy
   `.env.example` to `.env` if no local config exists. Set server-only
   `DATABASE_URL`, a random `BETTER_AUTH_SECRET` of at least 32 characters,
   and `APP_ORIGIN=http://localhost:3000`. Check inherited environment
   variables as well as the file before running migrations.
2. Run from the repository root:

   ```powershell
   npm.cmd ci
   npm.cmd run migrate
   npm.cmd run build
   npm.cmd start
   ```

3. Open `http://localhost:3000` exactly. Sign up in two separate browser
   profiles using synthetic data. Repeat the checks above. If accounts vanish
   on refresh, check whether the page is the raw static index or Pages build.
   If writes return 403, compare the browser origin, scheme and port with
   `APP_ORIGIN`. For 503, check configuration, database reachability and
   migration status without logging request contents or secrets.
4. For a static Pages artifact run `node build.js --pages` from a clean
   checkout. Only `public/` belongs in the artifact. In this mode the form
   simulates access in memory without verifying credentials. Rebuild with
   `npm.cmd run build` before testing real accounts again.

## Pending hosted work

**Vercel Preview:** Once authorized, use an isolated empty Neon test database.
Apply migrations through its direct connection after checking the target.
Use the pooled TLS URL at runtime. Scope the database URL and a unique secret
to Preview. Use Node 24, Other preset, `npm run build` and `public` output.
Enable system variables and use the exact deployment hostname derived from
`VERCEL_URL`, or configure one exact HTTPS `APP_ORIGIN` without a trailing
slash. An alias that differs from the configured origin will fail POST checks.

**Still unverified:** Real Vercel routing and body parsing, Neon connectivity,
hosted cookie behavior, IP forwarding, concurrent cold starts and Liara restore.
Repeat the two-customer checks on Preview. Compare unknown-email and wrong-password
responses, check cross-origin rejection and SameSite, and confirm guest cart and
favorite state survives logout. No external order was submitted in local testing.

**Liara:** Rehearse the dump and restore in [CUSTOMER-ACCOUNTS.md](CUSTOMER-ACCOUNTS.md)
with synthetic customers first. Preserve IDs, password hashes, migration history,
dependency versions and the authentication secret. Set the new origin, database
URL, production mode and platform port. Verify an existing customer's original
password, profile, address, refresh and logout on the destination. A new domain
requires a fresh sign-in. Keep the source available for rollback and avoid
accepting writes in both places.

**Before public launch:** Configure delivery providers and implement email
verification, password recovery and SMS verification. Email and mobile ownership
are currently unverified. Review proxy trust, abuse limits, backups, logging
redaction and the external demo order/payment integration before collecting
real customer information.
