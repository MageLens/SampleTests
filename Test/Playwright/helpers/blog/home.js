// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');
const { blog } = require('./fixtures');

/** Open the configured blog home page within the current store view.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 */
async function openBlog (page) {
    const response = await page.goto(blog().path);
    expect(response.ok()).toBe(true);
}

/** Verify that the reader was returned to the blog after trying unavailable content.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 */
async function seeBlog (page) {
    await expect(page).toHaveURL(url => url.pathname === blog().path);
}

module.exports = { openBlog, seeBlog };
