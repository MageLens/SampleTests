// Copyright (c)  MageLens

const { expect } = require('@playwright/test');
const { productAction, seeProducts } = require('./catalog');
const items = ':is(ol#wishlist-sidebar, ul[aria-labelledby="wishlist-sidebar"]) > li';

async function signIn (page, shopper) {
    await page.goto(shopper.path);
    await page.locator('#email').fill(shopper.email);
    await page.locator('#pass').fill(shopper.password);
    await page.locator('button[name="send"]').click();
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
