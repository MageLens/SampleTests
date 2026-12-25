// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

/** Verify the opened article's heading and body.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function seeArticle (page, article) {
    await expect(page.locator('main h1')).toContainText(article.title);
    await expect(page.locator('main .mageos-blog-post__content')).toContainText(article.body);
}

/** Try the direct storefront route of a seeded draft as a guest.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{path: string}} draft Fixture draft with a store-relative route.
 */
async function followDraftLink (page, draft) {
    await page.goto(draft.path);
}

module.exports = { seeArticle, followDraftLink };
