# Homepage engagement

The GitHub Pages frontend stays static. The Cloudflare Worker provides persistent D1 counts and a public, anonymous guestbook. Every thumb-up press increments the total, including repeat presses from the same visitor. There is intentionally no per-user vote limit or login. Counts are expressions of appreciation, not unique visitors. Disagreement (👎) is separate: one active vote per item per browser; a second click reverses that vote. A random browser token is stored locally, and the Worker stores only its SHA-256 digest. Clearing browser storage removes the ability to undo earlier disagreements from that browser.

## Deploy (Cloudflare free plan)

Use the site owner's Cloudflare account. No credentials or Turnstile secret should ever be committed; the site key and Worker URL are public. From this directory:

1. Authenticate: `npx wrangler login` (or use an authorized Cloudflare API token).
2. Create the database: `npx wrangler d1 create academic-homepage-engagement`. Copy the returned database ID into a local copy of `wrangler.example.toml` named `wrangler.toml`.
3. Initialize the database: `npx wrangler d1 execute academic-homepage-engagement --remote --file=schema.sql`.
4. In Cloudflare, create a managed Turnstile widget for hostname `microa.github.io`. Keep the secret private and set it with `npx wrangler secret put TURNSTILE_SECRET_KEY`.
5. Deploy with `npx wrangler deploy`. Copy the HTTPS Worker URL and public Turnstile site key to the website's `_config.yml` fields `engagement_api_url` and `engagement_turnstile_site_key`.
6. Merge the reviewed frontend branch, ensure GitHub Pages succeeds, then test repeated clicks, a refresh in another browser, guest posting and mobile layout on the live page. Remove any test message afterwards.

## Existing database upgrade for disagreements

For an already deployed database, execute only the new `CREATE TABLE IF NOT EXISTS challenges` statement from schema.sql on the existing D1 database, then deploy the updated Worker with its existing environment variables and bindings. No messages or likes need migration or deletion. Publish the frontend after the new endpoint is live.

## Moderation

Guest messages are public immediately after successful verification. They are rendered as plain text, not HTML. No email address, IP address, or account is stored in the application tables. The Cloudflare service itself may process network information for delivery and verification.

List latest entries: `npx wrangler d1 execute academic-homepage-engagement --remote --command="SELECT id, name, message, created_at FROM messages ORDER BY id DESC LIMIT 50"`.
Remove a specific confirmed unwanted message in the authenticated D1 console or with a parameterized/ID-specific delete, for example `DELETE FROM messages WHERE id = 123;`. Do not expose an unauthenticated delete route. Restore the schema safely using `CREATE TABLE IF NOT EXISTS`.

The guestbook uses server-side Turnstile checks, a hidden honeypot, bounded field lengths and pagination. The likes endpoint intentionally accepts repeated presses; malicious scripts could also inflate counts or consume the free tier. Platform limits still apply. Use the dashboard's usage controls or firewall protections if abuse becomes a problem.

## Local checks

`node --test test/worker.test.mjs` uses Node 24 SQLite to exercise production SQL without a Cloudflare login. The test mocks Turnstile's network response and is not a production deployment test.
