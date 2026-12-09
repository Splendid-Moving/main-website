// Builds the existing static pages and Markdown content into a public-only deployment folder.
// Vercel still builds the root api/ functions separately; private notes and monitoring data are never copied.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { load } from 'cheerio';
import { business, origin, published, canonical, breadcrumb, jsonLd, fontLinks, escapeHtml as e } from './site-data.js';
import { renderSiteHeader } from './site-header.js';
import { contentCard, renderContentPage, renderBlogIndex } from './site-template.js';
import { areaPath, areaImage, directoryPath, renderAreaLinks, renderHomeAreas, renderAreaDirectory, renderAreaPage, renderImageCredits } from './service-area-template.js';
import { copy as quoteCopy } from './quote-copy.js';
import { routeStep } from './quote-route-step.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const catalog = JSON.parse(readFileSync(join(root, 'content/pages.json'), 'utf8'));
const areas = JSON.parse(readFileSync(join(root, 'content/service-areas.json'), 'utf8'));
const areaRelease = '2026-11-29';
const existing = [
    { file: 'index.html', path: '/', name: 'Splendid Moving', modified: areaRelease },
    { file: 'local-moving.html', path: 'local-moving', name: 'Local moving', service: 'Local moving services', modified: areaRelease },
    { file: 'long-distance-moving.html', path: 'long-distance-moving', name: 'Long-distance moving', service: 'Long-distance moving services', modified: '2026-11-18' },
    { file: 'commercial-moving.html', path: 'commercial-moving', name: 'Commercial moving', service: 'Commercial moving services', modified: '2026-11-18' },
    { file: 'quote.html', path: 'quote', name: 'Request a moving quote' },
];

const relatedByPage = {
    '/': ['apartment-movers-los-angeles', 'small-moves-los-angeles', 'packing-services-los-angeles', 'small-office-movers-los-angeles'],
    'local-moving': ['apartment-movers-los-angeles', 'small-moves-los-angeles', 'packing-services-los-angeles'],
    'commercial-moving': ['small-office-movers-los-angeles', 'blog/office-moving-checklist-los-angeles', 'blog/moving-building-coi-elevator-reservations'],
    'long-distance-moving': ['blog/long-distance-moving-inventory-checklist', 'packing-services-los-angeles', 'blog/packing-kitchen-for-a-move'],
};
const discoveryCatalog = [...catalog.pages, ...existing.filter(page => page.service).map(page => {
    const document = load(readFileSync(join(root, page.file), 'utf8'));
    return { path: page.path, kind: 'service', category: page.name, heading: page.service, summary: document('meta[name="description"]').attr('content') };
})];

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const folder of ['assets', 'styles']) cpSync(join(root, folder), join(output, folder), { recursive: true, filter: source => !source.endsWith('hero-bg.png') });
mkdirSync(join(output, 'scripts'), { recursive: true });
for (const file of ['script.js', 'i18n.js', 'analytics.js', 'moving-cost-calculator.js', 'quote-copy.js', 'quote-photos.js', 'quote-places.js', 'quote-response.js', 'quote-route-step.js', 'quote-form.js']) cpSync(join(root, 'scripts', file), join(output, 'scripts', file));

function writePage(path, html) {
    const target = join(output, `${path}.html`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
}

for (const page of existing) {
    const $ = load(readFileSync(join(root, page.file), 'utf8'));
    $('#header').replaceWith(renderSiteHeader(page.path));
    $('link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]').remove();
    $('head').prepend(fontLinks);
    $('script[src*="js.sentry-cdn.com"]').attr('defer', '');
    $('img[src="assets/images/Brand Logo.png"]').attr('src', '/assets/images/brand-logo-320.webp');
    $('.testimonial-card__source[aria-label]').attr('role', 'img');
    $('script[type="application/ld+json"]').remove();
    const graph = [business, { '@type': 'WebPage', '@id': `${canonical(page.path)}#webpage`, url: canonical(page.path), name: page.name, isPartOf: { '@id': `${origin}/#website` } }];
// Builds the existing static pages and Markdown content into a public-only deployment folder.
// Vercel still builds the root api/ functions separately; private notes and monitoring data are never copied.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { load } from 'cheerio';
import { business, origin, published, canonical, breadcrumb, jsonLd, fontLinks, escapeHtml as e } from './site-data.js';
import { renderSiteHeader } from './site-header.js';
import { contentCard, renderContentPage, renderBlogIndex } from './site-template.js';
import { areaPath, areaImage, directoryPath, renderAreaLinks, renderHomeAreas, renderAreaDirectory, renderAreaPage, renderImageCredits } from './service-area-template.js';
import { copy as quoteCopy } from './quote-copy.js';
import { routeStep } from './quote-route-step.js';

import { applyFaqs, cleanArticleHtml, fetchSanityContent, languages, readTranslations } from './sanity-content.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const catalog = JSON.parse(readFileSync(join(root, 'content/pages.json'), 'utf8'));
const sanity = process.env.SANITY_CONTENT_ENABLED === '1' ? await fetchSanityContent() : null;
const translations = sanity && readTranslations(root);
if (sanity) {
    for (const [path, article] of sanity.articles) {
        const { title, heading, description, summary, category } = article;
        const fields = { title, heading, description, summary };
        if (category?.trim()) fields.category = category;
        const page = catalog.pages.find(entry => entry.path === path);
        if (page) Object.assign(page, fields);
        else catalog.pages.push({
            path, kind: 'article', category: 'Moving guides', related: [],
            cta: 'Get a moving quote', ...fields,
        });
    }
}
const areas = JSON.parse(readFileSync(join(root, 'content/service-areas.json'), 'utf8'));
const areaRelease = '2026-11-29';
const existing = [
    { file: 'index.html', path: '/', name: 'Splendid Moving', modified: areaRelease },
    { file: 'local-moving.html', path: 'local-moving', name: 'Local moving', service: 'Local moving services', modified: areaRelease },
    { file: 'long-distance-moving.html', path: 'long-distance-moving', name: 'Long-distance moving', service: 'Long-distance moving services', modified: '2026-11-18' },
    { file: 'commercial-moving.html', path: 'commercial-moving', name: 'Commercial moving', service: 'Commercial moving services', modified: '2026-11-18' },
    { file: 'quote.html', path: 'quote', name: 'Request a moving quote' },
];

const relatedByPage = {
    '/': ['apartment-movers-los-angeles', 'small-moves-los-angeles', 'packing-services-los-angeles', 'small-office-movers-los-angeles'],
    'local-moving': ['apartment-movers-los-angeles', 'small-moves-los-angeles', 'packing-services-los-angeles'],
    'commercial-moving': ['small-office-movers-los-angeles', 'blog/office-moving-checklist-los-angeles', 'blog/moving-building-coi-elevator-reservations'],
    'long-distance-moving': ['blog/long-distance-moving-inventory-checklist', 'packing-services-los-angeles', 'blog/packing-kitchen-for-a-move'],
};
const discoveryCatalog = [...catalog.pages, ...existing.filter(page => page.service).map(page => {
    const document = load(readFileSync(join(root, page.file), 'utf8'));
    return { path: page.path, kind: 'service', category: page.name, heading: page.service, summary: document('meta[name="description"]').attr('content') };
})];

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
for (const folder of ['assets', 'styles']) cpSync(join(root, folder), join(output, folder), { recursive: true, filter: source => !source.endsWith('hero-bg.png') });
mkdirSync(join(output, 'scripts'), { recursive: true });
for (const file of ['script.js', 'i18n.js', 'analytics.js', 'moving-cost-calculator.js', 'quote-copy.js', 'quote-photos.js', 'quote-places.js', 'quote-response.js', 'quote-route-step.js', 'quote-form.js']) cpSync(join(root, 'scripts', file), join(output, 'scripts', file));

function writePage(path, html) {
    const target = join(output, `${path}.html`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
}

for (const page of existing) {
    const $ = load(readFileSync(join(root, page.file), 'utf8'));
    if (sanity) applyFaqs($, sanity.faqs, translations);
    $('#header').replaceWith(renderSiteHeader(page.path));
    $('link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]').remove();
    $('head').prepend(fontLinks);
    $('script[src*="js.sentry-cdn.com"]').attr('defer', '');
    $('img[src="assets/images/Brand Logo.png"]').attr('src', '/assets/images/brand-logo-320.webp');
    $('.testimonial-card__source[aria-label]').attr('role', 'img');
    $('script[type="application/ld+json"]').remove();
    const graph = [business, { '@type': 'WebPage', '@id': `${canonical(page.path)}#webpage`, url: canonical(page.path), name: page.name, isPartOf: { '@id': `${origin}/#website` } }];
    if (page.path === '/') graph.push({ '@type': 'WebSite', '@id': `${origin}/#website`, url: `${origin}/`, name: 'Splendid Moving', publisher: { '@id': business['@id'] } });
    else graph.push(breadcrumb(page.path, page.name));
    if (page.service) graph.push({ '@type': 'Service', name: page.service, url: canonical(page.path), provider: { '@id': business['@id'] }, areaServed: { '@type': 'City', name: 'Los Angeles' } });
    $('head').append(jsonLd(graph));
    $('meta[property="twitter:url"]').attr('content', canonical(page.path));
    $('meta[property="og:image"][content$="hero-bg.png"]').attr('content', business.image);
    $('head').append('<link rel="stylesheet" href="/styles/content.css"><link rel="alternate" type="application/rss+xml" title="Splendid Moving guides" href="/feed.xml">');
    if (page.path === '/') {
        $('head').append('<link rel="preload" as="image" href="/assets/images/hero-mobile.webp" media="(max-width: 767px)"><link rel="preload" as="image" href="/assets/images/hero-desktop.webp" media="(min-width: 768px)">');
        $('.pricing__note').after('<p class="pricing__guide"><a href="/blog/how-much-do-movers-cost-los-angeles" data-i18n="pricing.guide">How the minimum and other charges affect your moving quote</a></p>');
    }
    if (page.path !== 'quote') {
        $('.footer__column').first().find('ul').append('<li><a href="/blog" data-i18n="nav.guides">Moving guides</a></li>');
        $('.footer__column').first().find('ul').append(`<li><a href="/${directoryPath}" lang="en">Service areas</a></li>`);
        const related = relatedByPage[page.path] || relatedByPage['local-moving'];
        const cards = related.map(path => catalog.pages.find(item => item.path === path)).map(contentCard).join('');
        const relatedSection = `<section class="related-reads container" lang="en"><h2>${page.path === '/' ? 'Find the help your move needs' : 'Work out the details of your move'}</h2><div class="reading-grid${page.path === '/' ? ' reading-grid--services' : ''}">${cards}</div><p class="related-reads__all"><a href="/blog">Browse all moving guides</a></p></section>`;
        if (page.path === '/') $('#faq').before(relatedSection);
        else $('main').append(relatedSection);
    }
    if (page.path === '/') $('#faq').after(renderHomeAreas(areas));
    if (page.path === 'quote') $('#quote-step').html(routeStep(key => e(quoteCopy.en[key])));
    if (page.path === 'local-moving') $('main').append(renderAreaLinks(areas));
    writePage(page.file.replace('.html', ''), $.html());
}

for (const page of catalog.pages) {
    if (!/^(blog\/)?[a-z0-9-]+$/.test(page.path)) throw new Error(`Invalid content path: ${page.path}`);
    const article = sanity?.articles.get(page.path);
    let markdown = article?.markdown;
    if (markdown === undefined) {
        const source = resolve(root, 'content', page.body);
        if (!source.startsWith(`${join(root, 'content')}/`)) throw new Error('Content source escapes its folder');
        markdown = readFileSync(source, 'utf8');
    }
    if (/^#\s/m.test(markdown)) throw new Error(`Article body must not repeat the page H1: ${page.body}`);
    const html = marked.parse(markdown, { gfm: true });
    const wordCount = markdown.split(/\s+/).filter(Boolean).length;
    writePage(page.path, renderContentPage(page, article ? cleanArticleHtml(html) : html, discoveryCatalog, catalog.published, wordCount));
}
if (sanity) {
    for (const language of languages) {
        writeFileSync(join(output, 'assets/data/translations', `${language}.json`), JSON.stringify(translations[language]));
    }
}
writePage('blog', renderBlogIndex(catalog.pages, catalog.published));

writePage(directoryPath, renderAreaDirectory(areas));
writePage('image-credits', renderImageCredits(areas));
for (const area of areas) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(area.slug)) throw new Error(`Invalid service area slug: ${area.slug}`);
    writePage(areaPath(area), renderAreaPage(area, areas));
}

const publicPages = [
    ...existing,
    { path: 'blog' },
    ...catalog.pages,
    { path: directoryPath, modified: areaRelease },
    ...areas.map(area => ({ path: areaPath(area), modified: area.modified || areaRelease, image: areaImage(area) })),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${publicPages.map(({ path, image, modified = published }) => {
    return `  <url><loc>${e(canonical(path))}</loc><lastmod>${modified}</lastmod>${image ? `<image:image><image:loc>${e(`${origin}${image.src}`)}</image:loc></image:image>` : ''}</url>`;
}).join('\n')}\n</urlset>\n`;
writeFileSync(join(output, 'sitemap.xml'), sitemap);
writeFileSync(join(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
const feed = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Splendid Moving guides</title><link>${origin}/blog</link><description>Practical moving guides for Los Angeles.</description><language>en-us</language>${catalog.pages.filter(page => page.kind === 'article').map(page => `<item><title>${e(page.heading)}</title><link>${canonical(page.path)}</link><guid isPermaLink="true">${canonical(page.path)}</guid><description>${e(page.description)}</description><pubDate>${new Date(`${catalog.published}T00:00:00Z`).toUTCString()}</pubDate></item>`).join('')}</channel></rss>\n`;
writeFileSync(join(output, 'feed.xml'), feed);
console.log(`Built ${publicPages.length} sitemap pages, image credits and RSS feed in dist/.`);
    if (page.path === '/') graph.push({ '@type': 'WebSite', '@id': `${origin}/#website`, url: `${origin}/`, name: 'Splendid Moving', publisher: { '@id': business['@id'] } });
    else graph.push(breadcrumb(page.path, page.name));
    if (page.service) graph.push({ '@type': 'Service', name: page.service, url: canonical(page.path), provider: { '@id': business['@id'] }, areaServed: { '@type': 'City', name: 'Los Angeles' } });
    $('head').append(jsonLd(graph));
    $('meta[property="twitter:url"]').attr('content', canonical(page.path));
    $('meta[property="og:image"][content$="hero-bg.png"]').attr('content', business.image);
    $('head').append('<link rel="stylesheet" href="/styles/content.css"><link rel="alternate" type="application/rss+xml" title="Splendid Moving guides" href="/feed.xml">');
    if (page.path === '/') {
        $('head').append('<link rel="preload" as="image" href="/assets/images/hero-mobile.webp" media="(max-width: 767px)"><link rel="preload" as="image" href="/assets/images/hero-desktop.webp" media="(min-width: 768px)">');
        $('.pricing__note').after('<p class="pricing__guide"><a href="/blog/how-much-do-movers-cost-los-angeles" data-i18n="pricing.guide">How the minimum and other charges affect your moving quote</a></p>');
    }
    if (page.path !== 'quote') {
        $('.footer__column').first().find('ul').append('<li><a href="/blog" data-i18n="nav.guides">Moving guides</a></li>');
        $('.footer__column').first().find('ul').append(`<li><a href="/${directoryPath}" lang="en">Service areas</a></li>`);
        const related = relatedByPage[page.path] || relatedByPage['local-moving'];
        const cards = related.map(path => catalog.pages.find(item => item.path === path)).map(contentCard).join('');
        const relatedSection = `<section class="related-reads container" lang="en"><h2>${page.path === '/' ? 'Find the help your move needs' : 'Work out the details of your move'}</h2><div class="reading-grid${page.path === '/' ? ' reading-grid--services' : ''}">${cards}</div><p class="related-reads__all"><a href="/blog">Browse all moving guides</a></p></section>`;
        if (page.path === '/') $('#faq').before(relatedSection);
        else $('main').append(relatedSection);
    }
    if (page.path === '/') $('#faq').after(renderHomeAreas(areas));
    if (page.path === 'quote') $('#quote-step').html(routeStep(key => e(quoteCopy.en[key])));
    if (page.path === 'local-moving') $('main').append(renderAreaLinks(areas));
    writePage(page.file.replace('.html', ''), $.html());
}

for (const page of catalog.pages) {
    if (!/^(blog\/)?[a-z0-9-]+$/.test(page.path)) throw new Error(`Invalid content path: ${page.path}`);
    const source = resolve(root, 'content', page.body);
    if (!source.startsWith(`${join(root, 'content')}/`)) throw new Error('Content source escapes its folder');
    const markdown = readFileSync(source, 'utf8');
    if (/^#\s/m.test(markdown)) throw new Error(`Article body must not repeat the page H1: ${page.body}`);
    const html = marked.parse(markdown, { gfm: true });
    const wordCount = markdown.split(/\s+/).filter(Boolean).length;
    writePage(page.path, renderContentPage(page, html, discoveryCatalog, catalog.published, wordCount));
}
writePage('blog', renderBlogIndex(catalog.pages, catalog.published));

writePage(directoryPath, renderAreaDirectory(areas));
writePage('image-credits', renderImageCredits(areas));
for (const area of areas) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(area.slug)) throw new Error(`Invalid service area slug: ${area.slug}`);
    writePage(areaPath(area), renderAreaPage(area, areas));
}

const publicPages = [
    ...existing,
    { path: 'blog' },
    ...catalog.pages,
    { path: directoryPath, modified: areaRelease },
    ...areas.map(area => ({ path: areaPath(area), modified: area.modified || areaRelease, image: areaImage(area) })),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${publicPages.map(({ path, image, modified = published }) => {
    return `  <url><loc>${e(canonical(path))}</loc><lastmod>${modified}</lastmod>${image ? `<image:image><image:loc>${e(`${origin}${image.src}`)}</image:loc></image:image>` : ''}</url>`;
}).join('\n')}\n</urlset>\n`;
writeFileSync(join(output, 'sitemap.xml'), sitemap);
writeFileSync(join(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
const feed = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Splendid Moving guides</title><link>${origin}/blog</link><description>Practical moving guides for Los Angeles.</description><language>en-us</language>${catalog.pages.filter(page => page.kind === 'article').map(page => `<item><title>${e(page.heading)}</title><link>${canonical(page.path)}</link><guid isPermaLink="true">${canonical(page.path)}</guid><description>${e(page.description)}</description><pubDate>${new Date(`${catalog.published}T00:00:00Z`).toUTCString()}</pubDate></item>`).join('')}</channel></rss>\n`;
writeFileSync(join(output, 'feed.xml'), feed);
console.log(`Built ${publicPages.length} sitemap pages, image credits and RSS feed in dist/.`);
