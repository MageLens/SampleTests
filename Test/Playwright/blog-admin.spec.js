// Copyright (c)  MageLens

const { test } = require('./runner.cjs');
const { blog } = require('./helpers/blog/fixtures');
const { signInToAdmin } = require('./helpers/admin/sign-in');
const { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft } = require('./helpers/blog/admin/posts');
const { seeUnpublishedDraft } = require('./helpers/blog/admin/post-editor');
const { followDraftLink } = require('./helpers/blog/article');
const { seeBlog } = require('./helpers/blog/home');

// Playwright traces record form input, including the Admin password.
test.use({ trace: 'off' });

test.describe('Magefan Blog Admin', () => {
    test('lets an editor find and open a draft that storefront readers cannot access', async ({ page, baseURL }) => {
        const { admin, draft } = blog();

        await signInToAdmin(page, baseURL, admin);
        await openBlogPosts(page);
        await filterPostsByTitle(page, draft.title);
        await seeDisabledDraft(page, draft);
        await openDraft(page, draft);
        await seeUnpublishedDraft(page, draft);

        await followDraftLink(page, draft);
        await seeBlog(page);
    });
});
