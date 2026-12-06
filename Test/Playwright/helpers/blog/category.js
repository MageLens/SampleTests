// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');

/** Follow the seeded category link from the blog sidebar.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string}} category Fixture category from this run.
 */
async function browseCategory (page, category) {
    await page.locator('main .block-categories a').filter({ hasText: category.title }).click();
}

/** Verify the category page heading.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string}} category Fixture category from this run.
 */
async function seeCategory (page, category) {
    await expect(page.locator('main h1')).toContainText(category.title);
}

/** Try the direct storefront route of an unpublished category as a guest.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{path: string}} category Fixture category with a store-relative route.
 */
async function followPrivateCategoryLink (page, category) {
    const response = await page.goto(category.path);
    expect(response.ok()).toBe(true);
}

module.exports = { browseCategory, seeCategory, followPrivateCategoryLink };
