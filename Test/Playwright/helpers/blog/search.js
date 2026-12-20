// Copyright (c)  MageLens

const { expect } = require('@playwright/test');
const { articleTitle } = require('./listing');

/** Open the blog search results; the blog offers no search form.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {string} path Store-relative blog home path.
 * @param {string} query Search phrase from the prepared fixtures.
 */
async function searchBlog (page, path, query) {
    const response = await page.goto(path + '/search?q=' + encodeURIComponent(query));
    expect(response.ok()).toBe(true);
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
    await expect(page.locator('main .mageos-blog-empty')).toBeVisible();
}

module.exports = { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults };
