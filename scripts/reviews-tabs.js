// Switches the /reviews page between all reviews, Google, Yelp and Reddit.
// Without JavaScript every section stays visible; the address hash (#reddit) opens a tab directly.
(function () {
    const tabList = document.querySelector('.reviews-tabs');
    if (!tabList) return;
    const tabs = [...tabList.querySelectorAll('[role="tab"]')];
    const panel = document.getElementById('review-sources');
    const sections = [...panel.querySelectorAll('.reviews-source')];
    const sourceNames = tabs.map(tab => tab.dataset.source);

    function showSource(source, { moveFocus = false, updateAddress = true } = {}) {
        tabs.forEach(tab => {
            const isSelected = tab.dataset.source === source;
            tab.setAttribute('aria-selected', String(isSelected));
            tab.tabIndex = isSelected ? 0 : -1;
            if (isSelected && moveFocus) tab.focus();
        });
        sections.forEach(section => { section.hidden = source !== 'all' && section.dataset.source !== source; });
        panel.setAttribute('aria-labelledby', `tab-${source}`);
        if (updateAddress) history.replaceState(null, '', source === 'all' ? location.pathname : `#${source}`);
    }

    tabList.hidden = false;
    tabList.addEventListener('click', event => {
        const tab = event.target.closest('[role="tab"]');
        if (tab) showSource(tab.dataset.source);
    });
    tabList.addEventListener('keydown', event => {
        const current = tabs.indexOf(document.activeElement);
        if (current < 0) return;
        const moves = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1 };
        if (!(event.key in moves)) return;
        event.preventDefault();
        const next = (moves[event.key] + tabs.length) % tabs.length;
        showSource(tabs[next].dataset.source, { moveFocus: true });
    });

    const fromAddress = location.hash.slice(1);
    showSource(sourceNames.includes(fromAddress) ? fromAddress : 'all', { updateAddress: false });
})();
