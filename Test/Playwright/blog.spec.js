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
        const { published } = blog();

        await openBlog(page);
        await readArticle(page, published);
        await seeArticle(page, published);
        await mageLensValidateHtml?.(page);
    });

    test('audits a published article with a duplicate HTML attribute', async ({ page, mageLensValidateHtml }) => {
        const { invalidMarkup } = blog();
        test.skip(!invalidMarkup, 'Seed with SAMPLE_HTML_VALIDATION=1 to publish the invalid markup example.');

        await openBlog(page);
        await readArticle(page, invalidMarkup);
        await seeArticle(page, invalidMarkup);
        await mageLensValidateHtml?.(page);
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
        const { archive } = blog();

        await openBlog(page);
        await browseArchive(page, archive.month);
        await seeArchive(page, archive.month);
        await seeArticleInList(page, archive.published);
        await seeArticleExcluded(page, archive.otherMonth);
        await seeArticleExcluded(page, archive.draft);
        await readArticle(page, archive.published);
        await seeArticle(page, archive.published);
    });

    test('draws the animated tag cloud for a published topic', async ({ page }) => {
        const { tag } = blog();

        await openBlog(page);
        await seeAnimatedTagCloud(page, tag);
    });

    test('offers an RSS feed with links to published articles', async ({ page }) => {
        const { published, draft } = blog();

        await openBlog(page);
        await seePublishedArticleInFeed(page, published, draft);
    });
});
