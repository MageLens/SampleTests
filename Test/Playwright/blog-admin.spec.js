// Copyright (c)  MageLens

const { expect, test } = require('./runner.cjs');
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
        const password = process.env.MAGENTO_ADMIN_PASSWORD;
        test.skip(!password, 'Set MAGENTO_ADMIN_PASSWORD to run the Blog Admin journey.');

        const { admin, draft } = blog();
        expect(admin?.path, 'Admin path from npm run fixtures').toBeTruthy();
        await signInToAdmin(page, admin.path, {
            baseURL,
            username: process.env.MAGENTO_ADMIN_USER || 'application',
            password
        });
        await openBlogPosts(page);
        await filterPostsByTitle(page, draft.title);
        await seeDisabledDraft(page, draft);
        await openDraft(page, draft);
        await seeUnpublishedDraft(page, draft);

        await followDraftLink(page, draft);
        await seeBlog(page);
    });
});
