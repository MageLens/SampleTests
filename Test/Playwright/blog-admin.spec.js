// Copyright (c)  MageLens

const { test } = require('@playwright/test');
const { prepare: blog } = require('./fixtures.cjs');
const { signInToAdmin } = require('./helpers/admin/sign-in');
const { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft } = require('./helpers/blog/admin/posts');
const { seeUnpublishedDraft, savePostStatus } = require('./helpers/blog/admin/post-editor');
const { followDraftLink, seeArticle } = require('./helpers/blog/article');
const { openBlog, seePageNotFound } = require('./helpers/blog/home');
const { readArticle } = require('./helpers/blog/listing');

// Playwright traces record form input, including the Admin password.
test.use({ trace: 'off' });

test.describe('Mage-OS Blog Admin', () => {
    test.describe.configure({ timeout: 180000 });

    test('lets an editor find and open a draft that storefront readers cannot access', async ({ page, baseURL }) => {
        const { admin, draft } = await blog('editor');

        await signInToAdmin(page, baseURL, admin);
        await openBlogPosts(page);
        await filterPostsByTitle(page, draft.title);
        await seeDisabledDraft(page, draft);
        await openDraft(page, draft);
        await seeUnpublishedDraft(page, draft);

        await followDraftLink(page, draft);
        await seePageNotFound(page);
    });

    test('lets an editor publish a draft and take it offline again', async ({ page, baseURL }) => {
        const { path, admin, publication } = await blog('publication');

        await signInToAdmin(page, baseURL, admin);
        await openBlogPosts(page);
        await filterPostsByTitle(page, publication.title);
        await seeDisabledDraft(page, publication);
        await openDraft(page, publication);
        await seeUnpublishedDraft(page, publication);
        await savePostStatus(page, true);

        const editorUrl = page.url();
        await openBlog(page, path);
        await readArticle(page, publication);
        await seeArticle(page, publication);

        await page.goto(editorUrl);
        await savePostStatus(page, false);
        await followDraftLink(page, publication);
        await seePageNotFound(page);
    });
});
