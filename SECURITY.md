# Security

## Reporting a problem
Please do not open a public issue for a security problem. Contact the team lead directly (see TEAM-NOTES.md) and describe what you found and how to repeat it.

## What the Worker protects
- The Gemini key lives only as a Cloudflare secret (`GEMINI_API_KEY`). It must never appear in this repository or in the browser.
- `ALLOWED_ORIGIN` must be set in production. Without it the Worker refuses browsers.
- Optional hardening: bind `QUOTA_KV` (persistent per-IP and daily limits), the `RATE_LIMITER` binding, and `TURNSTILE_SECRET` (bot check). See `wrangler.toml`.

## What the browser hides before anything is sent
Phone numbers, emails, links, secret keys, and any extra words the user lists. It does NOT reliably hide personal names or street addresses. Use Private session, check the "what will be sent" preview, and add names under extra redaction terms.

## Known limits
Client text goes to Google Gemini when "Use AI" is ticked. Do not paste confidential client material unless that is acceptable to the client.
