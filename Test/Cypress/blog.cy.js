// Copyright (c)  MageLens

const {
    blog, openBlog, seeArticleInList, readArticle, seeArticle, browseCategory, seeCategory, seeArticleExcluded,
    followDraftLink, followPrivateCategoryLink, seeBlog, searchBlog, seeSearchResults, seeNoSearchResults
} = require('./support');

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

    it('lets a reader find an article by its body text', () => {
        const { published, unrelated, search } = blog();

        openBlog();
        seeArticleInList(unrelated);
        searchBlog(search.published);
        seeSearchResults(search.published);
        seeArticleInList(published);
        seeArticleExcluded(unrelated);
        readArticle(published);
        seeArticle(published);
    });

    it('shows no results for a search that only matches a draft', () => {
        const { draft, search } = blog();

        openBlog();
        searchBlog(search.draft);
        seeSearchResults(search.draft);
        seeNoSearchResults();
        seeArticleExcluded(draft);
    });
});
