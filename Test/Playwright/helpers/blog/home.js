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

module.exports = { openBlog };
