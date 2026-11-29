// Builds the shared navigation from the homepage header.
// Interior pages show the compact style immediately and link back to homepage sections.
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';

const homepage = load(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
const homepageHeader = homepage.html(homepage('#header'));

export function renderSiteHeader(path) {
    const $ = load(homepageHeader, null, false);
    const isHome = path === '/';
    const header = $('#header');

    if (!isHome) {
        header.addClass('header--solid');
        $('.nav__menu a[href^="#"]').each((_, link) => {
            $(link).attr('href', `/${$(link).attr('href')}`);
        });
    }
    if (path === 'quote') $('.nav__cta').attr('href', '#quote-form');
    return $.html();
}
