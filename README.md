# Kunal Gupta — portfolio

Next.js portfolio with an admin dashboard. Content, enquiries, bookings and invoices are stored in a SQLite file.

## Run it

Needs **Node 22.13 or newer**.

```sh
npm install
npm run setup      # choose your admin email and password
npm run dev        # http://localhost:3000
```

Production:

```sh
npm run build
npm start
```

Sign in at `/admin` (also linked in the footer).

## Updating an earlier copy

Copy your `.env` file and `data/` folder into the new folder, then run `npm install`, `npm run build` and `npm start`. Run `npm run setup` only if you want a new password.

## Admin

| Section | What it does |
| --- | --- |
| Overview | Lead, content and revenue figures from your own data |
| Leads/CRM | Contact messages and project briefs, plus leads you add. Click a name for the message and status |
| Projects/Content | Add, edit, feature, publish and delete projects |
| Blog CMS | Write, preview, schedule and publish posts; view counts |
| Automations | Edit case studies. "Run now" calls the webhook URL you set on an automation |
| Bookings & Billing | Confirm or cancel call requests; keep an invoice record |
| Media | All uploaded files. Uploads also work inside the project, blog, automation and settings forms |
| Site Settings | Title, tagline, email, theme default, availability, and your profile details |

The admin password needs at least 8 characters. Use a unique one.

## Before you launch

- Publish the blog posts you want live. The starter articles are drafts.
- For a CV button, upload your PDF under **Site Settings → Resume / CV**, then save the profile.
- Nothing is emailed by the site itself. Add n8n (or other) webhooks under **Webhooks** in the admin to send emails, calendar events and Discord alerts.

## Webhooks (n8n)

Admin → **Webhooks** holds as many slots as you like. Each has a trigger, a URL and an optional secret. Events: `booking.created`, `booking.updated`, `contact.created`, `brief.created`, `lead.updated`, `invoice.created`, `invoice.paid`, or `*` for all. Every call is a JSON POST: `{ "event": "...", "sentAt": "...", "booking": {...} }` (or `lead` / `invoice`). A booking carries `startsAt`, `endsAt` (UTC ISO) and `timeZone: "Asia/Kolkata"`, so a Google Calendar node can use them directly. Use **Send test** to try a slot; the last 40 deliveries are listed.

**Delivery.** A failed call is retried after 1, 5, 30, 120 and 360 minutes, then kept until you press **Retry failed**. Every call has a `deliveryId` (also the `x-webhook-id` header) that stays the same across retries, so a workflow can skip repeats. Redirects are not followed, so use the final URL. URLs must be `https://`; plain `http://` works only for local or private-network hosts.

**Verifying calls.** With a secret set, `x-webhook-signature` is `sha256=` plus the HMAC-SHA256 of `<x-webhook-timestamp>.<raw body>`. Reject old timestamps. The plain `x-webhook-secret` header is still sent for existing workflows.

Private admin fields (booking notes written by you, lead notes and value) are not sent. "Run now" uses the same signing and log, without retries.

Example workflows:
- **Consultation:** Webhook (`booking.created`) → Google Calendar "Create event" (start `{{$json.body.booking.startsAt}}`) → Send Email to `booking.email` → Discord message → HTTP Request back to the site to confirm.
- **Contact form:** Webhook (`contact.created`) → Send Email to the visitor → HTTP Request to `/api/hooks/inbound` to record the reply.

To write back, set `INBOUND_WEBHOOK_KEY` in `.env`, then POST to `/api/hooks/inbound` with `Authorization: Bearer <key>` and `{ "action": "lead.update" | "booking.update" | "invoice.update", "id": 12, "status": "Contacted", "note": "Replied by email" }`. A `note` is appended to the lead's notes (or the booking's private note), and on invoices to the notes printed on the PDF. A status change fires `booking.updated`, `lead.updated` or `invoice.paid`, so don't also send that email from the workflow that made the change.

Other actions: `booking.reminded`, `booking.followed` and `invoice.reminded` (with `id`); `bookings.upcoming` (optional `hours`), `bookings.finished`, `invoices.overdue` and `digest` (read only). Set `INBOUND_WEBHOOK_READ_KEY` for a key limited to the read actions.

**Spam protection.** Set `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` to require Cloudflare Turnstile on the booking, contact and project forms.

## Availability and invoices

- **Site Settings → Availability** blocks a date, one slot, or a weekday. Booked slots fill in on the booking page automatically and a clash is refused by the server. Slots are in IST.
- Every invoice has a private shareable link (`/invoice/<token>`) that returns a PDF. Anyone with the link can open it, so share it only with the client. Set your name and payment details under Site Settings → Profile; they print on the invoice.

## Media

Uploads are stored in a second SQLite database, `data/media.db`. Keep it on the same persistent disk and back it up with the main one. Large videos grow it quickly, so link long videos from YouTube or similar instead.

## Hosting

- Use a host with a **persistent disk** (VPS, Dokploy, Railway or Render with a volume). Serverless hosts such as Vercel or Netlify will lose the database.
- Set `DATABASE_PATH` to a file on that disk and back it up (stop the site first, or use SQLite's backup command, so the `-wal` file is not missed).
- Serve over HTTPS behind a reverse proxy that sets `X-Forwarded-Proto` and `X-Forwarded-For`.
- Run a single instance.

## Where things come from

The files in `src/content/` seed a **new** database only. After the first run, edit content in the admin. Service pages and legal pages are still edited in code.

## Connect Claude or ChatGPT (MCP)

The site exposes an MCP server at `https://YOUR-DOMAIN/mcp` using Cloudflare-style *code mode*: two tools,
`search` (find operations) and `execute` (run JavaScript that calls them with `await api.call(id, args)`).

- **Sign-in:** OAuth 2.1 with PKCE and dynamic client registration. The consent page at `/oauth/authorize`
  asks for the same admin email and password as `/admin`, and lets you choose **Read only** or **Read and write**
  per connection. Changing the admin password disconnects every client.
- **Claude web:** Settings → Connectors → Add custom connector → paste `https://YOUR-DOMAIN/mcp`.
- **ChatGPT web:** Settings → Connectors → Developer mode → add a server with the same URL (OAuth).
- **Sandbox:** model-written code runs in QuickJS (WebAssembly) in a separate Node process started with the
  permission model (no file writes, no child processes, empty environment) with 32 MB memory, 2 s CPU slices,
  40 calls and 30 s per run. No Dokploy feature is needed; it ships with the app (`mcp/runner.mjs`).
- **Deleting** is disabled unless `MCP_ALLOW_DELETE=1`.
- Known caveat: `quickjs-emscripten` 0.32.0 has an upstream memory-safety issue without a fixed release, and the
  Node permission model does not block network access. Keep connections read-only unless you need writes.
- Behind Dokploy, set `MCP_PUBLIC_URL=https://your-domain` if the connector reports a wrong redirect or resource URL.

## SEO, answer engines and AI search

- Every page has a real URL (`/projects/<slug>`, `/blog/<slug>`, …) rendered on the server with its own title,
  description, canonical link, Open Graph and X cards. Old `#/…` links redirect to the new addresses.
- `/sitemap.xml` (all published pages), `/robots.txt` (private areas blocked, AI crawlers named), `/og` (default share image),
  and a real 404 for unknown or unpublished pages. `/admin`, `/invoice/*`, `/oauth/*`, `/mcp` and `/api/*` send `noindex`.
- Structured data (JSON-LD): Person, WebSite, WebPage, BreadcrumbList, Service, CreativeWork, BlogPosting and FAQPage.
- Answers: the `/faq` page (edit `src/content/faq.ts`). GEO: `/llms.txt` and `/llms-full.txt` list the site for AI assistants.
- Set `SITE_URL` to your public address. After deploying, submit `/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
- Legal pages: Privacy, Terms, Cookies, Refund & Cancellation, Disclaimer. They are drafts written for this site;
  have a lawyer review them, and change the refund terms to match how you really work.
