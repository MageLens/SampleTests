// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

/** Open the configured blog home page within the current store view.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {string} path Store-relative blog home path.
 */
async function openBlog (page, path) {
    const response = await page.goto(path);
    expect(response.ok()).toBe(true);
}

/** Verify the reader sees the store's page-not-found page instead of unavailable content.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 */
async function seePageNotFound (page) {
    await expect(page).toHaveTitle('404 Not Found');
    await expect(page.locator('main h1')).toContainText('Whoops, our bad...');
}

module.exports = { openBlog, seePageNotFound };
