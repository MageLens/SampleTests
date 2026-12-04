// Copyright (c)  MageLens

const { blog, openBlog, seeArticleInList, readArticle, seeArticle, browseCategory, seeCategory, seeArticleExcluded, followDraftLink, followPrivateCategoryLink, seeBlog } = require('./support');

describe('Magefan Blog', () => {
    it('lets a reader open a published article from the blog', () => {
        const { published } = blog();

        openBlog();
        seeArticleInList(published);
        readArticle(published);
        seeArticle(published);
    });

    it('filters category articles and keeps unpublished content private', () => {
        const { category, published, unrelated, draft, privateCategory } = blog();

        openBlog();
        seeArticleInList(unrelated);
        browseCategory(category);
        seeCategory(category);
        seeArticleInList(published);
        seeArticleExcluded(unrelated);
        seeArticleExcluded(draft);
        followDraftLink(draft);
        seeBlog();
        followPrivateCategoryLink(privateCategory);
        seeBlog();
    });
});
