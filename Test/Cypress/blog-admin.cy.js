// Copyright (c)  MageLens

const { blog } = require('./helpers/blog/fixtures');
const { signInToAdmin } = require('./helpers/admin/sign-in');
const { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft } = require('./helpers/blog/admin/posts');
const { seeUnpublishedDraft } = require('./helpers/blog/admin/post-editor');
const { followDraftLink } = require('./helpers/blog/article');
const { seeBlog } = require('./helpers/blog/home');

describe('Magefan Blog Admin', () => {
    it('lets an editor find and open a draft that storefront readers cannot access', () => {
        const { admin, draft } = blog();

        signInToAdmin(admin);
        openBlogPosts();
        filterPostsByTitle(draft.title);
        seeDisabledDraft(draft);
        openDraft(draft);
        seeUnpublishedDraft(draft);

        followDraftLink(draft);
        seeBlog();
    });
});
