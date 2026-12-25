// Copyright (c)  MageLens

const { expect } = require('@playwright/test');
const { productAction, seeProducts } = require('./catalog');
const sidebar = '[data-role="compare-products-sidebar"], [x-data="initCompareOnCompareSidebar"]';
const items = ':is(#compare-items, ul[aria-labelledby="compare-sidebar"]) > li';

async function addToComparison (page, product) {
    await productAction(page, product, 'compare', 'Add to Compare');
}

async function seeComparison (page, ...products) {
    await seeProducts(page, items, products);
}

async function confirmRemoval (page, control, accept) {
    if (await control.evaluate(element => element.tagName === 'BUTTON')) {
        const answer = page.waitForEvent('dialog').then(dialog => accept ? dialog.accept() : dialog.dismiss());
        await Promise.all([answer, control.click()]);
    } else {
        await control.click();
        const button = page.getByRole('button', { name: accept ? 'OK' : 'Cancel', exact: true });
        await button.click();
        await expect(button).toBeHidden();
    }
}

function removeButton (page, product) {
    return page.locator(items).filter({ hasText: product.name })
        .locator('[title="Remove This Item"], button[aria-label^="Remove product"]');
}

async function cancelRemoval (page, product) {
    await confirmRemoval(page, removeButton(page, product), false);
}

async function removeFromComparison (page, product) {
    await confirmRemoval(page, removeButton(page, product), true);
}

async function clearComparison (page) {
    await confirmRemoval(page, page.locator('#compare-clear-all, button[aria-label="Remove all Products"]'), true);
}

async function seeEmptyComparison (page) {
    await expect(page.locator(sidebar)).toHaveCount(1);
    await expect(page.locator(items)).toHaveCount(0);
    await expect(page.locator('#compare-clear-all, button[aria-label="Remove all Products"]')).toHaveCount(0);
}

module.exports = { addToComparison, seeComparison, cancelRemoval, removeFromComparison, clearComparison, seeEmptyComparison };
