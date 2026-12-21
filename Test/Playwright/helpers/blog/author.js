// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

/** Follow the author link on the opened article.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{name: string}} author Fixture author from this run.
 */
async function browseAuthor (page, author) {
    await page.locator('main .mageos-blog-post__meta a').filter({ hasText: author.name }).click();
}

/** Verify the author page's canonical path and heading.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{name: string, path: string}} author Fixture author from this run.
 */
async function seeAuthor (page, author) {
    await expect(page).toHaveURL(url => url.pathname === author.path);
    await expect(page.locator('main h1')).toContainText(author.name);
}

module.exports = { browseAuthor, seeAuthor };
