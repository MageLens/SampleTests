// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

const meta = 'main .mageos-blog-post__meta';

async function seeByline (page, author) {
    const link = page.locator(meta).getByRole('link', { name: author.name, exact: true });
    await expect(link).toBeVisible();
    expect(new URL(await link.getAttribute('href'), page.url()).pathname).toBe(author.path);
}

async function seeNoByline (page, author) {
    const details = page.locator(meta);
    await expect(details).toHaveCount(1);
    await expect(details).not.toContainText(author.name);
    await expect(details.locator('a')).toHaveCount(0);
}

/** Follow the author link on the opened article.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{name: string}} author Fixture author from this run.
 */
async function browseAuthor (page, author) {
    await page.locator(meta + ' a').filter({ hasText: author.name }).click();
}

/** Verify the author page's canonical path and heading.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{name: string, path: string}} author Fixture author from this run.
 */
async function seeAuthor (page, author) {
    await expect(page).toHaveURL(url => url.pathname === author.path);
    await expect(page.locator('main h1')).toContainText(author.name);
}

module.exports = { browseAuthor, seeAuthor, seeByline, seeNoByline };
