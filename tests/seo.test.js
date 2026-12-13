// Checks the public SEO publishing contract rather than private template details.
// All checks are local and must not send analytics, API requests, or customer messages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { load } from 'cheerio';

test('the SEO build publishes useful pages, linked metadata and a complete sitemap', () => {
    execFileSync(process.execPath, ['scripts/build-site.js'], { stdio: 'pipe' });
    const catalog = JSON.parse(readFileSync('content/pages.json', 'utf8'));
    assert.equal(catalog.pages.filter(page => page.kind === 'article').length, 8);
    assert.equal(catalog.pages.filter(page => page.kind === 'service').length, 4);
    const sitemap = load(readFileSync('dist/sitemap.xml', 'utf8'), { xmlMode: true });
    const urls = sitemap('loc').map((_, node) => sitemap(node).text()).get();
    const areas = JSON.parse(readFileSync('content/service-areas.json', 'utf8'));
    assert.equal(urls.length, 20 + areas.length);
    assert.equal(new Set(urls).size, urls.length);
    const titles = new Set();
    const descriptions = new Set();
    for (const page of catalog.pages) {
        const html = readFileSync(`dist/${page.path}.html`, 'utf8');
        const $ = load(html);
        assert.equal($('main h1').length, 1, page.path);
        assert.equal($('link[rel="canonical"]').attr('href'), `https://splendidmoving.com/${page.path}`);
        assert.ok(urls.includes(`https://splendidmoving.com/${page.path}`));
        assert.ok(!titles.has($('title').text()), `duplicate title: ${page.path}`);
        titles.add($('title').text());
        const description = $('meta[name="description"]').attr('content');
        assert.ok(description && !descriptions.has(description), page.path);
        descriptions.add(description);
        assert.ok($('main a[href="/quote"]').length, page.path);
        const types = [];
        $('script[type="application/ld+json"]').each((_, node) => {
            const data = JSON.parse($(node).text());
            types.push(...(data['@graph'] || [data]).map(item => item['@type']));
        });
        assert.ok(types.includes('BreadcrumbList'), page.path);
        assert.ok(types.includes(page.kind === 'article' ? 'BlogPosting' : 'Service'), page.path);
    }
    assert.match(readFileSync('dist/feed.xml', 'utf8'), /<rss/);
    assert.ok(!existsSync('dist/.env'));
    assert.ok(!existsSync('dist/seo'));
    assert.ok(!existsSync('dist/content'));
    assert.ok(!existsSync('dist/tests'));
});

test('the opening quote step is in the published HTML before Google Places loads', () => {
    const $ = load(readFileSync('dist/quote.html', 'utf8'));
    assert.equal($('#quote-step h1').text(), 'Where are you moving?');
    assert.equal($('#quote-step gmp-place-autocomplete').length, 2);
    assert.equal($('#quote-step [data-manual-address]').length, 2);
    assert.equal($('#quote-progress-label').text(), 'Step 1 of 9');
    assert.equal($('script[src^="https://maps.googleapis.com/"]').length, 0);
});

test('each requested service area is discoverable and describes the right place', () => {
    const directory = load(readFileSync('dist/service-areas.html', 'utf8'));
    const sitemap = load(readFileSync('dist/sitemap.xml', 'utf8'), { xmlMode: true });
    const home = load(readFileSync('dist/index.html', 'utf8'));
    const local = load(readFileSync('dist/local-moving.html', 'utf8'));
    const areas = JSON.parse(readFileSync('content/service-areas.json', 'utf8'));
    const requested = ['rancho-cucamonga', 'north-hollywood', 'woodland-hills', 'santa-clarita', 'sherman-oaks', 'anaheim', 'huntington-beach', 'santa-monica'];
    assert.ok(requested.every(slug => areas.some(area => area.slug === slug)));
    assert.equal(directory('.area-card').length, areas.length);
    assert.equal(directory('.area-directory__jump a').length, 6);
    assert.equal(home('#faq').next().attr('id'), 'where-we-move');
    assert.equal(home('main > :last-child').attr('id'), 'where-we-move');
    assert.equal(home('#where-we-move details > summary img').length, 6);
    assert.equal(home('#where-we-move a[href^="/service-areas/"]').length, areas.length);
    assert.equal(directory('a[href="/service-areas/rancho-mirage"]').length, 0);
    assert.ok(!existsSync('dist/service-areas/rancho-mirage.html'));
    assert.equal(sitemap('loc').filter((_, node) => sitemap(node).text().endsWith('/rancho-mirage')).length, 0);
    const descriptions = new Set();
    for (const { slug, name, neighborhood, group, photo } of areas) {
        const path = `/service-areas/${slug}`;
        const url = `https://splendidmoving.com${path}`;
        const $ = load(readFileSync(`dist${path}.html`, 'utf8'));
        assert.ok(directory(`#${group} a[href="${path}"]`).length, path);
        assert.ok(home(`main a[href="${path}"]`).length, path);
        assert.ok(local(`main a[href="${path}"]`).length, path);
        assert.equal($('main h1').length, 1, path);
        assert.equal($('link[rel="canonical"]').attr('href'), url);
        const description = $('meta[name="description"]').attr('content');
        assert.ok(description?.includes(name) || (slug === 'downtown-los-angeles' && description?.includes('Downtown LA')), path);
        assert.ok(!descriptions.has(description), path);
        descriptions.add(description);
        const hero = $('.area-hero img');
        assert.ok(hero.attr('alt'), path);
        if (photo.width > 640) assert.match(hero.attr('srcset'), /-640\.webp 640w/, path);
        const sitemapEntry = sitemap('url').filter((_, node) => sitemap(node).children('loc').text() === url);
        assert.equal(sitemapEntry.length, 1, path);
        assert.equal(sitemapEntry.find('image\\:loc').text(), `https://splendidmoving.com${hero.attr('src')}`, path);
        assert.ok($('main a[href="/quote"]').length, path);
        const graph = JSON.parse($('script[type="application/ld+json"]').text())['@graph'];
        const service = graph.find(node => node['@type'] === 'Service');
        assert.equal(service.areaServed.name, name);
        assert.equal(service.areaServed['@type'], neighborhood ? 'Place' : 'City');
        const crumbs = graph.find(node => node['@type'] === 'BreadcrumbList');
        assert.equal(crumbs.itemListElement[1].item, 'https://splendidmoving.com/service-areas');
    }
});

test('public pages share the homepage header and only the directory links to photo credits', () => {
    const sitemap = load(readFileSync('dist/sitemap.xml', 'utf8'), { xmlMode: true });
    const paths = sitemap('url > loc').map((_, node) => new URL(sitemap(node).text()).pathname).get();
    const home = load(readFileSync('dist/index.html', 'utf8'));
    const expectedLinks = home('#nav-menu a').map((_, node) => {
        const href = home(node).attr('href');
        return href.startsWith('#') ? `/${href}` : href;
    }).get();

    for (const path of [...paths, '/image-credits']) {
        const $ = load(readFileSync(path === '/' ? 'dist/index.html' : `dist${path}.html`, 'utf8'));
        assert.equal($('#header').length, 1, path);
        assert.equal($('#header').hasClass('header--solid'), path !== '/', path);
        assert.equal($('#header .nav__logo img').attr('src'), '/assets/images/brand-logo-wide.webp');
        assert.equal($('#nav-toggle').attr('aria-controls'), 'nav-menu');
        if (path !== '/') assert.deepEqual($('#nav-menu a').map((_, node) => $(node).attr('href')).get(), expectedLinks, path);
        assert.equal($('#header .nav__cta').attr('href'), path === '/quote' ? '#quote-form' : '/quote');
        assert.equal($('main .area-hero__photo a, main .service-hero-photo a, main .area-credits').length, 0, path);
        assert.equal($('footer a[href="/image-credits"]').length, 0, path);
        assert.equal($('main a[href="/image-credits"]').length, path === '/service-areas' ? 1 : 0, path);
    }

    const credits = load(readFileSync('dist/image-credits.html', 'utf8'));
    assert.equal(credits('meta[name="robots"]').attr('content'), 'noindex');
    const areas = JSON.parse(readFileSync('content/service-areas.json', 'utf8'));
    assert.equal(credits('main a[href^="https://creativecommons.org/"]').length, areas.filter(area => area.photo.license.startsWith('CC BY')).length);
});

test('published internal links and anchors resolve to actual public pages', () => {
    execFileSync(process.execPath, ['scripts/validate-site.js'], { stdio: 'pipe' });
});

test('guides expose their related parent services as navigation links', () => {
    for (const [guide, parent] of [['office-moving-checklist-los-angeles', 'commercial-moving'], ['long-distance-moving-inventory-checklist', 'long-distance-moving']]) {
        const $ = load(readFileSync(`dist/blog/${guide}.html`, 'utf8'));
        assert.ok($(`.related-reads a[href="/${parent}"]`).length, `${guide} must expose its related ${parent} service`);
    }
});

test('business markup has no self-serving review scores and hero payloads stay small', () => {
    const $ = load(readFileSync('dist/index.html', 'utf8'));
    const nodes = [];
    $('script[type="application/ld+json"]').each((_, element) => {
        const data = JSON.parse($(element).text());
        nodes.push(...(data['@graph'] || [data]));
    });
    const business = nodes.find(node => node['@type'] === 'MovingCompany');
    assert.ok(business);
    assert.equal(business.aggregateRating, undefined);
    assert.equal(business.review, undefined);
    assert.equal(business['@id'], 'https://splendidmoving.com/#business');
    for (const file of ['hero-desktop.webp', 'hero-mobile.webp']) {
        assert.ok(readFileSync(`dist/assets/images/${file}`).length < 500000, file);
    }
    assert.match(readFileSync('dist/styles/styles.css', 'utf8'), /hero-mobile\.webp/);
});

test('legacy page redirects retain relevant replacements', () => {
    const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
    const expected = {
        '/our-services': '/#services',
        '/contacts': '/quote',
        '/residental-moving': '/local-moving',
        '/about-company': '/#about',
        '/service-areas/rancho-mirage': '/service-areas/rancho-cucamonga',
    };
    for (const [source, destination] of Object.entries(expected)) {
        assert.ok(config.redirects.some(rule => rule.source === source && rule.destination === destination && rule.permanent), source);
    }
});


test('service question panels have one visible heading and a valid section label', () => {
    for (const slug of ['apartment-movers-los-angeles', 'small-office-movers-los-angeles', 'packing-services-los-angeles']) {
        const $ = load(readFileSync(`dist/${slug}.html`, 'utf8'));
        const panel = $('.guide-panel--questions');
        const label = panel.attr('aria-labelledby');
        assert.equal(panel.length, 1);
        assert.ok(label && $(`[id="${label}"]`).length === 1, `${slug} needs a unique question heading`);
        const title = $(`[id="${label}"]`).text();
        assert.equal($('h2').filter((_, heading) => $(heading).text() === title).length, 1, `${slug} repeats its question heading`);
        assert.ok(!panel.children('h2').length, `${slug} must use the existing section heading`);
    }
});

// The reviews page checks read the build made by the first test in this file.
const reviews = JSON.parse(readFileSync('content/reviews.json', 'utf8'));
const reviewsPage = () => load(readFileSync('dist/reviews.html', 'utf8'));
const builtHome = () => load(readFileSync('dist/index.html', 'utf8'));

test('the reviews page is published with one heading, a canonical URL and a sitemap entry', () => {
    const page = reviewsPage();
    const home = builtHome();
    assert.equal(page('main h1').length, 1);
    assert.equal(page('link[rel="canonical"]').attr('href'), 'https://splendidmoving.com/reviews');
    assert.match(readFileSync('dist/sitemap.xml', 'utf8'), /<loc>https:\/\/splendidmoving\.com\/reviews<\/loc>/);
    assert.ok(page('main a[href="/quote"]').length);
});

test('visitors can switch between all reviews, Google, Yelp and Reddit', () => {
    const page = reviewsPage();
    const home = builtHome();
    const tabs = page('[role="tab"]').map((_, tab) => page(tab).attr('data-source')).get();
    assert.deepEqual(tabs, ['all', 'google', 'yelp', 'reddit']);
    for (const source of ['google', 'yelp', 'reddit']) assert.equal(page(`section#${source}`).length, 1, source);
});

test('Google and Yelp cards on the reviews page are the same reviews the homepage shows', () => {
    const page = reviewsPage();
    const home = builtHome();
    for (const source of ['Google', 'Yelp']) {
        const homeCount = home(`.testimonial-card__source[aria-label="Posted on ${source}"]`).length;
        assert.ok(homeCount > 0, source);
        assert.equal(page(`section#${source.toLowerCase()} .testimonial-card`).length, homeCount, source);
    }
});

test('every Reddit thread is rebuilt with its question, quoted comments and a link to the real thread', () => {
    const page = reviewsPage();
    const home = builtHome();
    const threads = page('#reddit .reddit-thread');
    assert.equal(threads.length, reviews.redditThreads.length);
    reviews.redditThreads.forEach((thread, index) => {
        const card = threads.eq(index);
        assert.equal(card.find('.reddit-thread__title').text().trim(), thread.title);
        assert.ok(card.find(`a[href="${thread.url}"]`).length, thread.url);
        assert.ok(thread.url.startsWith('https://www.reddit.com/r/'), thread.url);
        for (const comment of thread.comments) assert.ok(card.find(`a[href="${comment.url}"]`).length, comment.url);
        assert.ok(card.text().includes(thread.comments[0].text.split('\n')[0].slice(0, 60)), thread.url);
    });
});

test('the homepage links its review entry points to the reviews page and shows Reddit', () => {
    const page = reviewsPage();
    const home = builtHome();
    assert.equal(home('.nav__menu a[data-i18n="nav.reviews"]').attr('href'), '/reviews');
    assert.equal(home('.proof__link').attr('href'), '/reviews');
    assert.equal(home('.rating-card[href="/reviews#reddit"]').length, 1);
    assert.equal(home('.proof__card[href="/reviews#reddit"] [data-reddit-thread-count]').text(), String(reviews.redditThreads.length));
    assert.equal(home('.rating-card .rating-card__arrow').length, home('.rating-card').length);
    assert.match(home('.rating-card[href="/reviews#reddit"]').text(), new RegExp(`${reviews.redditThreads.length}\\s+Reddit threads`));
});

test('each Reddit thread highlights its key praise and every Splendid mention for quick skimming', () => {
    const page = reviewsPage();
    const chosen = [];
    const collect = comments => comments.forEach(comment => { chosen.push(...(comment.highlights || [])); collect(comment.replies); });
    reviews.redditThreads.forEach(thread => collect(thread.comments));
    const marked = page('#reddit mark.reddit-highlight').map((_, mark) => page(mark).text()).get();
    assert.deepEqual(marked.sort(), chosen.sort());
    page('#reddit .reddit-thread').each((_, thread) => assert.ok(page(thread).find('mark.reddit-highlight').length, page(thread).find('h3').text()));
    page('#reddit .reddit-comment__body').each((_, body) => {
        const plainMentions = page(body).text().match(/splendid/gi)?.length || 0;
        assert.equal(page(body).find('.brand-mention').length, plainMentions);
    });
});

test('every published page has the chat button and the scroll-to-top button', () => {
    const pages = readdirSync('dist', { recursive: true }).filter(file => String(file).endsWith('.html'));
    assert.ok(pages.length > 40);
    for (const file of pages) {
        const page = load(readFileSync(`dist/${file}`, 'utf8'));
        assert.equal(page('a.chat-fab[href="https://hello.splendidmoving.com"]').length, 1, file);
        assert.equal(page('#scroll-top').length, 1, file);
        assert.equal(page('script[src$="scripts/script.js"]').length, 1, `${file} must load script.js, which shows the scroll button`);
    }
});
