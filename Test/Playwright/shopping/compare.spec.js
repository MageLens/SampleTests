// Copyright (c)  MageLens

const { test } = require('@playwright/test');
const { prepare } = require('../fixtures.cjs');
const { openCategoryInListView, reloadCategory } = require('../helpers/shopping/catalog');
const { addToComparison, seeComparison, cancelRemoval, removeFromComparison, clearComparison, seeEmptyComparison } = require('../helpers/shopping/compare');

test.describe('Compare products', () => {
    test('lets a guest reconsider a removal before clearing their comparison list', async ({ page }) => {
        const { category, jacket, backpack } = await prepare('comparison');

        await openCategoryInListView(page, category);
        await seeEmptyComparison(page);
        await addToComparison(page, jacket);
        await seeComparison(page, jacket);
        await addToComparison(page, backpack);
        await seeComparison(page, jacket, backpack);

        await cancelRemoval(page, jacket);
        await seeComparison(page, jacket, backpack);
        await removeFromComparison(page, jacket);
        await seeComparison(page, backpack);

        await clearComparison(page);
        await seeEmptyComparison(page);
        await reloadCategory(page, category);
        await seeEmptyComparison(page);
    });
});
