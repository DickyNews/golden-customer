# Golden Customer — Code Map

## Scope

This repository contains the public Golden Customer website and its Cloudflare Pages support files. It is not the Golden Admin application and does not contain the server-side ULTIMATE engine.

## Public page structure

`index.html` is the public entry point. Its DOM section order is:

1. Page loader — `#nvidiaStormLoader`
2. Application root — `#top.app`
3. Brand hero and social links — `.hero`
4. Processing notice — `.method-flow-attention`
5. Three-step processing flow — `#method-flow`
6. Bitrate reference — `#bitrate-ideal`
7. Upload and engine selection — `#uploadSection`
8. Customer account and subscription — `#subscriptionPanel`
9. VIP package catalog — `#vip-packages`
10. Payment methods — `#payment-options`
11. Job history — `#job-history`
12. TikTok Analytics — `#tiktok-analytics`
13. Global modal and job progress — `#modal`

Use these stable IDs as the first navigation points when locating a UI component. Avoid changing IDs that are referenced by JavaScript.

## Styles

- `assets/css/customer.css` is the single global stylesheet.
- All 86 original `<style>` blocks were moved into this file without deleting rules.
- The original CSS block order is preserved. This is important: later blocks contain legacy overrides with higher specificity and/or `!important` declarations.
- Each extracted block is marked with its former style ID and source line. The section headers group related areas for navigation; they do not change the cascade.
- New visual changes should be added to the relevant existing section. Do not append another anonymous style block to `index.html`.
- Before removing or merging repeated selectors, compare computed intent and test desktop, tablet, Android and iPhone layouts.

## JavaScript and runtime order

JavaScript remains in `index.html` for this first structural pass. It was intentionally not split or rewritten because script order and DOM/API contracts are sensitive.

| Script marker / file | Responsibility |
|---|---|
| `GOLDEN_CUSTOMER_CANONICAL_REDIRECT` | Canonical public URL redirect |
| `DICKY_NVIDIA_STORM_LOADER_JS` | Dismisses the page loading overlay |
| `analytics-config.js` | Selects the TikTok Analytics API origin |
| Main inline customer runtime | Customer Web contract; preserve API, authentication, upload, job and download behavior |
| `DICKY_VIDEO_BORDER_INSTALLER` | Visual treatment for interactive controls |
| `GOLDEN_SUBSCRIPTION_CUSTOMER_UI_V1` | Customer account/subscription UI |
| `ATTENTION_TOGGLE_SCRIPT`, `ANALYTICS_COLLAPSE_SCRIPT` | Expand/collapse interactions |
| `GOLDEN_VIP_PUBLIC_SYNC_V1` | Public VIP package presentation synchronization |
| Scroll and edge scripts | Scroll progress, edge accents and section navigation |
| `DN_DYNAMIC_USD_PACKAGE_PRICES_V1` | Dynamic price display |

Do not change endpoint paths, request/response fields, cookie names, service codes, job lifecycle, wallet authority, upload handling or download/refund behavior as part of a visual cleanup.

## Cloudflare Pages and backend routing

| Path | Purpose |
|---|---|
| `functions/api/[[path]].js` | Same-origin `/api/*` proxy to the existing customer API; forwards request and response headers, including session cookies |
| `functions/analytics/[[path]].js` | Cloudflare Pages route for TikTok Analytics requests |
| `analytics-worker/worker.js` | Analytics worker implementation |
| `analytics-config.js` | Chooses the Pages same-origin analytics route or the configured Worker endpoint |
| `_headers` | Static response security headers |
| `robots.txt`, `sitemap.xml` | Search crawler metadata |
| `.github/workflows/deploy-customer-pages.yml` | Builds the static output and deploys the customer site to Cloudflare Pages |
| `rtx-test/index.html` | Separate test page; not the public customer entry point |

The Pages deployment copies `index.html`, `assets/css/customer.css`, the analytics config, Pages Functions, worker source and headers into the deployment output.

## Safe editing workflow

1. Identify the target DOM ID or class in `index.html`.
2. Trace its styles in `assets/css/customer.css` and its event/API behavior in the runtime script.
3. Make the smallest change in the correct layer: HTML for structure, CSS for appearance, JavaScript for behavior.
4. Preserve stable DOM IDs and existing API/backend contracts.
5. Check for duplicate IDs and conflicting selectors before committing.
6. Verify the deployment workflow, then smoke-test login/session, upload, engine selection, job progress, download, subscription state, package display, payment links and TikTok Analytics.
7. Check both wide desktop and narrow mobile viewports. Do not claim visual verification without actually testing those viewports.

## Scope of this cleanup

This pass is structural only: CSS extraction, section markers, deployment-copy support and this map. It does not intentionally change customer-facing copy, layout rules, JavaScript logic, API routing, server configuration or engine behavior.
