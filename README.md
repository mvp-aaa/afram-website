# Afram Website

The public marketing site for [Afram](https://afram.co) — a blockchain-verified real estate
marketplace connecting members, vendors, and financiers in Ghana.

Built with [Next.js](https://nextjs.org) (App Router), [Tailwind CSS v4](https://tailwindcss.com),
and TypeScript.

## Getting started

```bash
yarn install
yarn dev
```

Open [http://localhost:3000](http://localhost:3000) to see the result.

## Environment variables

Create a `.env.local` file in the project root. All variables are optional — the site builds and
runs without any of them — but Sanity-backed content (Insights articles) stays empty until the
Sanity variables are set.

| Variable                            | Required | Default                                    | Description                                                                                        |
| ----------------------------------- | -------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`              | No       | `http://localhost:3000`                    | Canonical site URL, used for SEO metadata, sitemap, and robots. Set to `https://afram.co` in prod. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`     | No\*     | —                                          | Sanity project ID. Without it, article pages render empty (a placeholder keeps the build passing). |
| `NEXT_PUBLIC_SANITY_DATASET`        | No       | `production`                               | Sanity dataset name.                                                                               |
| `NEXT_PUBLIC_SANITY_STUDIO_URL`     | No       | `http://localhost:5173/dashboard/cms`      | URL of the Sanity Studio (hosted in afram-dashboard), used by Visual Editing overlay links.        |
| `NEXT_PUBLIC_SANITY_API_READ_TOKEN` | No\*     | —                                          | Server-only viewer token for draft mode / live preview. Never expose to the client.                |
| `GRAPHQL_API_URL`                   | No       | `https://afram-core-staging.fly.dev/graph` | GraphQL endpoint for property listings (afram-core). Point at production when deploying.           |
| `NEXT_PUBLIC_GTM_ID`                | No       | —                                          | Google Tag Manager container id (`GTM-XXXXXXX`). Unset, no GTM loads. Build-time: see below.       |

\* Required for CMS-driven content and draft previews to work.

Example `.env.local`:

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SANITY_PROJECT_ID=your-project-id
NEXT_PUBLIC_SANITY_DATASET=production
NEXT_PUBLIC_SANITY_STUDIO_URL=http://localhost:5173/dashboard/cms
NEXT_PUBLIC_SANITY_API_READ_TOKEN=your-viewer-token
GRAPHQL_API_URL=https://afram-core-staging.fly.dev/graph
# NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX
```

## Scripts

| Command          | Description                                     |
| ---------------- | ----------------------------------------------- |
| `yarn dev`       | Start the local dev server                      |
| `yarn build`     | Build the production app                        |
| `yarn start`     | Serve the production build locally              |
| `yarn lint`      | Lint with ESLint (Next.js config)               |
| `yarn format`    | Format with Prettier                            |
| `yarn typecheck` | Type-check with `tsc --noEmit`                  |
| `yarn test`      | Run unit tests (Vitest)                         |
| `yarn test:e2e`  | Run end-to-end tests (Playwright)               |
| `yarn preview`   | Build and preview the Cloudflare Worker locally |
| `yarn deploy`    | Build and deploy to Cloudflare Workers          |

## Deploying to Cloudflare

The site runs on Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare). Plain
`wrangler deploy` is not enough on its own — `opennextjs-cloudflare build` first transforms the
Next.js output into a Worker at `.open-next/worker.js`, which is what `wrangler.jsonc` points at.

In the Cloudflare dashboard (Workers &rarr; afram-website &rarr; Settings &rarr; Build):

| Setting        | Value                              |
| -------------- | ---------------------------------- |
| Build command  | `yarn opennextjs-cloudflare build` |
| Deploy command | `yarn wrangler deploy`             |

Locally:

```bash
yarn preview   # build and run the Worker locally in workerd
yarn deploy    # build and deploy to Cloudflare
```

Set the environment variables above as Worker vars/secrets too — `.env` and `.env.local` are not
read in production.

### Google Tag Manager

Set `NEXT_PUBLIC_GTM_ID` to the container id to load GTM on every page. Next inlines `NEXT_PUBLIC_*`
values at build time, so in Cloudflare set it under Workers &rarr; afram-website &rarr; Settings
&rarr; Build &rarr; **Variables and secrets** (build variables), then redeploy. A runtime Worker var
alone is not enough. Leave it unset for local development and previews.

Tags respect the cookie banner through Google Consent Mode v2 (`src/lib/gtm.ts`): every consent
type defaults to denied, a saved choice is applied before the container loads, and a new choice is
sent with `gtag("consent", "update", …)`. Banner categories map to Google's types: Analytics &rarr;
`analytics_storage`; Advertising &rarr; `ad_storage`, `ad_user_data`, `ad_personalization`;
Functional &rarr; `functionality_storage`, `personalization_storage`. In GTM, configure tags to
require the matching consent (or rely on Google tags' built-in consent checks).

### Analytics events

Besides page views, the site pushes these events to the GTM `dataLayer`. They are defined in one
place, `src/lib/analytics/events.ts`, and sent with `track()` (`src/lib/analytics/track.ts`).
Without `NEXT_PUBLIC_GTM_ID`, nothing is sent. Events never carry personal data.

| Event                    | When                                                  | Fields                                  |
| ------------------------ | ----------------------------------------------------- | --------------------------------------- |
| `virtual_page_view`      | A page: first load and each in-app navigation         | `page_path`, `page_location`            |
| `request_access_open`    | The Request access dialog opens                       | `role`                                  |
| `request_access_submit`  | The API accepts a Request access form                 | `role`                                  |
| `contact_form_submit`    | The contact / callback form is sent                   | `topic` (the dropdown choice)           |
| `support_request_submit` | A help request is filed                               | —                                       |
| `support_request_track`  | A visitor looks up a help request                     | `result`: `found`, `not_found`, `error` |
| `contact_click`          | A phone, WhatsApp or email link is clicked (any page) | `method`: `phone`, `whatsapp`, `email`  |
| `property_share`         | Share on a property page                              | `method`: `share_sheet`, `copy_link`    |
| `verify_title_open`      | "Verify a title" opens from the nav                   | —                                       |

**Adding or removing an event.** Add it to `events.ts` and call `track()` where it happens. To remove
one, delete it from `events.ts` and the build fails at any call left behind. Update this table either
way (a unit test checks every event is listed here).

**In GTM**, one setup forwards every event to GA4, so new events need no container change:

- Trigger: _Custom Event_, event name matches the regex
  `^(request_access|contact|support_request|property|verify_title)_.*`, with "Use regex matching" on.
- Tag: _Google Analytics: GA4 Event_. Set the event name to `{{Event}}`, and add the fields above
  (`role`, `topic`, `result`, `method`) as event parameters, from _Data Layer Variables_ of the same
  name.

**Page views.** Next changes pages without reloading, so GTM only ever sees the first one by
itself. `virtual_page_view` is sent for every page instead; query-string changes (filters on
`/properties`) don't count. It is deliberately outside the regex above. Send it to GA4 as
`page_view` with its own _Custom Event_ trigger (`virtual_page_view`) and GA4 event tag, passing
`page_location` and `page_path`. So the first page isn't counted twice, the Google tag that fires
for this site must not send its own page view on load, and enhanced measurement's _Page changes
based on browser history events_ must be off for its data stream. The GTM bootstrap runs first in
`<head>`, so the consent defaults and the `dataLayer` are in place before any event.

> The container `GTM-TCNHN58H` is also loaded by afram-web, which reports to the same GA4 property.
> Scope this site's tags to its hostname (or give the site its own container), or those settings
> change the app's page views too.

A removed event simply stops arriving. Its trigger never fires, and past data stays in GA4. Mark
`request_access_submit` and `contact_form_submit` as key events (conversions) in GA4 if wanted.

### Caching and live CMS updates

Three overrides in `open-next.config.ts` work together; OpenNext's defaults are all no-ops that
fail in different ways:

| Override                | Why                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `incrementalCache` (KV) | Writable, so a revalidated page persists. The default caches nothing and exhausts Worker CPU (error 1102). |
| `tagCache` (D1)         | Makes `revalidateTag` take effect, so SanityLive updates land. The default `writeTags()` is a no-op.       |
| `queue: "direct"`       | The default `"dummy"` queue throws `FatalError` the moment a page goes stale, returning 500s.              |

**One-time setup.** Both bindings must exist _before_ deploying — the deploy-time populate step
fails hard if `wrangler.jsonc` names a binding that does not exist:

```bash
yarn wrangler login
yarn wrangler kv namespace create NEXT_INC_CACHE_KV
yarn wrangler d1 create afram-website-tag-cache
```

Paste the returned ids into `wrangler.jsonc`, replacing `REPLACE_WITH_KV_NAMESPACE_ID` and
`REPLACE_WITH_D1_DATABASE_ID`. The D1 `revalidations` table is created automatically on deploy.

Also set `NEXT_PUBLIC_SANITY_API_READ_TOKEN` as a Worker secret (Settings → Variables and secrets) — without it
`src/sanity/lib/live.ts` logs a warning and live content updates do not work.

**Insights pages are dynamic.** `/insights` and `/insights/[slug]` render per request via
`getArticlesFresh` / `findArticleBySlug`, which read through the plain Sanity client with
`cache: "no-store"`. This is deliberate: `sanityFetch` stores responses in Next's Data Cache for a
year, invalidated only by tag revalidation, so newly published articles never appeared on reload.
Costs roughly one 200ms Sanity round trip per request.

The home page and sitemap keep using the cached `getAllArticles` — the home page also renders every
property listing, and making it dynamic is what exhausted the Worker CPU limit before. Featured
articles there refresh on deploy or tag revalidation, not on reload.

**Yarn 4 is required.** OpenNext only treats yarn `>= 4.0.0` as modern; on yarn 3 it injects a `--`
passthrough that Yarn Berry swallows, so `wrangler kv bulk put` receives no `--binding` flag and the
deploy fails with `No KV namespace with binding "undefined"`.

## Project structure

```
src/
  app/          File-based routes (App Router), root layout, sitemap/robots
  components/   Shared UI and layout components
  config/       Site metadata, navigation, env validation
  features/     Feature-scoped code (landing sections, persona content)
  lib/          Framework-agnostic helpers (formatting, SEO, cn)
  types/        Shared TypeScript types
```

Property listings and article content in `src/features/landing/data/` are static seed data —
swap in a real data source (e.g. a GraphQL API with generated types) when ready.
