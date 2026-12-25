// Copyright (c)  MageLens

const { test } = require('@playwright/test');
const { prepare } = require('../fixtures.cjs');
const { openCategoryInListView, reloadCategory } = require('../helpers/shopping/catalog');
const { signIn, saveForLater, seeWishList, removeFromWishList } = require('../helpers/shopping/wishlist');

// Playwright traces capture the shopper password.
test.use({ trace: 'off' });

test.describe('Wish list', () => {
    test('lets a shopper remove one saved product and keep the other for later', async ({ page }) => {
        const { shopper, category, jacket, backpack } = await prepare('wishlist');

        await signIn(page, shopper);
        await openCategoryInListView(page, category);
        await saveForLater(page, jacket);
        await openCategoryInListView(page, category);
        await seeWishList(page, jacket);

        await saveForLater(page, backpack);
        await openCategoryInListView(page, category);
        await seeWishList(page, jacket, backpack);

        await removeFromWishList(page, jacket);
        await seeWishList(page, backpack);
        await reloadCategory(page, category);
        await seeWishList(page, backpack);
    });
});
