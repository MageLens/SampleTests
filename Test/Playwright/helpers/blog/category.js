// Copyright (c)  MageLens

const { expect } = require('@playwright/test');
const { followDraftLink } = require('./article');

/** Open the seeded category page.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{path: string}} category Fixture category with a store-relative route.
 */
async function browseCategory (page, category) {
    const response = await page.goto(category.path);
    expect(response.ok()).toBe(true);
}

/** Verify the category page heading.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string}} category Fixture category from this run.
 */
async function seeCategory (page, category) {
    await expect(page.locator('main h1')).toContainText(category.title);
}

/** Try the direct storefront route of an unpublished category as a guest. */
const followPrivateCategoryLink = followDraftLink;

module.exports = { browseCategory, seeCategory, followPrivateCategoryLink };
