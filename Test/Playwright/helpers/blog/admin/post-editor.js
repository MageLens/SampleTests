// Copyright (c)  MageLens

const { expect } = require('../../../runner.cjs');
const postStatus = 'input[name="is_active"][type="checkbox"]';

async function seeUnpublishedDraft (page, draft) {
    await expect(page.getByLabel('Post Title', { exact: true })).toHaveValue(draft.title);
    await expect(page.locator(postStatus)).toBeChecked({ checked: false });
}

async function savePostStatus (page, enabled) {
    const status = page.locator(postStatus);
    await expect(status).toBeChecked({ checked: !enabled });
    await page.locator(postStatus + ' + label').click();
    await expect(status).toBeChecked({ checked: enabled });
    await page.getByRole('button', { name: 'Save and Continue Edit', exact: true }).click();
    await expect(page.locator('.message-success')).toContainText('Post has been saved.');
    await expect(status).toBeChecked({ checked: enabled });
}

module.exports = { seeUnpublishedDraft, savePostStatus };
