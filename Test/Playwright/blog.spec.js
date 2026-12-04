// Copyright (c)  MageLens

const { test } = require('../../../../../../../playwright/support.cjs'),
    { blog, openBlog, seeArticleInList, readArticle, seeArticle, browseCategory, seeCategory, seeArticleExcluded, followDraftLink, followPrivateCategoryLink, seeBlog } = require('./support');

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
});
