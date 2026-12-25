// Copyright (c)  MageLens

const { withShop } = require('../helpers/shopping/fixtures');
const { openCategory, reloadCategory } = require('../helpers/shopping/catalog');
const { signIn, saveForLater, seeWishList, removeFromWishList } = require('../helpers/shopping/wishlist');

describe('Wish list', () => {
    it('lets a shopper remove one saved product and keep the other for later', withShop('wishlist', ({ shopper, category, jacket, backpack }) => {
        signIn(shopper);
        openCategory(category);
        saveForLater(jacket);
        openCategory(category);
        seeWishList(jacket);

        saveForLater(backpack);
        openCategory(category);
        seeWishList(jacket, backpack);

        removeFromWishList(jacket);
        seeWishList(backpack);
        reloadCategory();
        seeWishList(backpack);
    }));
});
