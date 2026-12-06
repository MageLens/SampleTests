// Copyright (c)  MageLens

const { blog } = require('./helpers/blog/fixtures');
const { signInToAdmin } = require('./helpers/admin/sign-in');
const { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft } = require('./helpers/blog/admin/posts');
const { seeUnpublishedDraft } = require('./helpers/blog/admin/post-editor');
const { followDraftLink } = require('./helpers/blog/article');
const { seeBlog } = require('./helpers/blog/home');

describe('Magefan Blog Admin', () => {
    it('lets an editor find and open a draft that storefront readers cannot access', function () {
        cy.env(['MAGENTO_ADMIN_USER', 'MAGENTO_ADMIN_PASSWORD'], { log: false }).then(credentials => {
            const password = credentials.MAGENTO_ADMIN_PASSWORD;
            if (password == null || password === '') return this.skip();

            const { admin, draft } = blog();
            expect(admin?.path, 'Admin path from npm run fixtures').to.be.a('string').and.not.be.empty;
            signInToAdmin(admin.path, credentials.MAGENTO_ADMIN_USER || 'application', password);
            openBlogPosts();
            filterPostsByTitle(draft.title);
            seeDisabledDraft(draft);
            openDraft(draft);
            seeUnpublishedDraft(draft);

            followDraftLink(draft);
            seeBlog();
        });
    });
});
