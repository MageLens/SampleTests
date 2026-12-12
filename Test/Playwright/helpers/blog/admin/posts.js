// Copyright (c)  MageLens

const { expect } = require('../../../runner.cjs');

const postTitles = '#mfBlogPostGrid tbody .col-title';

async function openBlogPosts (page) {
    // Magento adds the overlay when it initializes the navigation widget.
    await expect(page.locator('.admin__menu-overlay')).toBeAttached();
    const contentMenu = page.locator('#menu-magento-backend-content');
    await contentMenu.locator(':scope > a').click();
    await contentMenu.getByRole('link', { name: 'Posts', exact: true }).click();
}

async function filterPostsByTitle (page, title) {
    const grid = page.locator('#mfBlogPostGrid');
    await grid.locator('thead .col-title input').fill(title);
    await grid.getByRole('button', { name: 'Search', exact: true }).click();
}

async function seeDisabledDraft (page, draft) {
    const titles = page.locator(postTitles);
    await expect(titles).toHaveText([draft.title]);
    await expect(titles.locator('..').locator('.col-status')).toHaveText('Disabled');
}

async function openDraft (page, draft) {
    const post = page.locator(postTitles).filter({ hasText: draft.title });
    // The grid binds row clicks after replacing the filtered HTML.
    await expect.poll(() => post.evaluate(cell => {
        const win = cell.ownerDocument.defaultView;
        const grid = win.jQuery('#mfBlogPostGrid').data('gridObject');
        return grid?.rows?.includes(cell.closest('tr'));
    }), { message: 'post row is initialized' }).toBe(true);
    await post.click();
}

module.exports = { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft };
