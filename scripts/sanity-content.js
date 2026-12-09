import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'cheerio';

export const projectId = 'xfehsq1r';
export const dataset = 'production';
export const languages = ['ko', 'es'];
export const faqSelector = '[data-i18n*="faq.q"][data-i18n$=".question"]';
export const faqFiles = ['index.html', 'local-moving.html', 'long-distance-moving.html', 'commercial-moving.html'];

export function readTranslations(root) {
    return Object.fromEntries(languages.map(language => [
        language, JSON.parse(readFileSync(join(root, 'assets/data/translations', `${language}.json`), 'utf8')),
    ]));
}

export function applyFaqs($, faqs, translations) {
    $(faqSelector).each((_, element) => {
        const question = $(element);
        const key = question.attr('data-i18n').replace(/\.question$/, '');
        const faq = faqs.get(key);
        if (!faq) return;
        question.text(faq.en.question);
        $(`[data-i18n="${key}.answer"]`).text(faq.en.answer);
        for (const language of languages) {
            if (!faq[language]) continue;
            translations[language][`${key}.question`] = faq[language].question;
            translations[language][`${key}.answer`] = faq[language].answer;
        }
    });
}

const articleTags = new Set('a blockquote br code del em h2 h3 h4 h5 h6 hr img li ol p pre strong table tbody td th thead tr ul guide-panel moving-cost-calculator'.split(' '));
const articleAttributes = {
    a: ['href', 'title'], img: ['src', 'alt', 'title'], ol: ['start'],
    td: ['align'], th: ['align'], 'guide-panel': ['name'],
};

export function cleanArticleHtml(html) {
    const $ = load(html, {}, false);
    $('*').each((_, element) => {
        const tag = element.tagName;
        if (!articleTags.has(tag)) {
            $(element).remove();
            return;
        }
        for (const [attribute, value] of Object.entries(element.attribs)) {
            const allowed = articleAttributes[tag]?.includes(attribute);
            const isUrl = attribute === 'href' || attribute === 'src';
            if (!allowed || (isUrl && !['https:', 'http:', 'mailto:'].includes(URL.parse(value, 'https://splendidmoving.com')?.protocol))) {
                $(element).removeAttr(attribute);
            }
        }
    });
    return $.html();
}

export async function fetchSanityContent() {
    const url = new URL(`https://${projectId}.api.sanity.io/v2026-12-09/data/query/${dataset}`);
    url.searchParams.set('perspective', 'published');
    url.searchParams.set('query', '*[_type in ["movingArticle", "movingFaq"]]');
    const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`Sanity content request failed (${response.status})`);
    const { result } = await response.json();
    if (!Array.isArray(result)) throw new Error('Sanity returned an invalid content response');

    const articles = new Map();
    const faqs = new Map();
    for (const document of result) {
        if (document._type === 'movingArticle') {
            const { path, title, heading, description, summary, markdown } = document;
            if (!/^blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ||
                ![title, heading, description, summary, markdown].every(value => typeof value === 'string' && value.trim()) ||
                articles.has(path)) throw new Error(`Invalid or duplicate Sanity article: ${path}`);
            articles.set(path, document);
        } else {
            const { key, en, ko, es } = document;
            const validCopy = copy => [copy?.question, copy?.answer].every(value => typeof value === 'string' && value.trim());
            if (!/^(?:(?:local|commercial|longDistance)\.)?faq\.q[1-9]\d*$/.test(key) ||
                !validCopy(en) || [ko, es].some(copy => copy && !validCopy(copy)) || faqs.has(key)) {
                throw new Error(`Invalid or duplicate Sanity FAQ: ${key}`);
            }
            faqs.set(key, document);
        }
    }
    return { articles, faqs };
}

export function seedSanityContent(root, catalog) {
    const translations = readTranslations(root);
    const articles = catalog.pages.filter(page => page.kind === 'article').map(page => ({
        _id: `movingArticle.${page.path.slice('blog/'.length)}`,
        _type: 'movingArticle',
        path: page.path,
        title: page.title,
        heading: page.heading,
        description: page.description,
        summary: page.summary,
        category: page.category,
        markdown: readFileSync(join(root, 'content', page.body), 'utf8'),
    }));
    const faqs = faqFiles.flatMap(file => {
        const $ = load(readFileSync(join(root, file), 'utf8'));
        const clean = element => element.text().replace(/\s+/g, ' ').trim();
        return $(faqSelector).map((_, element) => {
            const question = $(element);
            const key = question.attr('data-i18n').replace(/\.question$/, '');
            return {
                _id: `movingFaq.${key}`,
                _type: 'movingFaq',
                key,
                en: { question: clean(question), answer: clean($(`[data-i18n="${key}.answer"]`)) },
                ...Object.fromEntries(languages.map(language => [language, {
                    question: translations[language][`${key}.question`],
                    answer: translations[language][`${key}.answer`],
                }])),
            };
        }).get();
    });
    return [...articles, ...faqs];
}

if (process.argv[2] === '--export') {
    const root = fileURLToPath(new URL('../', import.meta.url));
    const catalog = JSON.parse(readFileSync(join(root, 'content/pages.json'), 'utf8'));
    for (const document of seedSanityContent(root, catalog)) console.log(JSON.stringify(document));
}
