# Project changelog

This file records meaningful changes and the checks actually performed. Earlier release history remains in the README, SEO plan and milestone records.

## 2026-12-13 — Chat button back in the corner on the quote page

- The quote page has no sticky call/quote bar, so the "Chat with us" button (and scroll-to-top) no longer float 100px up on phones and tablets. They now sit in the bottom-right corner, and the empty space reserved for that bar under the page is gone. Other pages are unchanged.
- Checked: `npm test` (80 pass). Viewed the quote page at 390px: chat button is 32px from the bottom, clear of the Continue button.

## 2026-12-12 — Chat and scroll-to-top buttons on every page

- All 48 published pages now show the "Chat with us" assistant button and the scroll-to-top button. Before, only the homepage and the local, long-distance and commercial pages had them. Guides, service areas, reviews, quote, image credits and the other generated pages did not.
- `scripts/floating-buttons.js` copies both buttons from `index.html` at build time, so the homepage stays the only place to edit them. A test fails if any page loses either button.
- Fixed the header "Get Free Quote" button wrapping onto two lines on guide pages at desktop widths. This was caused by the extra space added after the logo earlier today.
- Checked: `npm test` (80 pass) and `npm run seo:validate`. Viewed a guide page at 1440px and 1152px, and the quote and reviews pages at 390px.

## 2026-12-12 — Readable logo, simpler pricing, consistent section headers

- The header now uses `assets/images/brand-logo-wide.webp`, a tightly cropped copy of the logo. The old square file was mostly empty space, so once you scrolled, the visible logo was only about 13px tall. It is now 34px tall and readable.
- Pricing: each card shows the crew name, the price and a quote button. (Person icons were tried first, then removed at the owner's request.) The five extras that every crew gets are listed once in an "Every crew comes with" strip instead of being repeated on each card. On phones, each card is a compact row. The card-rate note is no longer in italics. No card is marked "most popular", because the right crew depends on the move.
- "Find the help your move needs" and "Where we move" now use the same centered label, heading and subtitle as every other homepage section.
- Checked: `npm test` (79 pass) and `npm run seo:validate` (48 pages). Viewed in a browser at 1440px and 390px.

## 2026-12-12 — One clean style for review cards

- The Google, Yelp and Reddit rating cards under the hero and in the testimonials section now share one design: the logo sits in a soft tile, the score and caption sit next to it, and a round arrow is pinned to the right edge. All cards are the same width and height.
- Added a Reddit card ("8 Reddit threads") to the hero proof bar, linking to /reviews#reddit.
- Checked: `npm test` and `npm run seo:validate` pass. Viewed in a browser on desktop (1440px) and phone (390px), including /reviews.

## 2026-12-12 — Highlight the praise in Reddit threads

- Each Reddit comment now marks its key praise with a highlighter (for example, "they came and did WORK" or "$330"), and every mention of Splendid is bold blue, so visitors get the point without reading whole threads. Quotes stay word for word.
- Highlights are hand-picked phrases in `content/reviews.json`. The build stops if a phrase doesn't match its quote exactly.
- Verified with 79 tests (one new) and validation of 48 pages, plus desktop (1440px) and phone (390px) screenshots.

## 2026-12-12 — Reviews page with Reddit threads

- Added `/reviews` with All, Google, Yelp and Reddit tabs. The Reddit tab rebuilds 8 real threads where people recommended Splendid, each linking to the original thread and comment. Google and Yelp cards are copied at build time from the homepage carousel, so each review is edited in one place.
- The homepage nav, footer and "Read 906 customer reviews" link now open `/reviews`. A Reddit card sits beside the Google and Yelp ratings, and the review carousel has a "See every review" button (EN/ES/KO).
- Verified locally with 78 tests (5 new reviews checks), validation of 48 pages, and desktop (1440px) and phone (390px) screenshots of both pages. Also checked tab clicks, arrow-key movement between tabs, opening a tab from `/reviews#reddit`, and no sideways scrolling.
- Not shown: a 2026 negative Reddit reply in the r/LARentals thread about damaged items. Vote counts are a December 12 snapshot.

## 2026-11-29 — Remove photo credits from footers

- Removed the footer link throughout the site. The Service Areas directory links to the existing photo credits page.
- Verified all 73 tests and 47 pages. Reviewed homepage, city page and directory footers on phone and desktop, and followed the directory link to the photo attributions.

## 2026-11-29 — Stabilize the quote form and reduce image downloads

- The quote page shows the first step in the initial HTML. Google Places waits for the browser's first visible render. Manual entry stays available, and Continue uses a more readable blue.
- Reduced the shared browser-tab icon to 48px. Added smaller homepage card photos and a 1600px Local Moving panorama for typical desktop screens.
- Verified locally with 73 tests, validation of 47 pages, and phone and desktop browser checks. The first step stayed in place with a delayed address picker. Both address selection and manual entry reached the next step with a simulated route check.
- Verified on Vercel production. All 17 changed public files matched the build. Real address suggestions worked on phone and desktop, and manual entry kept typed addresses when Google Places was blocked.

## 2026-11-29 — Reorganize “Where we move” on the homepage
- Moved the section directly after the FAQ and assistant link. Six expandable photo cards contain links to all 27 areas. The quote and guide sections sit above the FAQ so the area cards are the last main section.
- Verified with 72 tests, validation of 47 pages, and six viewport checks. Reviewed desktop and phone screenshots, keyboard controls, a city-page click and expansion without JavaScript.

## 2026-11-29 — Expand the service area directory
- Corrected Rancho Mirage to Rancho Cucamonga, redirected the old URL and added 20 more cities and neighborhoods. The directory now lists 27 service areas in six regions, with local moving advice and credited place photography.
- Verified locally with 72 tests, validation of 47 published pages, and 108 layout checks at four screen widths. Reviewed desktop and phone screenshots and followed the directory link through to the quote form.

## 2026-11-29 — Widen the desktop Local Moving photo
- Added a full-width desktop panorama made from the supplied Hollywood Sign photo. The page selects a 1280px or 2048px WebP at desktop widths and keeps the original portrait crop on phones.
- Verified locally with 72 tests, site validation, screenshots and nine browser widths from 320px to 2560px. Checked the printed number on both shirts and the homepage card on desktop and mobile.

## 2026-11-29 — Unify site navigation and remove inline photo credits
- Reused the homepage’s compact scrolled header across service pages, guides, area pages and the quote form. The menu supports keyboard dismissal and fits the English, Spanish and Korean controls.
- Removed photo source links from page content. Moved required area-photo credits to a footer-linked image credits page and corrected the description of the Local Moving photo where it is reused.
- Verified locally with 72 tests, validation of 27 pages and 77 browser layout checks. Reviewed desktop and mobile screenshots and checked translated navigation, quote navigation and the image credits link.

## 2026-11-29 — Refresh the local photo and add seven service areas
- Replaced the Local Moving hero and homepage card photo with the supplied Hollywood Sign crew photo, with a separate crop for the card and responsive WebP files.
- Added the Service Areas directory and pages for Downtown Los Angeles, Hollywood, Irvine, Burbank, Malibu, Rancho Mirage and Long Beach. Each has an attributed location photo, address-specific moving advice, a quote path and its own sitemap and service markup.
- Verified locally with 71 tests, all 26 public pages and 50 browser layout checks from 320px to 1440px. Reviewed desktop and phone screenshots and clicked through from the mobile directory to the quote form.
- Released: Vercel reported success for `a169b4d`. All 26 production pages and 22 delivery files match the tested build. Twenty live desktop/mobile checks passed, including the directory-to-quote flow. The quote endpoint returned its expected 405 to GET.

## 2026-11-25 — Improve priority service pages and the cost guide
- Added direct service copy, clear published rates/minimum, contextual links and attributed company photography to apartment, small-move and packing pages. Added packing FAQs and an interactive hourly subtotal calculator to the cost guide, using the existing quote rates and explicit fee limits.
- Verified locally: 70 tests, all 18 public pages, sixteen responsive browser checks, six crew/payment combinations, minimum/invalid/fractional hours, keyboard FAQs and no-JavaScript fallback. Desktop/mobile screenshots reviewed. Local Lighthouse accessibility and SEO both scored 100 on packing and the cost guide.
- Released: `cead714` received successful Vercel status. All 18 live HTML pages, content CSS, calculator module, sitemap and feed match the tested build; eight live desktop/mobile checks and calculator/keyboard checks passed. All 12 selected calculator mutations were caught in an isolated offline check. Fresh first-party before-reports and review evidence stay private; no new ranking gains claimed, paid Treg calls or customer submissions. Manual recrawl remains optional and requires Search Console sign-in.

## 2026-11-18 — Replace photos with branded crew and a scenic highway
- Replaced the two earlier job photos with a Yelp team portrait showing all three movers in matching navy Splendid shirts and a company-posted Google Maps photo of wrapped furniture with no people. Searched both platforms; Google exposed ten public photos before requiring sign-in. Saved exact source details and replaced the desert truck image with a generated green-foothill highway scene.
- Verified locally: all 67 tests and 18-page build/link/metadata checks pass. Reviewed desktop and phone screenshots of all four affected pages and the three mobile cards; confirmed loaded images and no horizontal overflow at 320, 390, 768 and 1440px. Delivery images are about 54–329 KiB each. No additional paid data calls.
- Released: `e3cc7fb` received a successful Vercel deployment status. All 18 live HTML pages, the stylesheet and six photo files match the tested build byte for byte. Eight live desktop/mobile browser checks passed with screenshots, loaded replacement images and no horizontal overflow.

## 2026-11-18 — Add service photography
- Added faded photo headers to all three homepage service cards and image-only banners to the three main service pages, keeping their existing introductions and quote links. Used two real Yelp job photos and a generated desert-highway truck photo; saved sources, attribution and the generation prompt outside the public build.
- Verified locally: all 67 tests pass; the 18-page build, local-link, metadata and JSON-LD checks pass. Browser screenshots reviewed at desktop and phone widths; all 36 combinations of three service pages, EN/ES/KO and 320/390/768/1440px have loaded images and no horizontal overflow. Adjusted closed mobile navigation and long translated text for the service-page layout. Delivery images are about 30–156 KiB each.
- Released: `3f654e8` received a successful Vercel deployment status. All 18 live HTML pages, the shared stylesheet and six delivery images match the tested build byte for byte. Eight live desktop/mobile browser checks passed with screenshots, loaded images and no horizontal overflow. The generated highway image is illustrative, not a documented company trip.

## 2026-11-16 — Refresh SEO measurements and prioritize next work
- Collected all 28 matched LA desktop rankings, complete after bounded retries and free redirect resolution. Preserved earlier snapshots; verified their saved hashes and reconciled $0.282 in charges under the announced $0.35 ceiling.
- Verified: all 18 live pages match the saved build; status, canonical, metadata and JSON-LD checks pass. All 18 Google URL inspections report indexed. Connected Analytics reports return the registered fields; complete Search Console data ends November 14. Detailed traffic/enquiry evidence remains private.
- Next: request recrawls for revised priority pages, add verified job evidence to existing opportunities, audit local presence separately, and compare matching weekly windows. These actions remain recommended. No application code/customer action/recurring job changed; application tests were not rerun for this audit/documentation update.

## 2026-11-13 — Complete Google Analytics reporting setup
- Enabled `generate_lead` as a key event and registered event-scoped quote type, source page and link location in the existing Splendid Moving property.
- Verified: signed-in Google Admin UI, independent Treg Admin API readback, Data API metadata, and exact parameter/scope checks. Private before/after evidence and screenshots are saved; the milestone contains the completion record.
- Reports may take 24–48 hours to populate new dimension values. Treg remains read-only but can read the completed configuration. No website code change, customer test quote or paid Treg call; application tests were not rerun for this settings/documentation change.
