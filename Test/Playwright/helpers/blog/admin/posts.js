// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

const postListing = '[data-component^="mageos_blog_post_listing."]';
const postGrid = page => page.locator('.admin__data-grid-outer-wrap').filter({ has: page.locator(postListing) });
const postRows = page => postGrid(page).locator('tbody tr.data-row');

async function openBlogPosts (page) {
    // Magento adds the overlay when it initializes the navigation widget.
    await expect(page.locator('.admin__menu-overlay')).toBeAttached();
    const contentMenu = page.locator('#menu-magento-backend-content');
    await contentMenu.locator(':scope > a').click();
    await contentMenu.getByRole('link', { name: 'Posts', exact: true }).click();
}

async function filterPostsByTitle (page, title) {
    const loading = page.locator('.admin__data-grid-loading-mask' + postListing);
    // The listing renders its toolbar once the grid data provider has loaded.
    await expect(loading).toBeHidden({ timeout: 60000 });
    // The sticky toolbar repeats this button while it is hidden.
    await page.locator('[data-action="grid-filter-expand"]').filter({ visible: true }).click();
    await page.locator('.admin__data-grid-filters input[name="title"]').fill(title);
    await page.locator('[data-action="grid-filter-apply"]').click();
    // A fresh shop can list only the draft before the filtered rows arrive.
    await expect(page.locator('.admin__data-grid-filters-current').filter({ visible: true })).toContainText(title);
    await expect(loading).toBeHidden();
}

async function seeDisabledDraft (page, draft) {
    const rows = postRows(page);
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText(draft.title);
    await expect(rows).toContainText('Draft');
}

async function openDraft (page, draft) {
    const row = postRows(page).filter({ hasText: draft.title });
    await row.locator('.action-select').click();
    await row.locator('.action-menu-item').filter({ hasText: 'Edit' }).click();
}

module.exports = { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft };
