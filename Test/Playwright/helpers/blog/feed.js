// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');

async function seePublishedArticleInFeed (page, published, draft) {
    const link = page.locator('main .block-rss').getByRole('link', { name: 'RSS Feed' });
    await expect(link).toBeVisible();
    const feed = await link.evaluate(async element => {
        const response = await fetch(element.href);
        const document = new DOMParser().parseFromString(await response.text(), 'application/xml');
        const items = Array.from(document.querySelectorAll('channel > item'), item => ({
            title: item.querySelector('title').textContent,
            url: item.querySelector('link').textContent
        }));
        return { status: response.status, root: document.documentElement.tagName, items };
    });
    expect(feed.status).toBe(200);
    expect(feed.root).toBe('rss');
    expect(feed.items).toContainEqual({ title: published.title, url: new URL(published.path, page.url()).href });
    expect(feed.items.map(item => item.title)).not.toContain(draft.title);
}

module.exports = { seePublishedArticleInFeed };
