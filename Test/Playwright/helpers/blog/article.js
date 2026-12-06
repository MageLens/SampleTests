// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');

/** Verify the opened article's heading and body.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function seeArticle (page, article) {
    await expect(page.locator('main h1')).toContainText(article.title);
    await expect(page.locator('main .post-content')).toContainText(article.body);
}

/** Try the direct storefront route of a seeded draft as a guest.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{path: string}} draft Fixture draft with a store-relative route.
 */
async function followDraftLink (page, draft) {
    const response = await page.goto(draft.path);
    expect(response.ok()).toBe(true);
}

module.exports = { seeArticle, followDraftLink };
