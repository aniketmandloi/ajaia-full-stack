# Production database

The Vercel project `ajaia-full-stack` deploys the GitHub repository's `main`
branch. Use the Next.js preset and Node.js 24. The function region in
`vercel.json` matches Neon’s Singapore region (`aws-ap-southeast-1`).

Set the following in Vercel before the first production deploy.

- Set `DATABASE_URL` to the **pooled** connection string for the Neon
  production branch. Use TLS.
- Generate `SESSION_SECRET` once with `openssl rand -hex 32`. Store both
  values as production secrets. Rotating this secret signs out every user.
- Set `ENABLE_EXPERIMENTAL_COREPACK=1` for production and preview builds
  to use the pnpm version pinned in `package.json`.

## Apply migrations

Install dependencies with `pnpm install --frozen-lockfile`. From the repository
root, use the authenticated Neon CLI and the project ID from the Neon console.
Check that the project and branch are correct before running these commands.

```sh
(
  set -e
  : "${NEON_PROJECT_ID:?Set NEON_PROJECT_ID to the production project ID}"
  connection=$(neon connection-string production --project-id "$NEON_PROJECT_ID" --ssl verify-full)
  : "${connection:?Missing direct connection string}"
  export DATABASE_URL="$connection"
  pnpm db:migrate
  pnpm db:seed
)
```

This uses a **direct** connection for the duration of the subshell. Run
migrations manually before merging code that depends on them. Seed once for
a new database. Repeating the seed preserves edits and removed shares.
Neither command runs during the Vercel build.

After deployment, open the production domain while signed out of Vercel.
Check that `/api/users` returns the demo accounts, including after Neon has
suspended. Use sample data only. Anyone can sign in as any demo user.
