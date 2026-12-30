# Chichak

Persian RTL storefront. Use Node 24 and an empty local PostgreSQL database.
Copy .env.example to .env, supply a server-only DATABASE_URL and generate a
random BETTER_AUTH_SECRET (e.g. openssl rand -hex 32). Keep APP_ORIGIN set to
http://localhost:3000 without a trailing slash. Run from the project root:

    npm ci
    npm run migrate
    npm run build
    npm start

Open http://localhost:3000. Rebuild after storefront edits. The migration command
runs pending numbered SQL files in one transaction with an advisory lock. Add a
new numbered file for future changes; never edit an applied migration.

For GitHub Pages run `node build.js --pages` and publish only public/ from a
clean checkout. The original index.html and Pages build simulate accounts in
memory and never send credentials. Rebuild normally before starting Node.
Guest checkout still calls the original external demo checkout and order
endpoints; use synthetic data only. This checkout contains no order database
or admin backend. Carts and favorites remain browser-local.

See [Customer accounts](CUSTOMER-ACCOUNTS.md) for Preview and migration steps.
