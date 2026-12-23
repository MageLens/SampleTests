// Copyright (c)  MageLens

const { test } = require('@playwright/test');
const { prepare: blog } = require('./fixtures.cjs');
const { openBlog, seePageNotFound } = require('./helpers/blog/home');
const { seeArticleInList, readArticle, seeArticleExcluded } = require('./helpers/blog/listing');
const { seeArticle, findSignIn, followDraftLink } = require('./helpers/blog/article');
const { browseCategory, seeCategory, followPrivateCategoryLink } = require('./helpers/blog/category');
const { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults } = require('./helpers/blog/search');
const { browseTag, seeTag } = require('./helpers/blog/tag');
const { browseAuthor, seeAuthor, seeByline, seeNoByline } = require('./helpers/blog/author');
const { seePublishedArticleInFeed } = require('./helpers/blog/feed');

test.describe('Mage-OS Blog', () => {
    test('lets a reader open a published article from the blog', async ({ page }) => {
        const { path, published } = await blog('article');

        await openBlog(page, path);
        await readArticle(page, published);
        await seeArticle(page, published);
        await findSignIn(page);
    });

    test('opens a published article with a duplicate HTML attribute', async ({ page }) => {
        const { path, invalidMarkup } = await blog('htmlAudit');

        await openBlog(page, path);
        await readArticle(page, invalidMarkup);
        await seeArticle(page, invalidMarkup);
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
        await seePageNotFound(page);
        await followPrivateCategoryLink(page, privateCategory);
        await seePageNotFound(page);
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

    test('lets a reader open an author\'s published articles', async ({ page }) => {
        const { path, author, published, unrelated } = await blog('author');

        await openBlog(page, path);
        await readArticle(page, published);
        await browseAuthor(page, author);
        await seeAuthor(page, author);
        await seeArticleInList(page, published);
        await seeArticleExcluded(page, unrelated);
    });

    test('offers an RSS feed with links to published articles', async ({ page }) => {
        const { path, published, draft } = await blog('feed');

        await openBlog(page, path);
        await seePublishedArticleInFeed(page, published, draft);
    });

    test('hides the byline when Show Author is disabled for the store view', async ({ page }) => {
        const { author, published } = await blog('byline');
        await page.goto(published.path);
        await seeArticle(page, published);
        await seeByline(page, author);

        await blog('hideAuthor');
        await page.reload();
        await seeArticle(page, published);
        await seeNoByline(page, author);
    });
});
