# Splendid Moving website

This is Splendid Moving's public website and its shareable `/quote` form. The form saves requests in GoHighLevel, calculates round-trip driving mileage, and can send the agreed local quote by SMS when automatic sending is enabled.

## Customer flow

The homepage and all three service pages link to `https://splendidmoving.com/quote`. Vercel's existing clean-URL setting serves `quote.html` at that path.

The centered form shows one step at a time, with Back/Continue controls, saved answers, and smooth directional transitions. Its first step asks for full pickup and drop-off addresses using the original Google Places dropdowns. Customers can enter a full address manually if suggestions fail. There is no ZIP-only step and no repeated address collection.

- Studio / 1 bedroom: 2 movers, $115 cash / $125 card hourly.
- 2 bedrooms: 3 movers, $145 / $155.
- 3 or 4+ bedrooms: 4 movers, $180 / $190.
- All hourly quotes have a three-hour minimum.
- Offices receive manual quotes.
- Round trip **over 250 miles**: collect photos or an item list for manual flat pricing; never send the hourly quote. Photos are recommended for accuracy, with email offered as an alternative.
- Mileage lookup fails: send the hourly quote without the entire gas-fee line, and create a CRM review note/task.

English, Spanish, and Korean are supported. Reduced-motion preferences skip the swipe animation.

## Gas and CRM behavior

The driving circuit is `90015, Los Angeles → pickup → drop-off → 90015, Los Angeles`. Distances come from Google Routes; all three legs are summed before converting to miles. The >250-mile cutoff uses the unrounded total. Local totals are rounded once before applying these tiers:

| Rounded miles | Fee |
| --- | --- |
| 0–35 | $30 |
| 36–55 | $50 |
| 56–75 | $60 |
| 76–120 | $70 |
| 121–170 | $80 |
| 171–250 | $100 |

The numerical GHL **Gas Fee** field is `2nEnIoqxsJhlJQx74RJm` (`contact.gas_fee`). Local prices write a number; manual/unavailable prices clear an old value. This was verified by writing $30 and restoring the prior empty value on the authorized test contact. Booking, calendar, deposit, and job-note trigger fields are untouched.

Returning contacts are updated without `locationId` or replacement tags; tags are added separately. Global/channel SMS restrictions are respected. A successful contact save remains successful when messaging fails, with a separate quote status and manual follow-up. An accepted message is not proof of delivery.

Each form submission has its own request ID. Its SMS status and message ID are recorded in the existing GoHighLevel contact notes. Retrying that same request reuses its result; a fresh submission always updates the contact and can send a new quote, even when the details are identical. There is no customer-wide cooldown and no Redis database.

Concurrent calls within one server process share a pending request. GoHighLevel notes preserve completed/uncertain outcomes across restarts. Notes are not a distributed transaction lock: requests racing on separate server instances can still overlap. Uncertain sends are held for manual review rather than blindly retried. Mileage caching and basic IP limits are temporary per-process caches, so they do not block sending when a database is absent.

## Setup before live activation

Copy the names from `.env.example` into the correct Vercel project's environment settings. Keep all real credentials out of git and never paste them into documentation.

1. Existing CRM settings: `GHL_ACCESS_TOKEN`, `GHL_LOCATION_ID`. Contacts are looked up by normalized phone first; an existing record is updated, preserving tags and omitting `locationId` from the update. New records are created only when no matching phone exists. A blank new move date clears an old date.
2. `GOOGLE_MAPS_API_KEY`: the working website key is configured in encrypted production/preview settings and ignored local `.env`. A direct full-circuit request returned 29 miles / $30. Mileage needs no database.
3. `AUTO_QUOTES_ENABLED=true` activates the automatic GHL SMS quote. The production activation is authorized by the user. DND remains respected. Accepted quotes create a CRM follow-up note/task as well as retaining the existing `website-lead` tag.
4. `GHL_QUOTE_ASSIGNEE_ID` routes review tasks to the existing operations user. Missing/failed mileage still sends the hourly quote without its entire gas line and creates a manual-gas task.
5. `RESEND_API_KEY`, `RESEND_FROM`, and `LONG_DISTANCE_QUOTE_TO=info@splendidmoving.com` enable the long-distance office email. The existing Splendid sender is `reports@mail.splendidmoving.com`. The email follows the support-agent/fleet-report style, includes the full move details, sets Reply-To to the customer, and attaches the inventory photos. Resend idempotency keys and GHL receipts distinguish retries from fresh requests.

## Photo attachments and mobile layout

Customers attach photos **inside the quote form**; there is no separate-email workaround. The photo step supports previews, removing images, adding more, and EN/ES/KO copy. Up to ten originals at 15 MB each are accepted. The browser prepares clear JPEG copies up to 1600px, within a 2 MiB total byte budget, so a single request fits Vercel’s 4.5 MB cap. JPEG, PNG, WebP and HEIC/HEIF are supported. Ordinary files use native browser imaging; HEIC conversion loads the separately licensed decoder only when needed.

Photos stay in browser memory until the final request, then become private Resend attachments to the office. The server checks count, total size, base64 and actual image signatures. No database, file-storage account, public URLs, or staff gallery are required. A failed email leaves the form and attachments ready to retry with the same ID. Reloading restores text answers and asks for photos to be reattached rather than pretending browser files survived.

Native date fields and other controls are constrained to the card’s width. All 11 steps passed 132 layout checks across Chrome and WebKit at 320/360/390/430/768/1440px. Date screenshots were visually reviewed in WebKit iPhone emulation; a physical device remains a separate check.

## Run and verify

### Website analytics

All public pages load `scripts/analytics.js`, which connects production visits to Google Analytics property `433959940`, web stream `7782345323` (`G-SRG0H6LFG5`). This is the existing `splendidmoving.com` property accessible through Treg. Vercel Analytics remains enabled alongside Google Analytics.

The shared tag runs only on `splendidmoving.com` and `www.splendidmoving.com`; localhost and Vercel preview domains do not send Google Analytics events. Google handles standard page-view measurement. This setup does not add custom quote-submission or completed-call conversion events.

To verify a deployment, open a production page and check that the Google tag loads and a `g/collect` request includes `tid=G-SRG0H6LFG5`. Treg can confirm recent events with `google-analytics/v1beta/properties/433959940:runRealtimeReport`. Standard reports take longer to process than realtime reports.

### Development checks

- Install: `npm ci`.
- App/API development: `npm run dev` using the Vercel CLI and the intended project/environment.
- Static-only preview: `npm run build && npm start`, then open `http://127.0.0.1:8000`. The preview supports clean URLs but does not run API functions.
- Automated checks: `npm test` — quote behavior, static SEO output and ranking comparison; mocked network, no real messages.
- Build and link checks: `npm run build && npm run seo:validate`. The build writes only public files to `dist/`; Vercel retains root `api/` functions.

**Every test uses only phone `8185054576`.** The user deleted the previous test contact. The authorized new test contact is **Quote Form Test**, ID `7QEmujHBzyoV5LNCtfxw`. A real new-contact test delivered the three-mover quote with a $30 gas fee. Retrying the same request reused the original message ID with no second send. The live returning request updated that same contact to 4+ bedrooms and a flexible date, stored $30 gas, and delivered the four-mover quote. A production retry reused the same message ID. Exactly two quote messages exist for the two genuine requests; long-distance inventory submission created an assigned manual-pricing task with no hourly SMS.

Automated checks cover rates/rounding, long-distance/manual cases, Google outages, no-Redis routing/SMS, existing-contact updates, fresh repeat requests, same-request retries, uncertain sends, and CRM-note receipts. Current browser checks include photo previews/add/remove, HEIC conversion, language changes, a failed-send retry preserving the exact photo payload, and ten-photo payload sizing. The production mobile WebKit form submitted a JPEG and an iPhone HEIC photo; Resend accepted both attachments to `info@splendidmoving.com` and the GHL receipt recorded the email ID. Replaying that submission returned the same email ID without sending again. The contact still has exactly the original two hourly quote texts, both delivered; neither long-distance photo test sent an hourly SMS. Inbox delivery was not independently checked. Production date/photo screenshots were visually reviewed, including the date field at 320px.

## Service photos

The three homepage service cards use faded job photos in place of their former icons. The three main service pages open with image-only photo banners above their existing introductions. The Local Moving photo is the supplied `content/spl.jpg`, showing two Splendid crew members looking toward the Hollywood Sign. The portrait is used on the homepage card, on phones and on focused service pages. At desktop widths, the Local Moving page uses a full-width panorama made by extending the supplied photo with the built-in image tool. The commercial photo is a company-posted Google Maps image of wrapped furniture with no people. The long-distance highway photo was generated with the built-in image tool and shows a clean road through green mountain foothills. Attribution, original sources and the full generation prompt are in `design/service-photos/README.md`.

Optimized WebP delivery images are published from `assets/images/services/`. The homepage uses 448px and 640px card images, with tighter crops for the portrait photos. The Local Moving banner uses the 640px portrait on phones and selects a 1280px, 1600px or 2048px panorama at larger widths. Edit banner layout and card fades in `styles/styles.css`, and markup in `index.html` plus the three root service HTML files. The service pages also use their corresponding photos for social previews. `assets/images/favicon.png` is the shared 48px browser-tab icon.

Replacement photography release `e3cc7fb` was verified live after Vercel reported success. All 18 public HTML pages, the stylesheet and six photo files match the tested build byte for byte. Eight live desktop/mobile browser checks passed with loaded replacement images and no horizontal overflow. The 67 automated tests and 18-page site validation also pass. Screenshots and the production comparison report are saved under ignored `output/playwright/service-photos/revision/`.

## Files

- `quote.html`, `styles/quote-page.css` — centered standalone form shell and design.
- `scripts/quote-route-step.js` — the opening step shared by the HTML build and the browser wizard. Google Places starts after the form is visible, with manual entry available during loading or if it fails.
- `scripts/quote-form.js`, `quote-copy.js`, `quote-places.js`, `quote-photos.js` — steps, languages, full-address selection, and photo preparation.
- `lib/quote/` — pricing, routing, GHL receipts/contact updates, image validation, and Resend office emails.
- `api/submit-quote.js`, `quote-route.js` — final intake and address-based route check.
- `assets/vendor/` — separately loaded HEIC decoder, license, and source reference.
- `tests/` — meaningful business-rule and CRM contract checks.
- `SPEC.md` — agreed behavior, limits, and current status.

## SEO content and monitoring

The November 4, 2026 release adds four service pages (apartments, small moves, packing with a move, and small offices), eight planning guides, and `/blog`. Edit metadata and related links in `content/pages.json`; edit bodies in `content/landing/` and `content/blog/`. Run the build to generate real HTML, the sitemap and the eight-article RSS feed. Generated output is ignored by Git. `dist/sitemap.xml` and `dist/robots.txt` are generated; there are no separate root copies to maintain. Existing pages remain root HTML sources, with common metadata/schema and discovery links applied during the build.

`SEO_PLAN.md` records scope and checks; `.agents/product-marketing.md` records supported claims and voice. New copy uses the shared `copywriting` skill. Keywords in the catalog are targeting hypotheses; search volume and ranking gains have not been invented. New content is in English, with English guides identified in translated navigation.

The build removes self-serving aggregate review markup, adds MovingCompany/Service/BlogPosting/BreadcrumbList data, and creates relevant permanent redirects for four retired URLs. It serves responsive WebP hero images (about 210 KiB desktop and 79 KiB mobile). The original full-size image stays in source but is excluded from deployed output. Quote calculation and submission code are unchanged.

### Shared header

The header in `index.html` is the source for all built pages. `scripts/site-header.js` reuses its menu and starts interior pages in the homepage's compact scrolled style. Homepage section links point back home from interior pages. The quote CTA on `/quote` jumps to the form on the current page. The menu translates on English-only content pages while those pages' bodies stay marked as English.

### Reviews page

`/reviews` collects what customers say, with All, Google, Yelp and Reddit tabs (`scripts/reviews-tabs.js`; without JavaScript every section shows). Google and Yelp cards are copied at build time from the homepage carousel in `index.html`, so edit a review there once. Reddit threads live in `content/reviews.json`. Comments are quoted word for word, with links removed, and every thread and comment links to its original on Reddit. `scripts/reviews-template.js` renders the page, and `styles/reviews.css` styles it. The homepage Reddit card's thread count comes from the same file.

Each comment can list `highlights`: exact phrases from its quote that the page marks with a highlighter. Every "Splendid" mention is bolded automatically. The build stops if a highlight doesn't match the quote exactly once. To add a thread, append it to `content/reviews.json`, keeping the existing fields, and update `checkedOn` when vote counts are refreshed. Reddit blocks plain scripted requests. These threads were found through Treg's Reddit search and comments tools on the Splendid Moving team, at about $0.002 per call.

### Service Areas

The `/service-areas` directory covers 27 cities and neighborhoods across six regions in Los Angeles, Orange County and the western Inland Empire. The homepage shows six expandable photo cards with all area links in the final “Where we move” section after the FAQ. The Local Moving page also links to every area. Each location page includes a real place photo, loading and access notes, a checklist and a quote link. The directory links to `/image-credits` for photo attributions.

Edit copy, municipal references, regional grouping and photo credits in `content/service-areas.json`. Responsive WebP files live in `assets/images/service-areas/`. The build uses `scripts/service-area-template.js` to generate area-specific HTML, breadcrumbs, service data, social previews and sitemap entries. The old `/service-areas/rancho-mirage` URL permanently redirects to `/service-areas/rancho-cucamonga`.

### November 25 priority-page improvements

The apartment, small-move and packing pages now lead with their actual service scope, published rates and the three-hour minimum. They reuse the approved company photos documented in `design/service-photos/README.md`, with honest captions and source links; these photos are not presented as new customer case studies. Packing has three native expandable FAQs. Metadata, related links and sitemap modification dates reflect the four revised pages, preserving original publication dates.

The moving-cost guide includes an hourly subtotal calculator. `scripts/site-template.js` reads the existing `crewFor` rates in `lib/quote/pricing.js` at build time; `scripts/moving-cost-calculator.js` handles only the browser comparison. Rebuild after changing published rates. It applies the three-hour minimum to hours the visitor enters, without predicting duration or including gas, additional materials or driving-time adjustments. Controls appear only when JavaScript is available; the rate table and labeled example remain readable without it. The module loads only on this guide.

Local verification: 70 tests, all 18 public pages, sixteen page/viewport combinations at 320/390/768/1440px, all six crew/payment combinations, fractional/minimum/invalid hours, keyboard FAQ operation and the no-JavaScript fallback passed. Local Lighthouse 13.6.0 scored 100 accessibility and 100 SEO on the cost and packing pages; these are technical checks, not ranking gains. Before/after screenshots, raw first-party reports and check logs are private under `seo/snapshots/2026-11-25-page-improvements/`. The release record is `seo/milestones/2026-11-25-priority-pages.json`.

Production release `cead714` received a successful Vercel Git status. All 18 HTML pages, the content stylesheet, calculator module, sitemap and feed match the tested build. Eight live desktop/mobile checks, six calculator rate/payment cases, minimum/invalid input and keyboard FAQ operation passed. All 12 selected arithmetic/validation mutations were detected by isolated offline tests. The quote API returned its expected 405 to GET; no lead was submitted.

Google's manual recrawl has not been requested because Search Console needs sign-in. Treg's URL Inspection endpoint reports indexed-version status but does not submit ordinary pages for a fresh crawl. The existing submitted sitemap provides discovery. This does not block publishing or guarantee crawl timing. No additional paid Treg call was made for this release.

### Repeatable measurements

The original observations are preserved in `seo/baselines/2026-11-04-rankings.json`. The fixed organic panel uses Los Angeles, English, desktop and depth 50. A missing rank means absent from the examined rows; it is never assigned position 51. The baseline's brand crosscheck remains separate because its provider disagreed with DataForSEO. Maps was #13 of 20 non-sponsored results in the audit; this organic collector does not refresh Maps.

- Preview rankings at no cost: `npm run seo:ranks`. Add `-- --include-long-tail` to preview all 28 distinct targets from the content catalog (currently estimated at $0.28); this also requires fresh spending authorization before live collection. The first observed long-tail ranks establish their own baseline, with no invented earlier positions.
- After fresh spending authorization, repeat the six-query panel: `npm run seo:ranks -- --live --budget 0.06`. This was the November 4 rate-card estimate; the per-call hard ceiling stops a higher reservation. Raw evidence is saved before parsing; failed/uncertain calls are not retried automatically.
- If any result domains remain unresolved, enrich the saved response at no Treg cost: `npm run seo:resolve -- seo/snapshots/RUN/rankings.json seo/snapshots/RUN/resolved-rankings.json`. This follows Google redirect headers without fetching external destination pages and preserves failures as unknown.
- Compare: `npm run seo:compare -- --baseline seo/baselines/2026-11-04-rankings.json --current seo/snapshots/RUN/resolved-rankings.json --output seo/snapshots/RUN/comparison.md` (use `rankings.json` directly if all domains were already known).
- Preview first-party exports: `npm run seo:metrics`. Fetch connected Search Console and GA4 reports with `npm run seo:metrics -- --live`; this uses team tools, not paid catalog endpoints.

All commands use the existing Treg CLI login in team `splendidmoving`; do not copy a token into this repository. Raw exports stay in ignored `seo/snapshots/` and are excluded from the web build. Do not publish those exports. Comparisons reject changed providers, location, language, device or depth and flag unresolved result domains. Brand and Maps require their separate audit settings if refreshed.

Check the fixed rank panel weekly and compare first-party performance across complete 28-day periods. No recurring paid job is installed. Search Console's empty responses mean data is unavailable; they do not prove zero traffic. GA4's tag began on November 4, so earlier periods cannot establish a fair before/after comparison. Track organic clicks/impressions and quote outcomes alongside ranks; page views alone are not booked moves. `seo/changes.json` records the release for later attribution. The initial content release used no additional paid calls; the later expanded snapshot and its separate approved spend are recorded below.

### November 4 production verification

Release `2e91b9e` deployed successfully through the Git integration. All 18 public URLs returned 200 with matching canonical URLs and parseable structured data. Desktop/mobile screenshots were reviewed for the homepage, blog index, service page, cost guide and quote form. The quote API returned its expected 405 to a GET probe; no lead was submitted. All 57 local checks pass after adding comparison support for newly measured long-tail queries.

Google accepted the sitemap (204), then reported that it had downloaded all 18 submitted URLs with no warnings or errors. This confirms sitemap processing, not individual page indexing. The four legacy paths reach their intended replacements with permanent redirects. The domain-level `www` redirect still returns 307 before project routing; the Vercel connector and existing CLI credential both lack access to this team, so changing that domain setting remains outstanding. The apex canonical URLs are live and consistent.

### Portfolio evidence

`seo/BASELINE.md` is the readable before/after record. `seo/baselines/2026-11-04-baseline.json` freezes the original technical, ranking, Maps and link metrics. Its 28 source evidence files are archived under `seo/evidence/2026-11-04-before/` with SHA-256 hashes; keep them unchanged. They are development evidence and are excluded from the deployed site. Later technical releases go in `seo/milestones/`; later rank exports stay in dated private snapshot folders. Do not relabel today's technical implementation results as ranking, traffic or revenue gains.

Fuel wording: the old local-page claim “No fuel surcharges” has been removed. The English, Spanish and Korean copy now states that a gas fee applies based on the route. The existing Gas Fee CRM field, calculation and quote handling are unchanged.

The first live Lighthouse homepage runs, recorded after release `2e91b9e`, scored mobile/desktop performance 73/97, accessibility 89/89, best practices 100/100 and SEO checks 100/100. These are starting lab measurements, not pre-release improvement claims or field Core Web Vitals. Full JSON and HTML reports, settings, timestamps and hashes are stored under `seo/evidence/2026-11-04-after/`; a compact summary is `seo/milestones/2026-11-04-performance-start.json`.

### Expanded ranking snapshot, November 4

The separately authorized 28-query panel is complete. Actual cost was **$0.276 of the approved $0.28**: 27 complete responses, one partial response and six zero-cost provider errors followed by inspected retries. No successful query was purchased twice. The saved snapshot covers 1,327 organic rows with zero unresolved domains; Splendid's website was absent from those examined rows. This is an initial measurement for the additional targets and establishes no ranking gain.

Start at `seo/2026-11-04-expanded-snapshot.md`. The permanent comparison baseline is `seo/baselines/2026-11-04-expanded-post-release.json`, with a CSV alongside it. Exact call IDs/charges and raw-response hashes live under `seo/evidence/2026-11-04-expanded/`. This evidence is excluded from the public web build. The original before-work files remain unchanged.

Read-only Search Console inspections recorded five indexed pages, eleven discovered/not indexed and two unknown to Google; see `seo/milestones/2026-11-04-indexing-start.json`. Raw inspection responses were saved, and the reads cost $0. All 61 mocked/offline tests pass, including redirect-resolution and partial-response comparison checks. Provider partial results retain their actual examined rows and are flagged as incomplete for ranking movement. No recurring paid collection is installed.

### Illustrated guides, November 4

The eight guides now have original topic-specific editorial covers and captions, a split article header on desktop, a complete image beneath the introduction on phones, and a collapsible mobile contents menu. `/blog` presents an illustrated gallery. Three articles also include lightweight explanatory diagrams for quote components, matching office labels to the floor plan, and separating fragile kitchenware.

Each guide's `image` metadata in `content/pages.json` owns its cover paths, dimensions, alt text and caption. Optional `diagram` selects its supporting diagram. `scripts/guide-visuals.js` renders responsive images and the static diagrams; `scripts/site-template.js` places them and keeps the article-specific BlogPosting/Open Graph/Twitter images consistent. The sitemap includes eight image URLs. Gallery thumbnails use lazy loading; article covers load eagerly with high priority and explicit dimensions.

Source PNGs and the full built-in image-generation prompts are in `design/blog-illustrations/`; they are excluded from the public build. Only the 640×360 and 1280×720 WebP variants in `assets/images/guides/` are deployed. The artwork is editorial illustration, not documentary images of customer jobs. The original article text, quote code and SEO baselines remain unchanged; `seo/changes.json` records the visual release separately. No additional Treg credit was used for the imagery update.

Validation: 61 existing automated checks pass; all 18 public pages pass local link/metadata checks. All eight covers, gallery entries and image-sitemap entries are present. Browser checks covered the index and eight article routes at 320, 390, 768, 1024 and 1440 pixels, with desktop/mobile screenshots and inspection of the inline diagrams. Mobile lazy images were verified by scrolling through the gallery.

Illustration release `250bf3d` was verified live on desktop and mobile. The eight covers and gallery images, all sixteen delivery files, and eight sitemap image entries passed production checks; Google accepted the sitemap with HTTP 204. Before/after index screenshots and verification evidence are saved in `design/blog-illustrations/review/`.

### Homepage introduction, November 6

The short company introduction now sits beneath the footer logo, beside existing contact details. The separate block before Services has been removed. English, Spanish and Korean have their own footer introduction; other pages keep their existing footer text. The `#about` anchor remains available for the legacy `/about-company` redirect. Desktop/mobile screenshots are saved under ignored `output/playwright/home-about-*` and `home-services-*`; all 61 tests and the 18-page build/link/schema validation pass.

The next SEO priorities and measurement dates are recorded in `SEO_PLAN.md`. Published pages and valid markup are implementation results; ranking, traffic and lead improvements still need measured follow-up.

### Guide reading layouts and enquiry measurement, November 9

All eight guides now include topic-specific reading aids: preparation timelines, crew-rate cards, labeled comparisons, native checklists, a stair-access sketch, a sample room inventory and a truck-to-door route. Desktop contents navigation comes before the quote panel; phones use the existing expandable contents menu and stacked cards. Related articles show their editorial covers. The packing and small-move service pages now have scope/material comparisons and clear minimum-charge illustrations. See `design/guide-reading/README.md` for editing and visual evidence.

`content/guide-panels.json` owns the panel copy, referenced by named markers in Markdown. The rate cards derive from the original Markdown rate table. All original ranking evidence is preserved; dates in article schema and the sitemap reflect the pages actually modified.

Production `scripts/analytics.js` sends `phone_click` for telephone-link intent and `generate_lead` only after the quote API returns a successful saved contact. Request IDs stay in browser session storage for deduplication and are not sent to GA4. No names, phone numbers, emails, addresses, inventory or CRM IDs are added to these event payloads. Quote source paths omit queries; no monetary lead value is invented. Phone clicks are not completed calls, and quote requests are not booked moves. Local/preview domains remain excluded.

Four offline analytics checks cover the production-only guard, repeat/reload deduplication, customer-data exclusion and phone-click intent. A browser check used intercepted local assets and mocked API replies: a failed submission produced zero lead events, a successful retry produced one, and a phone click produced its own event. No CRM record or customer message was created. All 65 automated checks pass.

The November 9 API attempt to configure GA4 reporting returned 403 `ACCESS_TOKEN_SCOPE_INSUFFICIENT`. The missing key event and three reporting dimensions were subsequently completed directly in Google Analytics on November 13; see the completion section below. The Treg connection retains working read access.

Brand fonts are now self-hosted with their SIL licenses, and the logo has a smaller WebP delivery file. The floating chat and scroll-to-top buttons are copied from `index.html` to every page by `scripts/floating-buttons.js`, so edit them on the homepage only. The header uses `brand-logo-wide.webp`, a cropped copy of the logo with no empty margins. If the logo changes, re-crop it so the header size stays readable. Existing pages defer the Sentry loader so monitoring no longer blocks parsing; monitoring settings are unchanged. The fresh pre-change mobile Lighthouse run scored 93 performance, 92 accessibility, 100 best practices and 100 SEO, with LCP 3.0 seconds. This differs from the older single-run 73 score; use equivalent before/after runs and retain normal lab variation.

Release `36880db` was verified live: all 18 HTML pages and seven changed delivery assets matched the build, all eight articles passed live desktop/mobile checks, and the quote API retained its expected 405 response to GET without a customer submission. Production Lighthouse evidence is in `seo/milestones/2026-11-09-reading-layout.json`: the fresh mobile baseline scored 93 with LCP 3.0 seconds; two isolated post-release runs scored 100 with LCP 1.7 seconds. A concurrent 53 run with a long unattributable main-thread task is retained in full, rather than discarded; its cause was not established. These lab measurements are not field performance or ranking gains. A final cost-guide heading adjustment preserves the heading hierarchy above the rate cards.

### Service discovery and quick answers, November 11

The existing lower homepage section now links directly to all four focused services. The moving-cost guide is linked from the pricing note, with EN/ES/KO text. Local moving points to packing help; apartment, stair, kitchen and office guides have contextual links to the relevant focused services. Apartment and small-office pages include native expandable answers about scope, minimums, access and preparation. Their copy uses the verified business context and makes no new timing or fee guarantees.

The related-page resolver now includes the older parent services. Commercial/long-distance cards were previously missing because those routes were outside the new-content catalog. A regression check reproduces and prevents that missing navigation; invalid configured relationships now fail the build. All 67 automated checks and the 18-page validator pass. Browser checks cover 16 affected page/viewport combinations and six restored-service link cases, including keyboard and touch disclosure use. See `design/service-discovery/README.md` and its review files.

Homepage text contrast and review-source icon semantics were corrected. The local Lighthouse accessibility score is 100 versus the saved November 9 score of 92; SEO checks remain 100. These are technical checks, not ranking gains. Original baselines and rank evidence are unchanged, and no paid Treg endpoints or recurring collection were used for this round.

The November 11 first-party check is saved privately in `seo/snapshots/2026-11-11-follow-up/`. GA4 reports three `generate_lead` events for November 9–10, including one in an Organic Search session that landed on the homepage; these are reported events, not CRM-verified bookings or proven gains caused by the new pages. The new pages still have zero recorded Search Console clicks in the returned final-data window. Google’s URL inspections confirm the HTTPS apex homepage as canonical, including for the old HTTP www variant. The www 307 platform setting and Google write-scope requirement remain separate follow-up items.

Production source release `a2c117b` is live through the main-branch Git deployment, with Vercel reporting success. All 18 HTML pages and six delivery assets match the final local build byte for byte. Eight live desktop/mobile checks confirm four homepage service cards, native FAQ keyboard use with one heading per panel, restored commercial-service links and no horizontal overflow. The quote API returns 405 to a read-only GET; no quote was submitted. Live homepage Lighthouse accessibility and SEO both score 100, with no failed audit items. Full audit, response hashes and screenshots are in `design/service-discovery/review/`. New ranking impact remains unmeasured.

### GA4 reporting setup, November 13

Completed directly in Google Analytics for `splendidmoving.com` (property `433959940`, stream measurement ID `G-SRG0H6LFG5`). `generate_lead` is now a key event counted once per event. Three event-scoped reporting dimensions are registered: **Quote type** (`quote_type`), **Source page** (`source_page`), and **Link location** (`link_location`). These match the parameters already sent by `scripts/analytics.js`.

Verified the saved settings through both the signed-in Admin interface and independent Treg Admin API GET requests. The Data API metadata also lists all three `customEvent:` dimensions. New dimension values may take 24–48 hours to populate reports; configuration readback does not verify future customer event delivery. No test quote or customer message was submitted, no paid Treg call was made, and website code was unchanged. The existing purchase key event remains; phone clicks remain ordinary intent events rather than completed calls or bookings.

The Treg Google connection still lacks the edit OAuth scope, but its read access works and the reporting setup is complete. That scope is not a blocker for reading reports. Private before/after API evidence and screenshots are in `seo/snapshots/2026-11-13-ga4-setup/`; the shareable completion record is `seo/milestones/2026-11-13-ga4-setup.json`. Google describes report availability at https://support.google.com/analytics/answer/14240153.

### SEO checks and priorities, November 16

Repeated the full 28-keyword Los Angeles desktop panel with the same provider, language and requested depth. All 28 current tasks are complete after bounded retries, with every result domain resolved; eight queries show the website in the examined organic rows. The fixed-query positions remain mixed. All 18 public pages match the saved build and pass live status/canonical/metadata/schema checks; individual Google inspections report all 18 indexed with matching canonicals. Google still reports the new pages’ last crawls on November 5–6, before their subsequent revisions.

The lead key event and three registered custom dimensions remain configured, and the dimensions return reporting values. Fresh traffic and enquiry figures, branded-query qualification, comparison tables, raw evidence and hashes are saved in private `seo/snapshots/2026-11-16-follow-up/`. Public technical/search results are summarized in `seo/milestones/2026-11-16-follow-up.json`. Actual Treg spend was $0.282 under the announced $0.35 ceiling.

Next priorities are a one-time recrawl request for the revised packing/apartment/small-move/cost URLs, stronger verified job evidence on the existing commercial opportunities, a separate Business Profile/Maps audit, and weekly matching measurements. Recrawl requests and those improvements were not performed in this audit. The website code and prior baselines are unchanged. No customer quote, outreach, or recurring job was created.
