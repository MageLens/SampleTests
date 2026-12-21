// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

/** Follow the tag link on the opened article.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string}} tag Fixture tag from this run.
 */
async function browseTag (page, tag) {
    await page.locator('main .mageos-blog-tags a').filter({ hasText: tag.title }).click();
}

/** Verify the tag page's canonical path and heading.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, path: string}} tag Fixture tag from this run.
 */
async function seeTag (page, tag) {
    await expect(page).toHaveURL(url => url.pathname === tag.path);
    await expect(page.locator('main h1')).toContainText(tag.title);
}

module.exports = { browseTag, seeTag };
