// Copyright (c)  MageLens

const { expect } = require('../../../runner.cjs');

async function seeUnpublishedDraft (page, draft) {
    await expect(page.getByLabel('Post Title', { exact: true })).toHaveValue(draft.title);
    await expect(page.locator('input[name="is_active"][type="checkbox"]')).toBeChecked({ checked: false });
}

module.exports = { seeUnpublishedDraft };
