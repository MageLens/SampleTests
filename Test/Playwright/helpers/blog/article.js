// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

/** Verify the opened article's heading and body.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
async function seeArticle (page, article) {
    await expect(page.locator('main h1')).toContainText(article.title);
    await expect(page.locator('main .mageos-blog-post__content')).toContainText(article.body);
}

/** Guests can find Sign In directly on Luma or in the My Account menu on Hyvä.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 */
async function findSignIn (page) {
    const menu = page.locator('#customer-menu');
    if (!await menu.count()) {
        await expect(page.locator('header .authorization-link a').filter({ hasText: 'Sign In' })).toBeVisible();
        return;
    }

    const signIn = page.locator('nav[aria-label="My Account"] a').filter({ hasText: 'Sign In' });
    await expect(signIn).toBeHidden();
    await menu.click();
    await expect(signIn).toBeVisible();
    await menu.click();
    await expect(signIn).toBeHidden();
}

/** Try the direct storefront route of a seeded draft as a guest.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{path: string}} draft Fixture draft with a store-relative route.
 */
async function followDraftLink (page, draft) {
    await page.goto(draft.path);
}

module.exports = { seeArticle, findSignIn, followDraftLink };
