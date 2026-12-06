// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');

/** Follow the tag link on the opened article.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string}} tag Fixture tag from this run.
 */
async function browseTag (page, tag) {
    await page.locator('main .post-tags a').filter({ hasText: tag.title }).click();
}

/** Verify the tag page's canonical path and heading.
 * @param {import("@playwright/test").Page} page Storefront page for this scenario.
 * @param {{title: string, path: string}} tag Fixture tag from this run.
 */
async function seeTag (page, tag) {
    await expect(page).toHaveURL(url => url.pathname === tag.path);
    await expect(page.locator('main h1')).toContainText(tag.title);
}

async function seeAnimatedTagCloud (page, tag) {
    const canvasSelector = 'main .block-tagclaud canvas';
    const canvas = page.locator(canvasSelector);
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toBeVisible();
    await expect.poll(() => canvas.evaluate(element => {
        const { width, height } = element;
        const pixels = element.getContext('2d').getImageData(0, 0, width, height).data;
        return pixels.some((value, index) => index % 4 === 3 && value > 0);
    }), { message: 'visible pixels drawn on the tag canvas' }).toBe(true);
    // The canvas draws the links supplied by its fallback markup.
    const link = canvas.locator('a').filter({ hasText: tag.title });
    await expect(link).toHaveJSProperty('href', new URL(tag.path, page.url()).href);
}

module.exports = { browseTag, seeTag, seeAnimatedTagCloud };
