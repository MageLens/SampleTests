// Copyright (c)  MageLens

const { expect } = require('@playwright/test');
const { productAction, seeProducts } = require('./catalog');
const items = ':is(ol#wishlist-sidebar, ul[aria-labelledby="wishlist-sidebar"]) > li';

async function signIn (page, shopper) {
    await page.goto(shopper.path);
    await page.locator('main input[name="login[username]"]').fill(shopper.email);
    try {
        await page.locator('main input[name="login[password]"]').fill(shopper.password);
    } catch {
        throw new Error('Could not fill the shopper password field.');
    }
    await page.locator('form:has(input[name="login[username]"]) button[name="send"]').click();
    await expect(page.locator('main h1')).toContainText('My Account');
}

async function saveForLater (page, product) {
    await productAction(page, product, 'wishlist', 'Add to Wish List');
    await expect(page.getByText(/has been added to your wish list/i).first()).toBeVisible();
}

async function seeWishList (page, ...products) {
    await seeProducts(page, items, products);
}

async function removeFromWishList (page, product) {
    await page.locator(items).filter({ hasText: product.name })
        .locator('[title="Remove This Item"], button[aria-label^="Remove product"]').click();
}

module.exports = { signIn, saveForLater, seeWishList, removeFromWishList };
