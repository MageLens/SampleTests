// Copyright (c)  MageLens

const { readFileSync } = require('node:fs'),
    { expect } = require('./runner.cjs');

const articleTitle = (page, article) => page.locator('main .post-list .post-title a').filter({ hasText: article.title });
const nextPageLink = 'main .toolbar-blog-posts :is(.pages-item-next a, a.pages-item-next)[href]:not([aria-disabled="true"])';

/** Read the blog fixtures prepared for this coverage run. */
function blog () {
    return JSON.parse(readFileSync(process.env.SAMPLE_FIXTURES_FILE || 'coverage/project-fixtures.json', 'utf8')).Magefan_Blog;
}

/** Open the configured blog home page within the current store view.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 */
async function openBlog (page) {
    const response = await page.goto(blog().path);
    expect(response.ok()).toBe(true);
}

/** Verify that a seeded article is visible in the current listing.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function seeArticleInList (page, article) {
    await expect(articleTitle(page, article)).toBeVisible();
}

/** Follow a seeded article's title, advancing through the listing as needed.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function readArticle (page, article) {
    const title = articleTitle(page, article);
    const next = page.locator(nextPageLink).first();
    while (!(await title.isVisible())) {
        await expect(next, 'Next blog page while looking for ' + article.title).toBeVisible();
        const currentUrl = page.url();
        await next.click();
        await expect(page).not.toHaveURL(currentUrl);
    }
    await title.click();
}

/** Verify the opened article's heading and body.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function seeArticle (page, article) {
    await expect(page.locator('main h1')).toContainText(article.title);
    await expect(page.locator('main .post-content')).toContainText(article.body);
}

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

/** Verify that a seeded article is absent from the loaded listing.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function seeArticleExcluded (page, article) {
    await expect(articleTitle(page, article)).toHaveCount(0);
}

/** Try the direct storefront route of a seeded draft as a guest.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{path: string}} draft Fixture draft with a store-relative route.
 */
async function followDraftLink (page, draft) {
    const response = await page.goto(draft.path);
    expect(response.ok()).toBe(true);
}

/** Try the direct storefront route of an unpublished category as a guest.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{path: string}} category Fixture category with a store-relative route.
 */
async function followPrivateCategoryLink (page, category) {
    const response = await page.goto(category.path);
    expect(response.ok()).toBe(true);
}

/** Verify that the reader was returned to the blog after trying unavailable content.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 */
async function seeBlog (page) {
    await expect(page).toHaveURL(url => url.pathname === blog().path);
}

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

/** Follow the tag link on the opened article.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string}} tag Fixture tag from this run.
 */
async function browseTag (page, tag) {
    await page.locator('main .post-tags a').filter({ hasText: tag.title }).click();
}

/** Verify the tag page's canonical path and heading.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, path: string}} tag Fixture tag from this run.
 */
async function seeTag (page, tag) {
    await expect(page).toHaveURL(url => url.pathname === tag.path);
    await expect(page.locator('main h1')).toContainText(tag.title);
}

module.exports = {
    blog, openBlog, seeArticleInList, readArticle, seeArticle, browseCategory, seeCategory, seeArticleExcluded,
    followDraftLink, followPrivateCategoryLink, seeBlog, searchBlog, seeSearchResults, seeArticleInSearchResults,
    seeNoSearchResults, browseTag, seeTag
};
