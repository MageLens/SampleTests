// Copyright (c)  MageLens

function seePublishedArticleInFeed (published, draft) {
    return cy.contains('main .block-rss a', 'RSS Feed').should('be.visible').then(([link]) => {
        return cy.window().then(async win => {
            const response = await win.fetch(link.href);
            expect(response.status, 'RSS response status').to.equal(200);
            const feed = new win.DOMParser().parseFromString(await response.text(), 'application/xml');
            expect(feed.documentElement.tagName, 'RSS document element').to.equal('rss');
            const items = Array.from(feed.querySelectorAll('channel > item'));
            const titles = items.map(item => item.querySelector('title').textContent);
            expect(titles).to.include(published.title).and.not.include(draft.title);
            const article = items.find(item => item.querySelector('title').textContent === published.title);
            expect(article.querySelector('link').textContent).to.equal(new URL(published.path, win.location.href).href);
        });
    });
}

module.exports = { seePublishedArticleInFeed };
