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

/** Verify that the reader was returned to the blog after trying unavailable content.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {string} path Store-relative blog home path.
 */
async function seeBlog (page, path) {
    await expect(page).toHaveURL(url => url.pathname === path);
}

module.exports = { openBlog, seeBlog };
