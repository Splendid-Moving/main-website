// Renders the /reviews page: Google and Yelp cards copied from the homepage carousel, plus rebuilt Reddit threads.
// Reddit quotes come word for word from content/reviews.json; the homepage stays the single source for Google/Yelp cards.
import { load } from 'cheerio';
import { business, canonical, breadcrumb, escapeHtml as e } from './site-data.js';
import { documentShell } from './site-template.js';

export const reviewsPath = 'reviews';

export const redditLogo = '<svg class="brand-reddit" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#FF4500"/><path d="M10.2 7.6 11 4.4l2.3.5" fill="none" stroke="#fff" stroke-width=".8" stroke-linecap="round"/><circle cx="13.9" cy="5" r="1.05" fill="#fff"/><circle cx="4.8" cy="9.9" r="1.35" fill="#fff"/><circle cx="15.2" cy="9.9" r="1.35" fill="#fff"/><ellipse cx="10" cy="12" rx="5.4" ry="3.7" fill="#fff"/><circle cx="8" cy="11.4" r=".85" fill="#FF4500"/><circle cx="12" cy="11.4" r=".85" fill="#FF4500"/><path d="M8.1 13.4q1.9 1.2 3.8 0" fill="none" stroke="#FF4500" stroke-width=".7" stroke-linecap="round"/></svg>';

const upvoteIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3 3.5 10H7v7h6v-7h3.5z" fill="currentColor"/></svg>';
const commentIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const outsideIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const monthYear = isoDate => new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const fullDate = isoDate => new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const paragraphs = html => html.split(/\n{2,}/).map(part => `<p>${part.replace(/\n/g, '<br>')}</p>`).join('');
const markMentions = text => e(text).replace(/\bsplendid(?: moving| movers)?/gi, name => `<strong class="brand-mention">${name}</strong>`);

// Wraps the hand-picked praise in highlighter marks so a skimmer sees the point of each comment.
// Each highlight must appear exactly once in the quote; a typo stops the build instead of silently showing nothing.
function commentHtml(comment) {
    const highlights = comment.highlights || [];
    const ranges = highlights.map(phrase => {
        const start = comment.text.indexOf(phrase);
        if (start < 0 || comment.text.indexOf(phrase, start + 1) >= 0 || phrase.includes('\n')) throw new Error(`Highlight must match one line of the quote exactly once: "${phrase}" (${comment.url})`);
        return { start, end: start + phrase.length };
    }).sort((first, second) => first.start - second.start);
    let html = '';
    let position = 0;
    for (const range of ranges) {
        if (range.start < position) throw new Error(`Highlights overlap in ${comment.url}`);
        html += markMentions(comment.text.slice(position, range.start));
        html += `<mark class="reddit-highlight">${markMentions(comment.text.slice(range.start, range.end))}</mark>`;
        position = range.end;
    }
    return paragraphs(html + markMentions(comment.text.slice(position)));
}

// Reddit gives every account a coloured default avatar; a stable colour per name keeps that feel without hotlinking images.
const avatarColours = ['#ff4500', '#0079d3', '#46d160', '#ffb000', '#7193ff', '#ff66ac', '#00a6a5', '#a06a42'];
function avatar(name) {
    const colour = avatarColours[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarColours.length];
    return `<span class="reddit-avatar" style="--avatar-colour:${colour}" aria-hidden="true">${e(name.replace(/[^a-z0-9]/gi, '').charAt(0).toUpperCase() || 'u')}</span>`;
}

function renderComment(comment, threadAuthor) {
    const isAsker = comment.author === threadAuthor;
    const replies = comment.replies.length ? `<ol class="reddit-comment__replies">${comment.replies.map(reply => renderComment(reply, threadAuthor)).join('')}</ol>` : '';
    return `<li class="reddit-comment">
        <div class="reddit-comment__head">${avatar(comment.author)}<span class="reddit-comment__author">${e(comment.author)}</span>${isAsker ? '<span class="reddit-comment__asker" title="Original poster">OP</span>' : ''}<time datetime="${comment.postedOn}">${monthYear(comment.postedOn)}</time></div>
        <div class="reddit-comment__body">${commentHtml(comment)}</div>
        <div class="reddit-comment__actions"><span class="reddit-votes">${upvoteIcon}<span>${comment.votes}</span><span class="visually-hidden"> upvotes</span></span><a href="${e(comment.url)}" target="_blank" rel="noopener">View comment<span class="visually-hidden"> by ${e(comment.author)} on Reddit</span></a></div>
        ${replies}
    </li>`;
}

function renderThread(thread) {
    const asker = thread.author && thread.author !== '[deleted]' ? `<span class="reddit-thread__asker">Posted by u/${e(thread.author)}</span>` : '';
    return `<article class="reddit-thread" aria-labelledby="thread-${e(thread.url.split('/')[6])}">
        <header class="reddit-thread__meta"><span class="reddit-thread__community">${redditLogo}r/${e(thread.subreddit)}</span>${asker}<time datetime="${thread.postedOn}">${monthYear(thread.postedOn)}</time></header>
        <h3 class="reddit-thread__title" id="thread-${e(thread.url.split('/')[6])}"><a href="${e(thread.url)}" target="_blank" rel="noopener">${e(thread.title)}</a></h3>
        ${thread.question ? `<p class="reddit-thread__question">${e(thread.question)}</p>` : ''}
        <div class="reddit-thread__stats"><span class="reddit-votes">${upvoteIcon}<span>${thread.votes}</span><span class="visually-hidden"> upvotes</span></span><span class="reddit-thread__comments">${commentIcon}${thread.commentCount} comments</span></div>
        <ol class="reddit-thread__discussion">${thread.comments.map(comment => renderComment(comment, thread.author)).join('')}</ol>
        <a class="reddit-thread__open" href="${e(thread.url)}" target="_blank" rel="noopener">Read the full thread on Reddit${outsideIcon}</a>
    </article>`;
}

// Copies the homepage carousel cards so a review is edited once, in index.html.
export function homepageReviewCards(homepageHtml) {
    const $ = load(homepageHtml);
    const cards = { Google: [], Yelp: [] };
    $('#testimonials-carousel .testimonial-card').each((_, card) => {
        const source = $(card).find('.testimonial-card__source').attr('aria-label')?.replace('Posted on ', '');
        if (!cards[source]) throw new Error(`Unknown review source on the homepage: ${source}`);
        $(card).find('[data-i18n]').removeAttr('data-i18n');
        $(card).find('.testimonial-card__source').attr('role', 'img');
        cards[source].push($.html(card));
    });
    return cards;
}

function sourceSection({ id, heading, intro, logo, content, gridClass }) {
    return `<section class="reviews-source" id="${id}" data-source="${id}" aria-labelledby="${id}-heading" tabindex="-1">
        <div class="reviews-source__head"><span class="reviews-source__logo">${logo}</span><div><h2 id="${id}-heading">${heading}</h2><p>${intro}</p></div></div>
        <div class="${gridClass}">${content}</div>
    </section>`;
}

export function renderReviewsPage({ reviews, homepageHtml }) {
    const home = load(homepageHtml);
    const cards = homepageReviewCards(homepageHtml);
    const threads = reviews.redditThreads;
    const googleLogo = home('.rating-card').eq(0).find('.rating-card__logo').html();
    const yelpLogo = home('.rating-card').eq(1).find('.rating-card__logo').html();
    const googleLink = home('.rating-card').eq(0).attr('href');
    const yelpLink = home('.rating-card').eq(1).attr('href');
    const googleCount = home('[data-i18n="proof.google"]').text().trim();
    const yelpCount = home('[data-i18n="proof.yelp"]').text().trim();
    const totalCount = home('[data-i18n="proof.readAll"]').text().match(/\d[\d,]*/)[0];

    const tabs = [
        { source: 'all', logo: '', label: 'All reviews', detail: `${totalCount} + Reddit` },
        { source: 'google', logo: googleLogo, label: 'Google', detail: '4.9 ★' },
        { source: 'yelp', logo: yelpLogo, label: 'Yelp', detail: '4.9 ★' },
        { source: 'reddit', logo: redditLogo, label: 'Reddit', detail: `${threads.length} threads` },
    ];
    const tabList = `<div class="reviews-tabs" role="tablist" aria-label="Review source" hidden>${tabs.map((tab, index) => `<button class="reviews-tab" type="button" role="tab" id="tab-${tab.source}" data-source="${tab.source}" aria-selected="${index === 0}" aria-controls="review-sources"${index ? ' tabindex="-1"' : ''}>${tab.logo ? `<span class="reviews-tab__logo">${tab.logo}</span>` : ''}<span class="reviews-tab__label">${tab.label}</span><span class="reviews-tab__detail">${tab.detail}</span></button>`).join('')}</div>`;

    const redditSection = sourceSection({
        id: 'reddit', heading: 'Recommended on Reddit', logo: redditLogo, gridClass: 'reddit-grid',
        intro: `Nobody asked these people to post. When Angelenos asked for movers, they named us. ${threads.length} threads, quoted word for word.`,
        content: threads.map(renderThread).join(''),
    });
    const googleSection = sourceSection({
        id: 'google', heading: 'Google reviews', logo: googleLogo, gridClass: 'reviews-wall',
        intro: `4.9 stars from ${googleCount}. <a href="${e(googleLink)}" target="_blank" rel="noopener">Read them all on Google</a>`,
        content: cards.Google.join(''),
    });
    const yelpSection = sourceSection({
        id: 'yelp', heading: 'Yelp reviews', logo: yelpLogo, gridClass: 'reviews-wall',
        intro: `4.9 stars from ${yelpCount}. <a href="${e(yelpLink)}" target="_blank" rel="noopener">Read them all on Yelp</a>`,
        content: cards.Yelp.join(''),
    });

    const body = `<section class="reviews-hero"><div class="container">
        <nav class="content-crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Reviews</span></nav>
        <h1>What people say about Splendid Moving</h1>
        <p>${totalCount} reviews on Google and Yelp average 4.9 stars. On Reddit, people who moved with us recommend us when their neighbors ask for movers.</p>
        ${tabList}
    </div></section>
    <div class="container reviews-sources" id="review-sources" role="tabpanel" aria-labelledby="tab-all">${redditSection}${googleSection}${yelpSection}
        <p class="reviews-note">Reddit comments are copied word for word, with links removed. Vote counts as of ${fullDate(reviews.checkedOn)}.</p>
    </div>
    <section class="container reviews-next"><div><h2>Ready for your own move?</h2><p>Tell us your addresses and home size, and we'll text you a quote.</p></div><a class="btn btn--primary" href="/quote">Get a free quote</a></section>
    <script src="/scripts/reviews-tabs.js" defer></script>`;

    const description = `Read ${totalCount} Google and Yelp reviews of Splendid Moving, rated 4.9 stars, and Reddit threads where Los Angeles locals recommend us.`;
    const graph = [
        business,
        { '@type': 'WebPage', '@id': `${canonical(reviewsPath)}#webpage`, url: canonical(reviewsPath), name: 'Splendid Moving reviews', description, about: { '@id': business['@id'] } },
        breadcrumb(reviewsPath, 'Reviews'),
    ];
    return documentShell({ title: 'Reviews | Splendid Moving Los Angeles', description, path: reviewsPath, body, graph, stylesheet: '/styles/reviews.css' });
}
