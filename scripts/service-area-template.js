// Renders the Service Areas directory, homepage coverage and one page per location.
// The copy and photo credits live in content/service-areas.json.
import { breadcrumb, business, canonical, origin, escapeHtml as e } from './site-data.js';
import { documentShell } from './site-template.js';

export const directoryPath = 'service-areas';
const directoryName = 'Service Areas';
const regions = [
    ['central-westside', 'Central LA and Westside', 'downtown-los-angeles'],
    ['valleys', 'San Fernando and Santa Clarita valleys', 'woodland-hills'],
    ['south-bay', 'South Bay and Southeast LA', 'long-beach'],
    ['san-gabriel', 'Glendale and San Gabriel Valley', 'pasadena'],
    ['orange-county', 'Orange County', 'huntington-beach'],
    ['inland-empire', 'Inland Empire', 'rancho-cucamonga'],
];

function areasByRegion(areas) {
    return regions.map(([id, name, coverSlug]) => ({
        id, name, coverSlug, areas: areas.filter(area => area.group === id)
            .sort((first, second) => first.name.localeCompare(second.name, 'en')),
    })).filter(region => region.areas.length);
}
export const areaPath = area => `${directoryPath}/${area.slug}`;

export function areaImage(area) {
    return { ...area.photo, src: `/assets/images/service-areas/${area.slug}.webp`, small: `/assets/images/service-areas/${area.slug}-640.webp` };
}

function areaPhoto(area, isHero = false) {
    const photo = areaImage(area);
    const sizes = isHero
        ? '(min-width: 1280px) 668px, (min-width: 900px) 54vw, calc(100vw - 48px)'
        : '(min-width: 1280px) 293px, (min-width: 1188px) 24vw, (min-width: 898px) 31vw, (min-width: 608px) 46vw, calc(100vw - 48px)';
    const responsive = photo.width > 640 ? ` srcset="${e(photo.small)} 640w, ${e(photo.src)} ${photo.width}w" sizes="${sizes}"` : '';
    return `<img src="${e(photo.src)}"${responsive} width="${photo.width}" height="${photo.height}" alt="${isHero ? e(photo.alt) : ''}" decoding="async" ${isHero ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}

function needsAttribution(area) {
    return area.photo.license.startsWith('CC BY');
}

export function renderImageCredits(areas) {
    const credits = areas.filter(needsAttribution).map(({ name, photo }) =>
        `<li><a href="${e(photo.source)}">${e(photo.title || photo.caption)}</a> by ${e(photo.author)} (${e(name)}), <a href="${e(photo.licenseUrl)}">${e(photo.license)}</a>.</li>`
    ).join('');
    const body = `<section class="content-hero"><div class="container"><h1>Image credits</h1><p class="content-deck">The Splendid Moving site uses adapted versions of these photographs.</p></div></section><div class="container article-layout"><div class="article-body"><ul>${credits}</ul><p><a href="/${directoryPath}">Back to service areas</a></p></div></div>`;
    return documentShell({ title: 'Image Credits | Splendid Moving', description: 'Credits and licenses for the service area photographs on Splendid Moving.', path: 'image-credits', body, graph: [breadcrumb('image-credits', 'Image credits')], noIndex: true });
}

function crumbs(area) {
    return `<nav class="content-crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span>${area ? `<a href="/${directoryPath}">${directoryName}</a><span aria-hidden="true">/</span><span aria-current="page">${e(area.name)}</span>` : `<span aria-current="page">${directoryName}</span>`}</nav>`;
}

function areaLinks(areas) {
    return `<ul class="area-links">${areas.map(area => `<li><a href="/${areaPath(area)}">${e(area.name)}</a></li>`).join('')}</ul>`;
}

export function renderAreaLinks(areas) {
    const groups = areasByRegion(areas).map(region => `<div><h3>${e(region.name)}</h3>${areaLinks(region.areas)}</div>`).join('');
    return `<section class="area-discovery container" lang="en"><div><h2>Where we move</h2><a href="/${directoryPath}">Browse all service areas</a></div><div class="area-discovery__groups">${groups}</div></section>`;
}

export function renderHomeAreas(areas) {
    const groups = areasByRegion(areas).map(region => {
        const featured = region.areas.find(area => area.slug === region.coverSlug) || region.areas[0];
        const image = areaImage(featured);
        const useThumbnail = image.width > 640;
        const photo = useThumbnail ? image.small : image.src;
        return `<details class="home-areas__card" data-region="${e(region.id)}">
            <summary>
                <img class="home-areas__photo" src="${e(photo)}" width="${useThumbnail ? 640 : image.width}" height="${useThumbnail ? 427 : image.height}" alt="" loading="lazy" decoding="async">
                <span class="home-areas__label"><span class="home-areas__region">${e(region.name)}</span><span class="home-areas__count">${region.areas.length} areas</span></span>
                <span class="home-areas__chevron" aria-hidden="true"></span>
            </summary>
            ${areaLinks(region.areas)}
        </details>`;
    }).join('');
    return `<section class="home-areas" id="where-we-move" lang="en" aria-labelledby="home-areas-heading">
        <div class="container">
            <div class="section__header">
                <span class="section__tag">Service areas</span>
                <h2 class="section__title" id="home-areas-heading">Where <span class="text-gradient">we move</span></h2>
                <p class="section__subtitle">Choose a region to find your city or neighborhood.</p>
            </div>
            <div class="home-areas__grid">${groups}</div>
            <p class="home-areas__all"><a href="/${directoryPath}">Browse all service areas</a></p>
        </div>
    </section>`;
}

const quoteButton = '<a class="btn btn--primary" href="/quote">Get a free quote</a>';
const phoneLink = '<a class="area-phone" href="tel:+13236452636">(323) 645-2636</a>';

function renderNote(note) {
    const reference = note.source || note.guide;
    return `<div class="area-note"><h3>${e(note.heading)}</h3><p>${e(note.text)}</p>${reference ? `<a href="${e(reference[1])}">${e(reference[0])}</a>` : ''}</div>`;
}

export function renderAreaPage(area, areas) {
    const path = areaPath(area);
    const nearby = areas.filter(other => other.group === area.group && other.slug !== area.slug);
    const photo = areaImage(area);
    const url = canonical(path);
    const servedPlace = area.neighborhood
        ? { '@type': 'Place', name: area.name, containedInPlace: { '@type': 'City', name: 'Los Angeles' } }
        : { '@type': 'City', name: area.name, containedInPlace: { '@type': 'AdministrativeArea', name: area.region } };
    const graph = [
        business,
        { '@type': 'Service', '@id': `${url}#service`, name: `Moving services for ${area.name}`, url, description: area.description, serviceType: 'Moving services', provider: { '@id': business['@id'] }, areaServed: servedPlace, image: `${origin}${photo.src}` },
        breadcrumb(path, area.name, { path: directoryPath, title: directoryName }),
    ];
    const body = `<section class="area-hero"><div class="container">${crumbs(area)}<div class="area-hero__grid">
        <div class="area-hero__copy"><h1>${e(area.heading)}</h1><p>${e(area.intro)}</p><div class="area-actions">${quoteButton}${phoneLink}</div></div>
        <figure class="area-hero__photo">${areaPhoto(area, true)}<figcaption>${e(photo.caption)}</figcaption></figure>
    </div></div></section>
    <section class="container area-planning" aria-labelledby="area-planning-heading">
        <div><h2 id="area-planning-heading">${e(area.headingDetails)}</h2><div class="area-notes">${area.notes.map(renderNote).join('')}</div></div>
        <aside class="area-checklist" aria-labelledby="area-checklist-heading"><h2 id="area-checklist-heading">${e(area.checklistHeading)}</h2><ul>${area.checklist.map(item => `<li>${e(item)}</li>`).join('')}</ul></aside>
    </section>
    <section class="container area-answer"><h2>${e(area.question)}</h2><p>${e(area.answer)}</p><a href="${e(area.service[1])}">${e(area.service[0])}</a></section>
    <section class="container area-next"><div><h2>Planning a move to or from ${e(area.name)}?</h2><p>Send your addresses, move date and item list for a quote.</p></div>${quoteButton}</section>
    <nav class="container area-related" aria-label="Other service areas"><h2><a href="/${directoryPath}">More service areas</a></h2>${areaLinks(nearby)}</nav>`;
    return documentShell({ title: `${area.heading} | Splendid Moving`, description: area.description, path, body, graph, cover: photo, stylesheet: '/styles/service-areas.css' });
}

export function renderAreaDirectory(areas) {
    const description = 'Find Splendid Moving service areas across Los Angeles, Orange County and the western Inland Empire, with local tips on parking and building access.';
    const groups = areasByRegion(areas);
    const regionLinks = `<nav class="area-directory__jump" aria-label="Jump to a region"><ul class="area-links">${groups.map(region => `<li><a href="#${region.id}">${e(region.name)}</a></li>`).join('')}</ul></nav>`;
    const sections = groups.map(region => `<section class="area-directory__region" id="${region.id}" aria-labelledby="${region.id}-heading">
        <h2 id="${region.id}-heading">${e(region.name)}</h2>
        <ul class="area-directory__grid">${region.areas.map(area => `<li><a class="area-card" href="/${areaPath(area)}">${areaPhoto(area)}<div><h3>${e(area.name)}</h3><p class="area-card__details">${e(area.directoryText)}</p></div></a></li>`).join('')}</ul>
    </section>`).join('');
    const body = `<section class="area-directory-hero"><div class="container">${crumbs()}<h1>Where we move</h1><p>Find your city or neighborhood for moving-day tips on parking, truck access and building rules.</p>${regionLinks}</div></section>
    <div class="container area-directory">${sections}<a class="area-directory__photo-credits" href="/image-credits">Photo credits</a></div>
    <section class="container area-next"><div><h2>Have your addresses handy?</h2><p>Send us the details for a quote on your route.</p></div>${quoteButton}</section>`;
    const graph = [
        business,
        { '@type': 'CollectionPage', name: directoryName, url: canonical(directoryPath), description, mainEntity: { '@type': 'ItemList', itemListElement: groups.flatMap(region => region.areas).map((area, index) => ({ '@type': 'ListItem', position: index + 1, name: area.name, url: canonical(areaPath(area)) })) } },
        breadcrumb(directoryPath, directoryName),
    ];
    return documentShell({ title: 'Moving Service Areas | Splendid Moving', description, path: directoryPath, body, graph, stylesheet: '/styles/service-areas.css' });
}
