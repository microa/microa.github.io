# Homepage engagement

The GitHub Pages frontend stays static. The Cloudflare Worker provides persistent D1 counts and a public, anonymous guestbook. Every thumb-up press increments the total, including repeat presses from the same visitor. There is intentionally no per-user vote limit or login. Counts are expressions of appreciation, not unique visitors.

## Deploy (Cloudflare free plan)

Use the site owner's Cloudflare account. No credentials should ever be committed; the Worker URL is public. From this directory:

1. Authenticate: `npx wrangler login` (or use an authorized Cloudflare API token).
2. Create the database: `npx wrangler d1 create academic-homepage-engagement`. Copy the returned database ID into a local copy of `wrangler.example.toml` named `wrangler.toml`.
3. Initialize the database: `npx wrangler d1 execute academic-homepage-engagement --remote --file=schema.sql`.
4. Deploy with `npx wrangler deploy`. Copy the HTTPS Worker URL to the website's `_config.yml` field `engagement_api_url`.
5. Merge the reviewed frontend branch, ensure GitHub Pages succeeds, then test repeated clicks, a refresh in another browser, guest posting and mobile layout on the live page. Remove any test message afterwards.

## Moderation

Guest messages are public immediately after submission. They are rendered as plain text, not HTML. No email, IP address or account is stored in either application table. The Cloudflare service itself may process network information for delivery.

List latest entries: `npx wrangler d1 execute academic-homepage-engagement --remote --command="SELECT id, name, message, created_at FROM messages ORDER BY id DESC LIMIT 50"`.
Remove a specific confirmed unwanted message in the authenticated D1 console or with a parameterized/ID-specific delete, for example `DELETE FROM messages WHERE id = 123;`. Do not expose an unauthenticated delete route. Restore the schema safely using `CREATE TABLE IF NOT EXISTS`.

For this trial, guestbook messages and quick reactions have no CAPTCHA, honeypot, or application-level rate limits. Field lengths, valid JSON and plain-text rendering remain enforced for data integrity. Malicious scripts could post spam, inflate counts or consume the free tier. Platform limits still apply. Use the dashboard's usage controls or firewall protections if abuse becomes a problem.

## Local checks

`node --test test/worker.test.mjs` uses Node 24 SQLite to exercise production SQL without a Cloudflare login. This is not a production deployment test.
