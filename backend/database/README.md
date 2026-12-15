# Mapindo database setup

Use a new empty MySQL or MariaDB database for local development. The base schema was reconstructed from the PHP queries in the supplied Mapindo release. It is not a production export. Verify it against your target MySQL version before use.

1. Import `000_base.sql` into the empty database.
2. Import [001_auth_lockout_reset.sql](../migrations/001_auth_lockout_reset.sql) from the existing repository. Expect nine tables in total.
3. Optionally import `002_demo_rewards.sql` once for three example rewards. Register a test customer through the app. No user credentials are included.
4. Configure the PHP backend privately using the variables in [the example](../.env.example). Keep real credentials out of Git.

Do not repeat these steps on the existing InfinityFree database. This package does not modify any database automatically.

## InfinityFree frontend

The standalone page in `deploy/infinityfree/index.html` embeds the JS, CSS and logo from the supplied final build. Use it as the web root index alongside the PHP files, private server configuration and Apache rules. It calls the same-origin PHP API. Keep the Vite development entry point at the repository root unchanged. Rebuild the standalone page when the frontend changes.

The release snapshots in dist and deploy/infinityfree omit two example password values. The source seed file remains unchanged. Rebuilding from source may restore those values.
