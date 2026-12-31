# Receipts.online — Frontend

Angular 21 (standalone components, zoneless, signals) + Angular Material (M3 emerald theme) single-page app for **Receipts.online** — turn a paper receipt booklet into a branded digital link you can share on WhatsApp, email or by copying the link (SMS sharing is a Starter+ feature).

> Receipts.online is powered by **Async Solutions**.
> Backend repo: `receipts-backend`. Full product specification: `receipt-markdown.md` in the main workspace.

## Quick start

```bash
npm install
npm start          # http://localhost:4200 — proxies /api, /uploads, /assets, /og-default.png to http://localhost:5000
npm run build      # production build → dist/frontend/browser (served by the backend at http://localhost:5000)
```

The backend must be running (`receipts-backend`: `npm run dev`, port 5000). Demo login after seeding the backend: **08031234567** / **Password123!**.

## Scripts

| Script | Purpose |
|---|---|
| `npm start` | Dev server with API proxy (`proxy.conf.json`) |
| `npm run build` | Production build (initial bundle ~493 kB raw / ~127 kB transfer) |
| `npm run watch` | Development build in watch mode |

> Build note: `angular.json` production optimization sets `styles.inlineCritical = false`. Angular’s critical-CSS optimization otherwise rewrites the stylesheet link with an inline `onload` handler, which the backend’s strict Helmet CSP (`script-src-attr 'none'`) blocks — leaving the app unstyled. Keep this off (or relax CSP) if you change the build config.

## Routes

| Route | Screen |
|---|---|
| `/` | Landing page (prerendered) — hero, live branded invoice demo, screenshot gallery, pricing from API, FAQ, featured guides, footer links |
| `/pricing` | Public pricing page (prerendered) — billing toggle, 4 tier cards, comparison table, pricing FAQs |
| `/about` | Public About page (prerendered) — what Receipts.online does, who it is for, Async Solutions, contact/support |
| `/guides`, `/guides/:slug` | Guides hub + 8 prerendered cornerstone articles (answer-first TL;DR, tables, FAQs, related guides, Article/HowTo/FAQ schema) |
| `/auth` | Login / Register / OTP / Forgot / Reset (mode by query param) |
| `/privacy`, `/terms`, `/help` | Legal pages, FAQ + WhatsApp support |
| `/v/:slug` | Public customer view (no login, `noindex`, PDF/print, copy bank account, optional “Add signature” for download/print or save-to-receipt, WhatsApp chat, “I’ve sent payment”, 410/404 states) |
| `/settings/mirror` | Mirror Setup wizard — business details, logo & stamp (client-side compression ≤500KB, Starter and above or active Pro trial), 3 layout thumbnails, colours, bank details, saved items, live preview |
| `/dashboard` | Seller dashboard — stats, onboarding checklist, quota bar, search/filter/sort, invoice cards/table, share, record payment sheet, delete + Undo, link lifecycle |
| `/receipts` | **My receipts (buyer wallet)** — receipts & invoices sent to the signed-in user by *any* seller, matched by verified phone, verified email (with in-page email verification + pending-email prompt) or explicit “Save to my receipts”; summary tiles (receipts count, sellers, paid totals per currency), search, status chips, newest/oldest sort, 20-per-page Load more, skeletons/empty/error/no-results/offline states |
| `/receipts/:id` | Buyer receipt detail — full receipt renderer, Download PDF (server buyer PDF → on-device fallback), Print, Open shared link, Message seller, source note (matched by phone/email or saved), Remove manually saved receipts |
| `/invoices/new`, `/invoices/:id/edit` | Invoice editor — Bill/Receipt toggle, saved items/customers, line items, discount/VAT, amount in words, local + server draft autosave, live preview, “Preview what customer sees”, sticky Save / Save & Share |
| `/upgrade` | Free, Starter, Pro and Business plans, monthly/annual billing, Paystack checkout, verify, dev-only activation on localhost |
| `/settings/account` | Profile, **Digital signature settings (auto signature on by default, editable name/title/email/phone + visibility toggles + style + live preview)**, Large text toggle, change password, change phone via OTP, download data, delete account, logout |
| `**` | Friendly 404 |

## Structure

```text
frontend/
├── public/                 # logo.webp/.png, favicon.svg/32x32/png, apple-touch-icon.png, icons/, og/ (1200x630 cards), images/ (product screenshots), manifest.webmanifest
├── ngsw-config.json        # PWA service worker asset groups (navigation index: /index.csr.html)
├── src/main.server.ts, src/app/app.config.server.ts, src/app/app.routes.server.ts  # Angular SSG/prerender setup
├── proxy.conf.json         # Dev proxy: /api, /uploads, /assets, /og-default.png → :5000
├── angular.json
└── src/app/
    ├── core/               # auth, invoice, business, plan, draft, print, pdf, toast, seo services; seo-content (FAQ/pricing/JSON-LD); money/words/phone/date/share utils; guards; interceptor; constants; models
    ├── shared/             # invoice-renderer (classic-booklet, modern-corporate, thermal-pos), ui-icon, share-modal (WhatsApp-first; SMS = Starter+), record-payment-sheet, status-badge, confirm-dialog, empty-state, bottom-nav, help-widget
    └── features/           # landing, pricing, about, guides (hub + article + guides.meta/data), buyer-receipts (My receipts + detail), auth, mirror-setup, dashboard, invoice-editor, public-view, upgrade, account, help, legal, not-found, print
```

## SEO & prerendering (SSG)

- **SSG:** `angular.json` build uses `"server": "src/main.server.ts"`, `"outputMode": "static"` with `@angular/ssr` (`app.config.server.ts` + `app.routes.server.ts`). Public routes are prerendered at build time (15 routes: `/`, `/pricing`, `/about`, `/guides`, `/guides/:slug` × 8, `/help`, `/privacy`, `/terms`) into `dist/frontend/browser/<route>/index.html`; the SPA fallback shell is `dist/frontend/browser/index.csr.html`. The app hydrates via `provideClientHydration(withEventReplay())`; `ngsw-config.json` uses `/index.csr.html` as the service-worker navigation index. SSR guards: `PlanService.loadPricing()` skips HTTP on the server (pages render `FALLBACK_TIERS`), service worker registration is browser-only, `NetworkService`/`AttributionService` already guard `window`/`localStorage`.
- **Head management:** `core/seo.service.ts` (`SeoService.applyFromRoute` on `NavigationEnd`) sets title, description, robots, canonical (`https://receipts.online/...`), Open Graph, Twitter card, article times and one `#seo-jsonld` graph per route. Route `data.seo`/`resolve.seo` come from `core/seo-content.ts` (`homeSeo`, `pricingSeo`, `aboutSeo`, `helpSeo`, `privacySeo`, `termsSeo`, `authSeo`, `privateSeo`, `notFoundSeo`) and `features/guides/guides.data.ts` (`guideSeo` — lazy-loaded via async resolver so full guide content stays out of the initial bundle). Private routes + `/v/:slug` use `noindex, nofollow`; `landing.ts` refreshes the home JSON-LD with live pricing when it loads in the browser.
- **JSON-LD:** Organization, WebSite, SoftwareApplication (+ NGN Offers monthly/annual, screenshots, featureList), FAQPage, BreadcrumbList, Article, HowTo, AboutPage, CollectionPage/ItemList, WebPage — validated shapes on every public page.
- **Static SEO assets:** `public/og/*.png` (1200×630 branded cards for home, pricing, about, guides, help, legal and each guide), `public/images/*.webp` (900×640 real product screenshots: sample-receipt, invoice-editor, dashboard — used on the landing gallery, manifest screenshots and schema), `public/logo.webp`, `public/favicon.svg`, `public/favicon-32x32.png`, enriched `manifest.webmanifest` (screenshots, shortcuts, categories), `src/index.html` default head (canonical, robots, OG/Twitter, noscript fallback, `lang="en-NG"`). `public/robots.txt` was removed — the backend serves dynamic `robots.txt`/`sitemap.xml`/`llms.txt`.
- **Content data:** light metadata lives in `features/guides/guides.meta.ts` (`GUIDE_META`, `guidesHubSeo`, `formatGuideDate`) for the hub/landing/route resolution; full articles live in `features/guides/guides.data.ts` (lazy chunk for `/guides/:slug`). Keep metadata in the two files in sync when adding a guide (and add its slug to `app.routes.server.ts` prerender params + an OG image).

## Social sharing (WhatsApp-first)

- **Meta tags & cards:** `SeoService` emits complete Open Graph + Twitter tags on every public page, including `og:image:secure_url` and `article:section`/`article:author`/published/modified on guides (`TWITTER_SITE`, `TWITTER_CREATOR`, `FB_APP_ID` constants in `core/seo.service.ts` stay empty until profiles exist). 1200×630 OG cards live in `public/og/` (WhatsApp-safe margins, brand lockup, ~80–100 KB).
- **`app-share-bar`** (`shared/share-bar`): WhatsApp primary button + X, Facebook, LinkedIn, Telegram, Email, Copy link and More… (native share sheet, falls back to copy). Platform links carry UTM parameters (`withUtm` in `core/share.utils.ts`). Placed on guide articles, `/pricing`, `/about` and the landing “Know a business that needs this?” section.
- **Share modal** (`shared/share-modal`): WhatsApp-first — bold WhatsApp-formatted message with the link on its own line, fallback to WhatsApp's chat picker (`wa.me/?text=…`) when no phone is saved or via “Choose another WhatsApp chat”, live WhatsApp preview card (`/og/invoice/:slug.png` thumbnail + title/description/domain), **Share receipt as image** (Web Share files, download + caption fallback), Copy message de-duplicates the link (`messageWithLink`), readable reminder due dates (`formatDateReadable`), native share passes title + composed message once. Production share links use canonical `https://receipts.online` (`appLink` in `share-messages.ts`; localhost keeps its origin for dev). `proxy.conf.json` proxies `/og` for `ng serve`.
- **Public receipt (`/v/:slug`)**: “Share receipt” action (Web Share → WhatsApp fallback), updated privacy copy, optimized `logo.webp`.

## Buyer wallet (“My receipts”)

- **One account, two roles:** any signed-in account keeps all seller features (Dashboard, `/invoices/new`, business profile, trial/plans) **and** gets `/receipts` (“My receipts”) for receipts issued to it by other sellers — no separate account type.
- `core/buyer.service.ts` wraps `/api/v1/buyer/*` (`summary`, `list`, `get`, `downloadPdf`, `lookup`, `save`, `unsave`); `features/buyer-receipts/buyer-receipts.ts` is the wallet page and `buyer-receipt-detail.ts` the buyer-safe receipt viewer (reuses `InvoiceRendererComponent`, `PrintService`, `PdfService`).
- Navigation: desktop top nav (`Dashboard · My Receipts · New Invoice · Help · Account`) and mobile bottom nav (`Home · Receipts · New · Help · Account`).
- **Public receipt `/v/:slug`:** when signed in, `BuyerService.lookup(slug)` drives `Save to my receipts` / `In My receipts` / `Your invoice — open dashboard`; logged-out visitors see a “Log in to keep this receipt in My receipts” link with `returnUrl`.
- **Account settings:** email field shows `Not verified` / `Verified ✓`, with “Verify email” → 6-digit code box (dev OTP shown in non-production); changing the email resets verification server-side and in the UI. Verified email lets email-matched receipts appear automatically in My receipts.
- `AuthService` adds `requestEmailVerification()` / `verifyEmail(code)`; `User.emailVerified` is in `core/models.ts`.

## Key behaviours

- **Auth:** phone-first registration + OTP (dev OTP shown on screen when SMS isn’t configured), login by phone/email + password, OTP login, forgot/reset password. `/auth` subscribes to `queryParamMap` so switching between `?mode=login` and `?mode=register` (top-bar links, in-page links, browser back/forward) always updates the visible form and mirrors the active login/register mode back into the URL; other steps (OTP/forgot/reset) clear the `mode` param so the top-bar links can return the user to login or register. Guards await session bootstrap; the interceptor attaches the Bearer token and refreshes expired sessions once (queued retry). Tokens live in `localStorage` under `ro_tokens`.
- **Drafts:** local autosave (`ro_draft_<key>`) + debounced server drafts; reopening offers “Restore draft / Start fresh”; finalizing clears the draft and is idempotent via `draftKey`/`clientRequestId`.
- **Sharing:** editable prefilled WhatsApp message, native Web Share when available, Email via backend, Copy link/message; **SMS is Starter and above** (Free users see an upgrade message). Free pricing copy: “Share by WhatsApp, email or link”; Starter adds SMS sharing, automatic reminders and “Your custom logo, stamp or signature image”; Pro adds unlimited invoices, no footer, priority support and 100 reminder SMS a month.
- **Branding:** logo (`logo.png` trimmed wordmark) in the top bar, landing footer, auth card and public view; logo-derived favicon/apple-touch-icon/PWA icons; landing footer states **“Receipts.online is powered by Async Solutions”**.
- **Digital signatures (all tiers):** every receipt shows an automatic owner signature on the Manager's Sign column — script name + title · business name + email · phone + “Digitally signed on {date} WAT · Ref: DS-XXXXXXXX”. Details default from the owner's filled-in profile and are editable in **Account → Digital signature** (signature name, title, email/phone with show/hide toggles, 3 styles with live preview; users with an uploaded stamp/signature image choose whether it appears above the typed signature or replaces it). Previews in editor/mirror-setup show the auto signature. On the public view, customers can optionally “Add signature” for their downloaded/printed copy only (default, never stored) or tick “Save to this receipt” to persist it (`CS-XXXXXXXX` ref). The signature rule sits above the `Customer's Sign` / `Manager's Sign` label, so the signature is visually separated from who signed.
- **Products & services:** billing is description + quantity (decimals allowed for hours/days) + unit price, so service providers bill exactly like product sellers. Mirror Setup presets include service businesses (Services & Consulting, Repairs & Technical, Salon & Beauty, Home & Trade Services) with service items and footer notes; labels use “Frequently billed items & services”.
- **Payment status is derived, never picked manually:** the editor only asks Bill (Invoice → starts “Not paid yet”) or Receipt (→ “Paid ✓” immediately). Recording a payment from the dashboard (`Record payment` → full or partial) or the public-view “I've sent payment” flow (owner confirms by recording) moves status to Partly paid / Paid ✓; full payment converts the invoice into an official receipt (`RCT-xxxx`); undoing a payment reverses it. Hints in the editor and above the dashboard filter chips explain this.
- **Signature vs uploaded stamp — toggle:** `signatureConfig.enabled` (checkbox “Use automatic digital signature on my invoices & receipts”) switches between the typed digital signature (ON, default) and the uploaded stamp/signature image (OFF, blank if none) — never both. Renderer: `signature()` is null when disabled → the legacy branch shows the stamp image; otherwise `ownerSigTpl` renders the typed script + caption. Uploading a stamp automatically saves `enabled: false` (and removing it saves `enabled: true`); toggling + saving updates existing invoices via the backend snapshot sync. Account preview/badge/banner reflect the current mode (typed preview / image preview / blank note). `imagePlacement` remains in stored data for compatibility only.
- **Dialog scrolling:** `InvoicePreviewDialogComponent`, `CustomerPreviewDialogComponent` and share modal open with `maxHeight: '92vh'`; preview panels use `overflow-y: auto`, so long receipts/payments never get cut off.
- **Public view lite mode is opt-in** (`?lite=1` or button); slow/Data-Saver shows an offer banner instead of hiding branding automatically.
- **Referral footer & attribution:** the public receipt view shows a "Powered by Receipts.online — create your own free invoice & receipt links like this →" card linking to `/?ref=<slug>` whenever `business.showFooter !== false` (hidden for Pro/Business/trial, web only — never printed/PDF); the private-link note always stays. `AttributionService` (`core/attribution.service.ts`) captures first-touch `?ref=`, `utm_*`, landing path and external referrer (30 days, `localStorage` key `ro_attribution`), attaches it as `attribution` on register, and POSTs one anonymous visit (`POST /api/v1/public/visits`, random `ro_vid` used only for per-day dedupe; skipped when signed in or Do Not Track is on) whenever a new attribution is captured — so the admin console shows visits → signups conversion per receipt referrer, campaign code and UTM source.
- **Resilient media picker & sessions:** image compression loads picked files through `FileReader` data URLs (no `blob:` requirement); a 401 `UNAUTHORIZED` (stale token) clears the session and redirects to `/auth?returnUrl=…`.
- **Eye-friendly palette:** low-glare sage-paper theme — page background `#E9EEEA`, cards `#F6F9F6`, secondary surfaces `#EEF3EF`, fields `#FBFCFB`, borders `#D6DED8`, soft charcoal ink `#1F2933`, brand ink `#006B42`; Material M3 surface tokens overridden to match so dialogs/bottom sheets/inputs are never glaring white. Pure white `#FFFFFF` is kept only for the invoice document paper/PDF/print output. All component colours are CSS custom properties (`--bg`, `--card`, `--ink`, `--border`, semantic `--danger/--amber/--info/--success`, badge tokens, etc.) declared in `src/styles.scss`.
- **Opt-in dark theme (customer app):** light remains the default for everyone (the OS `prefers-color-scheme` is ignored). Logged-in users can switch to dark in **Account → Appearance** (`ThemeService`, `core/theme.service.ts`); the choice persists per device in `localStorage` (`ro_theme`), syncs across tabs via `storage`, and updates `<html data-theme="dark">`, `color-scheme`, and the `theme-color` meta (`#08120e`). `public/theme-init.js` (external same-origin, CSP-safe, precached by the service worker) applies the saved theme before first paint so dark users never see a light flash. The dark palette mirrors the admin console (deep emerald-charcoal surfaces, mint accents); invoice paper stays white in both themes.
- **Custom branding (Starter and above):** on Starter, Pro and Business (or during the 14-day Pro trial), Mirror Setup → Logo & stamp lets the user upload **both** a custom logo (receipt header) and a custom stamp/signature image (signature area); both render in previews, public view and PDF/print (frozen in the invoice snapshot). Gating uses `AuthService.canCustomBrand` (`entitlements.features.customBranding`), not `isPro` (which stays Pro/Business-only for no-footer & priority support). On Free both cards show a STARTER+ badge, a permission-denied card + Upgrade CTA, and receipts use the monogram initials + automatic “PAID — business name” stamp.
- **Money:** integer minor units everywhere; client totals are preview-only (server recomputes). Amount in words supports NGN/USD/GBP/EUR/GHS/KES incl. kobo/cents.
- **Print/PDF:** off-screen print host (`PrintService`) + `html2canvas-pro` + `jspdf` (A4 multi-page or single tall 80mm thermal page); print stylesheet hides everything except `#print-area`.
- **PWA/offline & app analytics:** installable manifest + service worker (“New version available — Refresh” prompt, offline banner, prefetched app shell/logo/icons, lazy splash/screenshots/marketing images), visible **Download app** CTAs (topbar, mobile install banner, landing hero/band, Account card), native Chromium install prompt captured early by `public/install-prompt.js`, platform-aware install guides (Android, iPhone/iPad Add to Home Screen, macOS Safari Add to Dock, desktop Chrome/Edge), standalone-mode detection (`html.pwa-standalone`), large-text accessibility mode, mobile bottom nav, 48px tap targets. The install experience reports anonymous device-level events (`download_click`, `guide_open`, `prompt_accepted`, `prompt_dismissed`, `installed`, `standalone_launch`) to `POST /api/v1/public/app-events` for the admin **App installs** screen. No IP/UA is stored; `ro_device_id` in localStorage is only for dedupe/unique-device counts.

## States & resilience (every page)

Shared components (`shared/`): `app-skeleton` (shape-based loading, no spinners), `app-error-state` (what / whose fault / how to fix + retry) with `describeError()` in `core/http.utils.ts`, `app-empty-state` (why + next step), `app-permission-denied` (why locked, what still works, upgrade/back), `app-success-state` (confirm → reassure → what happens next), `app-search-empty` (typo suggestions + next search), `app-ui-icon` (crisp inline SVG icons, 24px grid, `currentColor` — used for Account page section headings, banners and action buttons instead of OS-dependent emoji), plus `ToastService.successNext()`. Account page banners wrap their inline text in a single `<span>` so the global flex `.banner` lays mixed text/links out as normal flowing text.

Core services:
- **`NetworkService`** — real online/offline (events + `/health` ping), slow-connection detection (latency > 4 s, `navigator.connection.effectiveType`, `saveData`), cached-response timestamp, `connection` signal (`online | slow | offline`).
- **`CacheService`** — per-user offline cache of successful GET responses (localStorage, 250 kB cap, cleared on logout/account switch).
- **`authInterceptor`** — attaches Bearer token; adds a stable `Idempotency-Key` header to identical authenticated writes within a 2-minute window (so a double-tap or network retry replays the first result instead of charging/creating twice); single-flight refresh on `TOKEN_EXPIRED`; proactive refresh 60 s before expiry; 401 → graceful `expireSession()`; 25 s timeout (60 s for media uploads); one retry for transient GET failures; offline fallback that keeps cached content on screen. `extractApiError`/`describeError` understand the backend's `{ error: { code, message, fix, requestId, meta } }` envelope, `Retry-After`, `QUERY_TIMEOUT`, `IDEMPOTENCY_*`, and `PAYMENT_PROVIDER_*` codes; list APIs accept additive `cursor` pagination and expose `meta.search.suggestions`.
- **Session expiry** — `AuthService.registerBeforeSignOut()` lets the invoice editor, mirror setup and account signature form flush their work synchronously before sign-out; login page shows “Your session expired — we saved your work on this device…”, then returns to `returnUrl`. Explicit logout / switching account wipes drafts + cache (shared-device safety). Multi-tab logout is synced via the `storage` event.
- **Slow network** — upload progress bar (logo/stamp), staged PDF progress text, public-view “still loading” hint after 6 s with retry, slow-connection banner, public-view **lite mode** (auto on Data Saver, manual via button or `?lite=1`) that skips logo/stamp/watermark.
- **Typo-tolerant search** — dashboard empty search calls `GET /api/v1/invoices/suggestions?q=` and shows “Did you mean …?” chips; otherwise suggests searching by name, invoice number or phone.
- **Chunk-load recovery** — after a new deploy, a failed lazy route reloads once (`withNavigationErrorHandler`).
- **Performance** — budgets tightened (initial warn 600 kB / error 800 kB; actual ~517 kB raw / ~134 kB transfer), `preconnect`/`dns-prefetch` to `res.cloudinary.com`, service-worker `dataGroups` caching Cloudinary images, hashed assets served immutable (`index.html` and `/v/:slug` no-cache/no-store via backend).
- **Removed dead code** — `core/number-to-words.pipe.ts`, `core/share-helpers.ts`, unused `public/logo.jpg`, unused `.spinner` CSS.

## Known notes

- PDF/print output should be spot-checked on real Android/WhatsApp WebView and iOS Safari.
- Tailwind CSS is intentionally not used (Angular Material M3 + SCSS), and no external font/icon CDNs are required.
