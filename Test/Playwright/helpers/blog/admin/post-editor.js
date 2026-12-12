// Copyright (c)  MageLens

const { expect } = require('../../../runner.cjs');
const postStatus = 'input[name="is_active"][type="checkbox"]';
const editorLoadTimeout = 60000;

async function seeUnpublishedDraft (page, draft) {
    await expect(page.getByLabel('Post Title', { exact: true })).toHaveValue(draft.title, { timeout: editorLoadTimeout });
    await expect(page.locator(postStatus)).toBeChecked({ checked: false });
}

async function savePostStatus (page, enabled) {
    const status = page.locator(postStatus);
    await expect(status).toBeChecked({ checked: !enabled });
    await page.locator(postStatus + ' + label').click();
    await expect(status).toBeChecked({ checked: enabled });
    // The form's Save action reads Page Builder stages before submitting.
    await page.waitForFunction(() => {
        const registry = window.requirejs?.defined('uiRegistry') && window.requirejs('uiRegistry');
        return ['general.content', 'short_content.short_content'].every(field => {
            const editor = registry && registry.get('blog_post_form.blog_post_form.' + field);
            return editor && (!editor.pageBuilder || editor.pageBuilder.isStageReady());
        });
    });
    const [editorResponse] = await Promise.all([
        page.waitForResponse(response => {
            const save = response.request().redirectedFrom();
            return save?.method() === 'POST' && new URL(save.url()).pathname.includes('/blog/post/save/') &&
                new URL(response.url()).pathname.includes('/blog/post/edit/');
        }, { timeout: editorLoadTimeout }),
        page.getByRole('button', { name: 'Save and Continue Edit', exact: true }).click()
    ]);
    expect(editorResponse.ok(), 'Save returned to the Blog post editor').toBe(true);
    await expect(status).toBeChecked({ checked: enabled, timeout: editorLoadTimeout });
    await expect(page.locator('.message-error')).toHaveCount(0);

    // Reopen the editor so the switch must reflect the persisted value.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(status).toBeChecked({ checked: enabled, timeout: editorLoadTimeout });
}

module.exports = { seeUnpublishedDraft, savePostStatus };
