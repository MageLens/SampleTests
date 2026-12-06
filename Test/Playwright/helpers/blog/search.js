// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');
const { articleTitle } = require('./listing');

/** Submit the blog sidebar search form.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {string} query Search phrase from the prepared fixtures.
 */
async function searchBlog (page, query) {
    const form = page.locator('#blog_search_mini_form');
    await form.locator('input[name="q"]').fill(query);
    await form.locator('button[type="submit"]').click();
}

/** Verify the results page is for the submitted query.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {string} query Search phrase from the prepared fixtures.
 */
async function seeSearchResults (page, query) {
    await expect(page.locator('main h1')).toContainText(query);
}

/** Verify the result is visible and links to the matching article.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, path: string}} article Fixture article with its canonical storefront path.
 */
async function seeArticleInSearchResults (page, article) {
    const link = articleTitle(page, article);
    await expect(link).toBeVisible();
    await expect(link).toHaveJSProperty('href', new URL(article.path, page.url()).href);
}

/** Verify the search results show the empty state.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 */
async function seeNoSearchResults (page) {
    await expect(page.locator('main .message.info.empty')).toBeVisible();
}

module.exports = { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults };
