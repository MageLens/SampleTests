// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');

const articleTitle = (page, article) => page.locator('main .post-list .post-title a').filter({ hasText: article.title });
const nextPageLink = 'main .toolbar-blog-posts :is(.pages-item-next a, a.pages-item-next)[href]:not([aria-disabled="true"])';

/** Verify that a seeded article is visible in the current listing.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function seeArticleInList (page, article) {
    await expect(articleTitle(page, article)).toBeVisible();
}

/** Follow a seeded article's title, advancing through the listing as needed.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function readArticle (page, article) {
    const title = articleTitle(page, article);
    const next = page.locator(nextPageLink).first();
    while (!(await title.isVisible())) {
        await expect(next, 'Next blog page while looking for ' + article.title).toBeVisible();
        const currentUrl = page.url();
        await next.click();
        await expect(page).not.toHaveURL(currentUrl);
    }
    await title.click();
}

/** Verify that a seeded article is absent from the loaded listing.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function seeArticleExcluded (page, article) {
    await expect(articleTitle(page, article)).toHaveCount(0);
}

module.exports = { articleTitle, seeArticleInList, readArticle, seeArticleExcluded };
