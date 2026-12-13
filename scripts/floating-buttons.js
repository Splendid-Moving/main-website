// Copies the homepage's floating "Chat with us" and "Scroll to top" buttons for every other page.
// The homepage stays the single place to edit them; scripts/script.js shows the scroll button after scrolling.
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';

const homepage = load(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
const chatButton = homepage.html(homepage('.chat-fab'));
const scrollTopButton = homepage.html(homepage('#scroll-top'));

if (!chatButton || !scrollTopButton) throw new Error('index.html must contain .chat-fab and #scroll-top');

export function renderFloatingButtons() {
    return chatButton + scrollTopButton;
}
