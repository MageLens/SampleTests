// Copyright (c)  MageLens

const { withShop } = require('../helpers/shopping/fixtures');
const { openCategoryInListView, reloadCategory } = require('../helpers/shopping/catalog');
const { signIn, saveForLater, seeWishList, removeFromWishList } = require('../helpers/shopping/wishlist');

describe('Wish list', () => {
    it('lets a shopper remove one saved product and keep the other for later', withShop('wishlist', ({ shopper, category, jacket, backpack }) => {
        signIn(shopper);
        openCategoryInListView(category);
        saveForLater(jacket);
        openCategoryInListView(category);
        seeWishList(jacket);

        saveForLater(backpack);
        openCategoryInListView(category);
        seeWishList(jacket, backpack);

        removeFromWishList(jacket);
        seeWishList(backpack);
        reloadCategory(category);
        seeWishList(backpack);
    }));
});
