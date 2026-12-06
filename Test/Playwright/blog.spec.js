// Copyright (c)  MageLens

const { test } = require('./runner.cjs'),
    {
        blog, openBlog, seeArticleInList, readArticle, seeArticle, browseCategory, seeCategory, seeArticleExcluded,
        followDraftLink, followPrivateCategoryLink, seeBlog, searchBlog, seeSearchResults, seeArticleInSearchResults,
        seeNoSearchResults, browseTag, seeTag
    } = require('./support');

test.describe('Magefan Blog', () => {
    test('lets a reader open a published article from the blog', async ({ page }) => {
        const { published } = blog();

        await openBlog(page);
        await seeArticleInList(page, published);
        await readArticle(page, published);
        await seeArticle(page, published);
    });

    test('filters category articles and keeps unpublished content private', async ({ page }) => {
        const { category, published, unrelated, draft, privateCategory } = blog();

        await openBlog(page);
        await seeArticleInList(page, unrelated);
        await browseCategory(page, category);
        await seeCategory(page, category);
        await seeArticleInList(page, published);
        await seeArticleExcluded(page, unrelated);
        await seeArticleExcluded(page, draft);
        await followDraftLink(page, draft);
        await seeBlog(page);
        await followPrivateCategoryLink(page, privateCategory);
        await seeBlog(page);
    });

    test('lets a reader find an article by its body text', async ({ page }) => {
        const { published, unrelated, search } = blog();

        await openBlog(page);
        await seeArticleInList(page, unrelated);
        await searchBlog(page, search.published);
        await seeSearchResults(page, search.published);
        await seeArticleInSearchResults(page, published);
        await seeArticleExcluded(page, unrelated);
    });

    test('shows no results for a search that only matches a draft', async ({ page }) => {
        const { draft, search } = blog();

        await openBlog(page);
        await searchBlog(page, search.draft);
        await seeSearchResults(page, search.draft);
        await seeNoSearchResults(page);
        await seeArticleExcluded(page, draft);
    });

    test('lets a reader discover another published article through its tag', async ({ page }) => {
        const { published, taggedArticle, unrelated, draft, tag } = blog();

        await openBlog(page);
        await seeArticleInList(page, unrelated);
        await readArticle(page, published);
        await browseTag(page, tag);
        await seeTag(page, tag);
        await seeArticleInList(page, published);
        await seeArticleExcluded(page, unrelated);
        await seeArticleExcluded(page, draft);
        await readArticle(page, taggedArticle);
        await seeArticle(page, taggedArticle);
    });
});
