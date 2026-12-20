// Copyright (c)  MageLens

const { expect } = require('@playwright/test');

const postStatus = 'select[name="status"]';
const editorLoadTimeout = 60000;
const statusLabel = published => published ? 'Published' : 'Draft';

async function seeUnpublishedDraft (page, draft) {
    await expect(page.locator('input[name="title"]')).toHaveValue(draft.title, { timeout: editorLoadTimeout });
    await expect(page.locator(postStatus + ' option:checked')).toHaveText(statusLabel(false));
}

async function savePostStatus (page, published) {
    const editorUrl = page.url();
    const status = page.locator(postStatus);
    await expect(status.locator('option:checked')).toHaveText(statusLabel(!published), { timeout: editorLoadTimeout });
    await status.selectOption({ label: statusLabel(published) });
    // The form's Save action reads Page Builder stages before submitting.
    await page.waitForFunction(() => {
        const registry = window.requirejs?.defined('uiRegistry') && window.requirejs('uiRegistry');
        return ['content.short_content', 'content.content'].every(field => {
            const editor = registry && registry.get('mageos_blog_post_form.mageos_blog_post_form.' + field);
            return editor && (!editor.pageBuilder || editor.pageBuilder.isStageReady());
        });
    });
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('.message-success')).toContainText('Post saved.', { timeout: editorLoadTimeout });

    // Reopen the editor so the status must reflect the persisted value.
    await page.goto(editorUrl);
    await expect(status.locator('option:checked')).toHaveText(statusLabel(published), { timeout: editorLoadTimeout });
    return editorUrl;
}

module.exports = { seeUnpublishedDraft, savePostStatus };
