// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

async function openCategory (page, category) {
    await page.goto(category.path);
    await expect(page.locator('main h1')).toContainText(category.name);
}

async function reloadCategory (page) {
    await page.reload();
    await expect(page.locator('main h1')).toContainText('Trail gear');
}

async function productAction (page, product, action, title) {
    const card = '[data-container]:has(form[data-product-sku="' + product.sku + '"])';
    const button = '[data-product-id="' + product.id + '"][data-addto="' + action + '"]';
    await page.locator(card + ' [title="' + title + '"], ' + button).first().click();
}

async function seeProducts (page, items, products) {
    await expect(page.locator(items)).toHaveCount(products.length);
    for (const product of products) {
        await expect(page.locator(items).getByRole('link', { name: product.name, exact: true }).first()).toBeVisible();
    }
}

module.exports = { openCategory, reloadCategory, productAction, seeProducts };
