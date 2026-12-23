// Copyright (c)  MageLens

const { test } = require('@playwright/test');
const { prepare: blog } = require('../fixtures.cjs');
const { seeArticle } = require('../helpers/blog/article');
const { seeByline, seeNoByline } = require('../helpers/blog/author');

test.describe('Mage-OS Blog store settings', () => {
    test('hides the byline when Show Author is disabled for the store view', async ({ page }) => {
        const { author, published } = await blog('byline');
        await page.goto(published.path);
        await seeArticle(page, published);
        await seeByline(page, author);

        await blog('hideAuthor');
        await page.reload();
        await seeArticle(page, published);
        await seeNoByline(page, author);
    });
});
