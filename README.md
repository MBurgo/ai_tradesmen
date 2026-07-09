# Tradie AI — templatised AI websites for Australian tradesmen

A prototype of a **plug-and-play website + AI front desk** for Aussie tradies.
One codebase serves many businesses: everything a tradie needs — brand,
services, service area, trust signals, and the AI receptionist's knowledge — is
**config, not code**.

The wedge isn't "a website". It's an **always-on front desk** that captures and
books the jobs a tradie misses while they're on the tools.

---

## What's in the box (prototype)

- **A polished, mobile-first marketing site** rendered entirely from a tenant
  config — hero, services, service area, reviews, trust bar, click-to-call, and
  a sticky mobile call bar.
- **An AI enquiry widget** (bottom-right) that acts as the business's
  receptionist: greets, qualifies the job, triages emergencies, checks the
  service area, and "books" the lead.
- **Graceful demo mode**: with no API key it runs a scripted capture flow so the
  site is fully clickable. Add a key and it's powered by live Claude.

## The template idea, in three files

| File | Role |
| --- | --- |
| `src/lib/tenants/types.ts` | The shape of a tradie's whole business as data. |
| `src/lib/tenants/platypus-plumbing.ts` | The demo tenant (a Melbourne plumber). |
| `src/lib/ai/systemPrompt.ts` | Turns that config into the AI receptionist. |

Everything the user sees — page and receptionist — is derived from the tenant
config. **Add a tradie → add a config. Add a trade → add a config with
different services + qualifying questions.** The app never changes.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: add ANTHROPIC_API_KEY for live AI
npm run dev                  # http://localhost:3000
```

Environment variables (see `.env.example`):

- `ANTHROPIC_API_KEY` — powers the live AI receptionist. Omit for demo mode.
- `AI_MODEL` — defaults to `claude-sonnet-5`.
- `TENANT_ID` — which tradie this deployment serves (`platypus-plumbing`).

## Add a new tradie (or trade)

1. Copy `src/lib/tenants/platypus-plumbing.ts` to a new file.
2. Fill in their details — brand colours, services, suburbs, hours, and the
   `ai` block (persona, qualifying questions, emergency keywords, out-of-scope).
3. Register it in `src/lib/tenants/index.ts`.
4. Set `TENANT_ID` for that deployment (in production, resolve by domain).

## Where this goes next

This prototype covers **Layer 1 (the site)** and the front of **Layer 2 (the AI
front desk)**. The roadmap toward a real service:

- **Booking** into a real calendar (Google/Microsoft) with live availability.
- **Missed-call text-back** via Twilio — the highest-value channel for tradies.
- **Back office**: quoting, GST-aware tax invoices (ABN), payment links,
  automated review requests.
- **Onboarding wizard** that scrapes a Google Business Profile to pre-fill a
  tenant config in minutes — the plug-and-play magic moment.
- **Multi-tenant data + auth** with per-tenant isolation; tenant resolved by
  incoming domain.
- Optional **ServiceM8 integration** to ride the incumbent tradies already use.

> Prototype only — the demo tenant, reviews, ABN and licence numbers are
> fictional.
