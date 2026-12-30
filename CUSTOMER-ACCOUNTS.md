# Customer accounts

Better Auth manages credentials and database sessions through pg. The shared
Node/Vercel handler exposes only /api/handler?action=signup, login and logout
(POST JSON, exact Origin), profile and addresses (GET). The latter two derive
ownership from the session alone. Signup stores one delivery address; the
account view is read-only. Customer cookies grant no admin access.
The registration trigger splits validated details into profile and address
rows and clears the temporary field in the same transaction.

Each login/signup action allows 8 attempts per normalized email and 40 per
source IP per 15 minutes across instances. Vercel uses x-real-ip; Node uses
the socket peer. Behind a Liara proxy clients can share a bucket: confirm
the provider's trusted forwarding boundary before enabling per-client IPs.
Do not log request bodies, cookies, Set-Cookie, DB bind values or auth responses.

## Vercel Preview

1. Use a separate empty Neon test database with synthetic customers. Never use
   production credentials or a branch copied from real customer data.
2. Set DATABASE_URL (pooled Neon PostgreSQL URL with TLS) and a unique random
   BETTER_AUTH_SECRET in Preview scope only. Enable Vercel system variables.
   Leave APP_ORIGIN unset and open the exact https://VERCEL_URL deployment
   hostname, or set APP_ORIGIN to one exact HTTPS alias without a trailing slash.
3. From a trusted terminal use the direct test connection as DATABASE_URL,
   confirm the database name and host, then run npm ci and npm run migrate.
   No build or request runs migrations. Use the Other preset, Node 24,
   npm run build and public output per vercel.json.
4. In separate browser profiles sign up two customers with different addresses.
   Check duplicate email (including changed case), wrong password and unknown
   email (same message), correct login, refresh and logout. Confirm HttpOnly,
   Secure and SameSite=Lax. Check profile and addresses return only the current
   customer even with a different userId query parameter, and 401 after logout.
   Check 429 on repeated attempts. Avoid submitting real orders.

## Moving to Liara

Rehearse with test data first. Use a dedicated database and compatible PostgreSQL
versions. Keep the locked dependencies and BETTER_AUTH_SECRET. Configure secure
libpq service entries named source and target and a protected password file.
Pause account writes for the final snapshot. Protect the dump like credentials.

    pg_dump --dbname=service=source --format=custom --no-owner --no-acl --file=customers.dump
    pg_restore --dbname=service=target --no-owner --no-acl --single-transaction customers.dump

Restore into an empty database. Compare counts for customer_user, customer_account,
customer_profile, customer_address and customer_migration. Preserve IDs and password
hashes exactly. Set DATABASE_URL to Liara PostgreSQL with provider-required TLS,
APP_ORIGIN to the public HTTPS origin, NODE_ENV=production and use the platform PORT.
Run npm ci, npm run migrate, npm run build and npm start. A domain change requires
fresh cookies. Before switching traffic, sign in with a pre-move test customer's
original password, check their address, refresh, logout and verify access expires.
Keep the source intact for rollback until checks pass; avoid concurrent writes.

## Before public launch

Set up delivery providers, then implement email ownership verification, password
recovery with expiring single-use links and SMS verification for delivery numbers.
Until then email and mobile are unverified, and passwords cannot be reset.
Review abuse limits, monitoring redaction, backups and the external demo payment
and order integration before accepting real customer data.
