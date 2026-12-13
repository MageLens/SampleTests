// Copyright (c)  MageLens

const { test } = require('./runner.cjs');
const { blog } = require('./helpers/blog/fixtures');
const { openBlog, seeBlog } = require('./helpers/blog/home');
const { seeArticleInList, readArticle, seeArticleExcluded } = require('./helpers/blog/listing');
const { seeArticle, followDraftLink } = require('./helpers/blog/article');
const { browseCategory, seeCategory, followPrivateCategoryLink } = require('./helpers/blog/category');
const { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults } = require('./helpers/blog/search');
const { browseTag, seeTag, seeAnimatedTagCloud } = require('./helpers/blog/tag');
const { browseArchive, seeArchive } = require('./helpers/blog/archive');
const { seePublishedArticleInFeed } = require('./helpers/blog/feed');

test.describe('Magefan Blog', () => {
    test('lets a reader open a published article from the blog', async ({ page, mageLensValidateHtml }) => {
        const { path, published } = await blog('article');

        await openBlog(page, path);
        await readArticle(page, published);
        await seeArticle(page, published);
        await mageLensValidateHtml?.(page);
    });

    test('audits a published article with a duplicate HTML attribute', async ({ page, mageLensValidateHtml }) => {
        const { path, invalidMarkup } = await blog('htmlAudit');

        await openBlog(page, path);
        await readArticle(page, invalidMarkup);
        await seeArticle(page, invalidMarkup);
        await mageLensValidateHtml?.(page);
    });

    test('filters category articles and keeps unpublished content private', async ({ page }) => {
        const { path, category, published, unrelated, draft, privateCategory } = await blog('category');

        await openBlog(page, path);
        await seeArticleInList(page, unrelated);
        await browseCategory(page, category);
        await seeCategory(page, category);
        await seeArticleInList(page, published);
        await seeArticleExcluded(page, unrelated);
        await seeArticleExcluded(page, draft);
        await followDraftLink(page, draft);
        await seeBlog(page, path);
        await followPrivateCategoryLink(page, privateCategory);
        await seeBlog(page, path);
    });

    test('lets a reader find an article by its body text', async ({ page }) => {
        const { path, published, unrelated, search } = await blog('search');

        await openBlog(page, path);
        await seeArticleInList(page, unrelated);
        await searchBlog(page, search.published);
        await seeSearchResults(page, search.published);
        await seeArticleInSearchResults(page, published);
        await seeArticleExcluded(page, unrelated);
    });

    test('shows no results for a search that only matches a draft', async ({ page }) => {
        const { path, draft, search } = await blog('emptySearch');

        await openBlog(page, path);
        await searchBlog(page, search.draft);
        await seeSearchResults(page, search.draft);
        await seeNoSearchResults(page);
        await seeArticleExcluded(page, draft);
    });

    test('lets a reader discover another published article through its tag', async ({ page }) => {
        const { path, published, taggedArticle, unrelated, draft, tag } = await blog('tag');

        await openBlog(page, path);
        await readArticle(page, published);
        await browseTag(page, tag);
        await seeTag(page, tag);
        await seeArticleInList(page, published);
        await seeArticleExcluded(page, unrelated);
        await seeArticleExcluded(page, draft);
        await readArticle(page, taggedArticle);
        await seeArticle(page, taggedArticle);
    });

    test('lets a reader find a published article in a monthly archive', async ({ page }) => {
        const { path, archive } = await blog('archive');

        await openBlog(page, path);
        await browseArchive(page, archive.month);
        await seeArchive(page, archive.month);
        await seeArticleInList(page, archive.published);
        await seeArticleExcluded(page, archive.otherMonth);
        await seeArticleExcluded(page, archive.draft);
        await readArticle(page, archive.published);
        await seeArticle(page, archive.published);
    });

    test('draws the animated tag cloud for a published topic', async ({ page }) => {
        const { path, tag } = await blog('tagCloud');

        await openBlog(page, path);
        await seeAnimatedTagCloud(page, tag);
    });

    test('offers an RSS feed with links to published articles', async ({ page }) => {
        const { path, published, draft } = await blog('feed');

        await openBlog(page, path);
        await seePublishedArticleInFeed(page, published, draft);
    });
});
