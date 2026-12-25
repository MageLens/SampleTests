// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

async function openCategoryInListView (page, category) {
    await page.goto(category.path + '?product_list_mode=list');
    await expect(page.locator('main h1')).toContainText(category.name);
}

async function reloadCategory (page, category) {
    await page.reload();
    await expect(page.locator('main h1')).toContainText(category.name);
}

async function productAction (page, product, action, title) {
    const card = '#product-item-info_' + product.id;
    const button = '[data-product-id="' + product.id + '"][data-addto="' + action + '"]';
    await page.locator(card + ' [title="' + title + '"], ' + button).click();
}

async function seeProducts (page, items, products) {
    await expect(page.locator(items)).toHaveCount(products.length);
    for (const product of products) {
        await expect(page.locator(items).getByRole('link', { name: product.name, exact: true }).first()).toBeVisible();
    }
}

module.exports = { openCategoryInListView, reloadCategory, productAction, seeProducts };
