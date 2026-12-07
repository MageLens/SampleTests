// Copyright (c)  MageLens

const { blog } = require('./helpers/blog/fixtures');
const { signInToAdmin } = require('./helpers/admin/sign-in');
const { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft } = require('./helpers/blog/admin/posts');
const { seeUnpublishedDraft, savePostStatus } = require('./helpers/blog/admin/post-editor');
const { followDraftLink, seeArticle } = require('./helpers/blog/article');
const { openBlog, seeBlog } = require('./helpers/blog/home');
const { readArticle } = require('./helpers/blog/listing');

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

    it('lets an editor publish a draft and take it offline again', () => {
        const { admin, publication } = blog();

        // Chrome can reject the Admin theme's navigation animation inside Cypress's frame.
        cy.on('uncaught:exception', (error, _runnable, promise) => {
            if (promise && error.message.includes(
                'Transition was aborted because of invalid state. ViewTransition opt-in disabled'
            )) {
                return false;
            }
        });

        signInToAdmin(admin);
        openBlogPosts();
        filterPostsByTitle(publication.title);
        seeDisabledDraft(publication);
        openDraft(publication);
        seeUnpublishedDraft(publication);
        savePostStatus(true);

        cy.location('pathname').then(editorPath => {
            openBlog();
            readArticle(publication);
            seeArticle(publication);

            cy.visit(editorPath);
            savePostStatus(false);
            followDraftLink(publication);
            seeBlog();
        });
    });
});
