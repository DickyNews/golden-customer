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

## CSS organization

### `assets/css/customer-head.css`

- Contains the 53 CSS blocks that were originally inside `<head>`.
- Original block order and CSS rule text are preserved.
- Each block has a comment with its original style ID and original `index.html` line number.
- The stylesheet is loaded at the position of the first original head style block.
- No CSS selectors, declarations, breakpoints, or values were intentionally changed.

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

The scripts remain in `index.html` in their existing order. This pass adds navigation comments only; it does not extract, reorder or rewrite JavaScript.

| Script / file | Responsibility |
|---|---|
| `GOLDEN_CUSTOMER_CANONICAL_REDIRECT` | Redirects the legacy GitHub Pages URL to the canonical public site |
| `DICKY_NVIDIA_STORM_LOADER_JS` | Loading overlay UI |
| `analytics-config.js` | Selects the analytics API origin |
| Main inline customer runtime | Core customer web contract: API calls, authentication/session, upload, job lifecycle, wallet and download |
| `DICKY_VIDEO_BORDER_INSTALLER` | Visual control treatment |
| `GOLDEN_SUBSCRIPTION_CUSTOMER_UI_V1` | Subscription/account presentation |
| `ATTENTION_TOGGLE_SCRIPT` and `ANALYTICS_COLLAPSE_SCRIPT` | Expand/collapse UI |
| `GOLDEN_VIP_PUBLIC_SYNC_V1` | VIP package presentation synchronization |
| `DICKY-RTX-SCROLL-CHROME-JS` | Scroll progress display |
| `nvidia-edge-pulse-script` | Decorative viewport edge accents |
| `DICKY_GOLDEN_SCROLL_NAV_V1` | Scroll section navigation |
| `DN_DYNAMIC_USD_PACKAGE_PRICES_V1` | USD price display utility |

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

The deployment workflow copies `index.html`, `assets/css/customer-head.css`, analytics configuration, Pages Functions, analytics worker source and headers into the Cloudflare Pages output.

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
- JavaScript: retained in original order.
- No customer-facing text or design rules intentionally changed in this pass.
