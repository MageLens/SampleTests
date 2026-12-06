// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');

async function browseArchive (page, month) {
    await page.locator('main .block-archive').getByRole('link', { name: month, exact: true }).click();
}

async function seeArchive (page, month) {
    await expect(page.locator('main h1')).toContainText(month);
}

module.exports = { browseArchive, seeArchive };
