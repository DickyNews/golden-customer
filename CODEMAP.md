# Golden Customer — Structure Map

## Project boundary

This repository is the public Golden Customer website and its Cloudflare Pages support layer. Golden Admin and the server-side ULTIMATE engine are separate systems and must not be moved into this repository.

## Public entry point

- `index.html` is the page composition root.
- It owns the document metadata, public page structure, customer runtime, and modal markup.
- Stable DOM IDs are contracts with the JavaScript runtime. Do not rename or remove them without tracing all references.

## Page structure

The primary page sections appear in this order:

| Order | Section | Stable selector |
|---|---|---|
| 1 | Brand hero and social links | `.hero` |
| 2 | Processing notice | `.method-flow-attention` |
| 3 | Three-step processing flow | `#method-flow` |
| 4 | Bitrate reference | `#bitrate-ideal` |
| 5 | Upload and engine selection | `#uploadSection` |
| 6 | Customer account and subscription status | `#subscriptionPanel` |
| 7 | VIP package catalog | `#vip-packages` |
| 8 | Payment options | `#payment-options` |
| 9 | Job history | `#job-history` |
| 10 | TikTok Analytics | `#tiktok-analytics` |
| Global | Modal and live job progress | `#modal` |

The page loader is outside the main content wrapper. The modal is global UI after the main page content.

### Structural notes from the HTML audit

- The processing notice (`.method-flow-attention`) is a standalone content block under the main content wrapper, not a `<section>` element. Keep this distinction unless a deliberate semantic/layout change is requested.
- The page currently has 10 numbered section regions, plus the standalone processing notice and global runtime UI.
- Section 5 (`#uploadSection`) contains the upload controls, engine selection, free-inject area, wallet/payment summary and claim-key UI. These are intentionally co-located in the customer workflow; do not split or reorder them without tracing the core runtime dependencies.
- Section 6 (`#subscriptionPanel`) owns customer account and subscription status. Section 7 (`#vip-packages`) is the public package catalog. Section 8 (`#payment-options`) is payment presentation; Section 9 (`#job-history`) is initially hidden and shown by runtime state.
- Section 10 (`#tiktok-analytics`) owns the analytics checker and its result fields.
- The audit found 100 statically declared DOM IDs and no duplicate IDs (stylesheet block IDs are not counted as DOM IDs). There are no inline HTML event-handler attributes in the current document.
- Three IDs that appear in runtime lookups (`goToSubscription`, `freeTopupLink`, `downloadResult`) are created dynamically by the core runtime when needed. They are not missing static markup and must not be added as duplicate permanent elements.
- The document has no static `<form>` elements; customer actions are wired through the existing runtime and controls. Do not introduce form wrappers without reviewing submit behavior and event handling.


## CSS organization

### `assets/css/customer-head.css` and `assets/css/modules/`

- `customer-head.css` is the ordered CSS entry point and imports the modules below in cascade order.
- `01-foundation.css`: original base/reset/global style block.
- `02-account-processing.css`: wallet, subscription, attention notice, processing flow and engine controls.
- `03-layout-sections.css`: global layout, hero spacing, analytics, job history and VIP layout.
- `04-brand-theme.css`: brand theme, social links, VIP and processing button styling.
- `05-processing-flow.css`: processing flow refinements and overflow corrections.
- `06-upload-theme.css`: upload panel, engine controls and upload layout.
- `07-account-hero-analytics.css`: account panel, active subscription, hero and analytics refinements.
- `08-runtime-ui.css`: loader, live progress and video preflight UI.
- All 53 original head CSS blocks are retained in their original order; declarations and selector text are not rewritten.
- Each original block retains its source comment with original style ID and `index.html` line reference.

### Inline body styles

There are 32 style blocks inside `<body>`. They remain in their original positions because several are interleaved with page markup and JavaScript. Their position is part of the current cascade order.

Do not move all body styles into the head or append them to the global stylesheet without first checking the intervening script behavior and the rendered result.

### Safe CSS editing

1. Search for the relevant component selector in `assets/css/customer-head.css` and the inline body style blocks.
2. Check later overrides before changing a declaration.
3. Prefer editing the existing component rule over adding another patch.
4. Preserve the source order until overlapping selectors have been audited.
5. Do not consolidate duplicate selectors solely because their text looks similar; specificity, media queries and `!important` can change the result.

## JavaScript organization

The core customer runtime is stored in `assets/js/00-core-customer-runtime.js`. Its API, auth, wallet, upload, job lifecycle, progress, download and refund paths remain together because they share state and call dependencies. TikTok Analytics is separated into `assets/js/11-tiktok-analytics.js` at its original execution point because it uses its own DOM elements and public analytics endpoint without depending on the core workflow state. The ten presentation scripts remain separate. All 12 external scripts retain their original relative order and classic blocking behavior.

| Script / file | Responsibility |
|---|---|
| `GOLDEN_CUSTOMER_CANONICAL_REDIRECT` | Redirects the legacy GitHub Pages URL to the canonical public site |
| `assets/js/00-core-customer-runtime.js` | Core customer web contract: API calls, authentication/session, upload, job lifecycle, wallet and download |\n| `assets/js/11-tiktok-analytics.js` | Independent TikTok metadata analytics request, result mapping and checker interactions |
| `analytics-config.js` | Selects the analytics API origin |
| `assets/js/01-nvidia-storm-loader.js` | Loading overlay UI (`DICKY_NVIDIA_STORM_LOADER_JS`) |
| `assets/js/02-video-border-installer.js` | Visual control treatment (`DICKY_VIDEO_BORDER_INSTALLER`) |
| `assets/js/03-subscription-customer-ui.js` | Subscription/account presentation (`GOLDEN_SUBSCRIPTION_CUSTOMER_UI_V1`) |
| `assets/js/04-attention-toggle.js` | Processing notice expand/collapse (`ATTENTION_TOGGLE_SCRIPT`) |
| `assets/js/05-analytics-collapse.js` | Analytics panel expand/collapse (`ANALYTICS_COLLAPSE_SCRIPT`) |
| `assets/js/06-vip-public-sync.js` | VIP package presentation synchronization (`GOLDEN_VIP_PUBLIC_SYNC_V1`) |
| `assets/js/07-scroll-progress.js` | Scroll progress display (`DICKY-RTX-SCROLL-CHROME-JS`) |
| `assets/js/08-nvidia-edge-pulse.js` | Decorative viewport edge accents (`nvidia-edge-pulse-script`) |
| `assets/js/09-section-scroll-navigation.js` | Scroll section navigation (`DICKY_GOLDEN_SCROLL_NAV_V1`) |
| `assets/js/10-dynamic-usd-package-prices.js` | USD price display utility (`DN_DYNAMIC_USD_PACKAGE_PRICES_V1`) |

## Cloudflare Pages and API routing

| Path | Responsibility |
|---|---|
| `functions/api/[[path]].js` | Same-origin `/api/*` proxy to the existing customer API |
| `functions/analytics/[[path]].js` | Pages route for TikTok Analytics |
| `analytics-worker/worker.js` | Analytics worker implementation |
| `analytics-config.js` | Analytics endpoint selection |
| `_headers` | Static security response headers |
| `.github/workflows/deploy-customer-pages.yml` | Builds and deploys the public customer website |
| `rtx-test/index.html` | Separate test page; not the public customer entry point |

The deployment workflow copies `index.html`, the complete `assets/` tree (CSS and JavaScript modules), analytics configuration, Pages Functions, analytics worker source and headers into the Cloudflare Pages output. Its path filters include both `assets/css/**` and `assets/js/**`.

## Editing contracts — do not break

- Existing DOM IDs used by JavaScript.
- API origin, endpoint paths, request fields and response fields.
- Authentication/session cookies and session behavior.
- Upload limits and file handling.
- Job claim, queue, progress, completion and cleanup lifecycle.
- Wallet and package entitlement checks.
- Download and refund handling.
- Public engine selection and server-side ULTIMATE processing.

Visual changes belong in CSS. DOM structure changes belong in HTML. Behavior changes belong in the relevant JavaScript only when explicitly requested.

## Current structural baseline

- `index.html`: public page composition and runtime.
- `assets/css/customer-head.css`: extracted head styles, source order retained.
- Inline body styles: retained in their original positions for now.
- JavaScript: the core runtime, independent TikTok Analytics feature and ten UI scripts are external assets, loaded in their original order as classic blocking scripts. Small document-level scripts and structured data remain inline.
- No customer-facing text or design rules intentionally changed in this pass.

## Ordered body-level CSS modules

The former 32 body-level inline style blocks are now grouped into 10 external stylesheets under `assets/css/inline/`. Each stylesheet link remains at the first original position of its consecutive style-block group, preserving the relative cascade order between groups. The original CSS rule bodies and their order within each group are retained. Matching stylesheet preloads are declared in the document head so the body-positioned stylesheets can begin loading early.

| File | Responsibility |
|---|---|
| `01-customer-overlays.css` | Telegram free panel, subscription modal alignment, package swipe hint |
| `02-upload-density-and-guide.css` | Upload panel density, device notes, upload destination guide and refinement |
| `03-payment-panel-compact.css` | Compact payment panel spacing |
| `04-scroll-progress.css` | Scroll progress indicator |
| `05-viewport-edge-pulse.css` | NVIDIA viewport edge pulse |
| `06-scroll-navigation.css` | Scroll navigation and edge guide refinements |
| `07-subscription-dashboard.css` | Active subscription dashboard |
| `08-payment-history-and-branding.css` | Shared payment-branding and history styling retained in the stylesheet; payment-method and job-history page sections have been removed |
| `09-dynamic-package-prices.css` | Dynamic USD package price presentation |
| `10-upload-notes-and-ultimate-button.css` | Upload mode notes, mobile guide refinements and ULTIMATE button presentation |

These files are presentation-only. Their selectors, declarations, values, breakpoints, and source order are not intentionally redesigned in this extraction. The body-positioned links preserve the original placement relative to intervening markup and scripts. The deploy workflow already copies the complete `assets/` tree, so these stylesheets are included in production deployments.


## JavaScript dependency audit

- `assets/js/00-core-customer-runtime.js` owns the shared customer workflow state and remains a cohesive runtime boundary.
- `assets/js/11-tiktok-analytics.js` is isolated: it owns the TikTok checker DOM, calls the configured public analytics endpoint, and maps the returned metadata into its result fields. It is loaded immediately after the core runtime at the former inline execution point.
- `assets/js/03-subscription-customer-ui.js` consumes `window.GOLDEN_PLATFORM`, shared subscription/account DOM and the runtime's customer state/refresh hooks. Keep it after the core runtime; do not treat it as an independent core replacement.
- `assets/js/06-vip-public-sync.js` reads `window.GOLDEN_PLATFORM` and the public VIP package grid. Keep its current position after the core runtime and subscription UI.
- The remaining numbered UI assets are presentation/interaction helpers with their own DOM targets. They remain separate files and retain their current order.
- The small anti-frame and canonical-redirect bootstrap scripts remain inline near the document start to preserve their early execution. JSON-LD is structured data, not executable application JavaScript.
- No further core split or script reordering is justified by this audit. Do not split shared workflow functions by name alone; trace state, callers and initialization order first.


## Customer sections removed

- Section 08 (`#payment-options`, Metode Pembayaran) and Section 09 (`#job-history`, Riwayat Pemrosesan) were removed from the customer page at the user's request.
- The core runtime safely tolerates the absent history container and does not render or fetch history when `#historyList` is not present. No upload, payment initiation, wallet, authentication, job processing, progress, download or refund API contract was changed.
- TikTok Analytics remains the next section in the page flow. Payment initiation controls elsewhere in the customer workflow are not part of the removed informational payment-method panel and remain intact.


## TikTok Analytics — Graphite Professional theme

- The dedicated stylesheet `assets/css/tiktok-analytics-professional.css` is loaded after the shared customer stylesheet and is scoped exclusively to `#tiktok-analytics`.
- The visual system uses flat graphite surfaces, restrained gray borders, readable metadata cards, and NVIDIA green for primary actions and selected data accents. Gradients, neon glow, and decorative shadows are explicitly removed within this section.
- Desktop uses a balanced two-column analyzer/results layout; mobile stacks the panels and keeps metadata in a compact two-column grid.
- HTML structure, DOM IDs, `assets/js/11-tiktok-analytics.js`, checker validation, endpoint, request, response mapping, and event handlers are unchanged.


## TikTok Analytics visual cascade and preview correction

- The Graphite Professional stylesheet is loaded after all legacy body-level styles so its flat, no-gradient rules are not overridden by older analytics declarations. Every selector remains scoped to `#tiktok-analytics`.
- Analytics extra metadata cards use an explicit two-column mobile grid to prevent overlapping/uneven rows.
- Video thumbnail preview is hidden until its image successfully loads; failed or unavailable thumbnail URLs no longer leave a broken-image icon or empty preview box.
- The TikTok analytics request, endpoint, validation, result fields and event handlers remain unchanged.


## Legacy TikTok Analytics section retired

- The previous `#tiktok-analytics` section has been removed from `index.html` pending selection and implementation of the replacement design.
- The legacy theme stylesheet is no longer loaded. The existing analytics logic asset remains in place as a reference/starting point for the replacement; no API endpoint or backend behavior was changed.
- A new UI must be designed against the existing analyzer data contract, and the WhatsApp bot analyzer must be inspected before claiming equivalent Quality Checker behavior.


## TikTok Intelligence — Professional Video Analytics (A)

- The replacement section uses a new information architecture: public URL input, video overview, technical quality fields, social distribution, and public metadata/limitations.
- Desktop uses a three-column report grid with a full-width metadata/limitations row. Tablet uses two columns. Mobile stacks report panels vertically; technical fields and social metrics remain compact and readable.
- The existing `/public/tiktok-analytics` API contract is preserved. UI values are populated only from fields returned by the Worker. Missing source data is explicitly rendered as unavailable.
- The displayed quality check reports technical-data coverage only (available fields count); it is not a fabricated quality score or claim of TikTok distribution eligibility.
- The current public metadata Worker source has been inspected. It does not implement a WhatsApp-bot-equivalent media-file/FFprobe analysis pipeline. The WhatsApp bot implementation has not yet been located in the connected repositories, so analyzer parity remains unverified and must not be claimed.
