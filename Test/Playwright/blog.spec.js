// Copyright (c)  MageLens

const { test } = require('@playwright/test');
const { prepare: blog } = require('./fixtures.cjs');
const { openBlog, seePageNotFound } = require('./helpers/blog/home');
const { seeArticleInList, readArticle, seeArticleExcluded } = require('./helpers/blog/listing');
const { seeArticle, findSignIn, followDraftLink } = require('./helpers/blog/article');
const { browseCategory, seeCategory, followPrivateCategoryLink } = require('./helpers/blog/category');
const { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults } = require('./helpers/blog/search');
const { browseTag, seeTag } = require('./helpers/blog/tag');
const { browseAuthor, seeAuthor } = require('./helpers/blog/author');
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
});

if (process.env.SAMPLE_LUMA_READING_LIST === '1') {
    const { expect } = require('@playwright/test');

    test.describe('Luma article tools', () => {
        test('reveals and masks the sign-in password from a published article', async ({ page }) => {
            const { published } = await blog('article');
            await page.goto(published.path);
            await seeArticle(page, published);
            await page.locator('header .authorization-link a').filter({ hasText: 'Sign In' }).click();
            const field = page.locator('#login-form input[name="login[password]"]');
            const toggle = page.locator('#login-form [data-role="show-password"]');
            const sample = 'trail-map';
            await expect(field).toBeVisible();
            await expect(field).toHaveAttribute('type', 'password');
            await field.fill(sample);
            await toggle.check();
            await expect(field).toHaveValue(sample);
            await expect(field).toHaveAttribute('type', 'text');
            await toggle.uncheck();
            await expect(field).toHaveValue(sample);
            await expect(field).toHaveAttribute('type', 'password');
        });

        test('adds a published article to the reading list and removes it', async ({ page }) => {
            const { published } = await blog('article');
            await page.goto(published.path);
            await seeArticle(page, published);
            const list = page.getByRole('region', { name: 'Reading list' });
            const output = list.getByRole('status');
            await expect(output).toBeVisible();
            await expect(output).toHaveText('Your reading list is empty.');
            await list.getByRole('button', { name: 'Save article' }).click();
            await expect(output).toHaveText(published.title);
            await list.getByRole('button', { name: 'Remove article' }).click();
            await expect(output).toHaveText('Your reading list is empty.');
        });
    });
}
