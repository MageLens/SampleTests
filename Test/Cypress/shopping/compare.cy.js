// Copyright (c)  MageLens

const { withShop } = require('../helpers/shopping/fixtures');
const { openCategory, reloadCategory } = require('../helpers/shopping/catalog');
const { addToComparison, seeComparison, cancelRemoval, removeFromComparison, clearComparison, seeEmptyComparison } = require('../helpers/shopping/compare');

describe('Compare products', () => {
    it('lets a guest reconsider a removal before clearing their comparison list', withShop('comparison', ({ category, jacket, backpack }) => {
        openCategory(category);
        addToComparison(jacket);
        seeComparison(jacket);
        addToComparison(backpack);
        seeComparison(jacket, backpack);

        cancelRemoval(jacket);
        seeComparison(jacket, backpack);
        removeFromComparison(jacket);
        seeComparison(backpack);

        clearComparison();
        seeEmptyComparison();
        reloadCategory();
        seeEmptyComparison();
    }));
});
