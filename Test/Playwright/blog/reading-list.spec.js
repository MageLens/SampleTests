// Copyright (c)  MageLens

const { test } = require('@playwright/test');
const { prepare: blog } = require('../fixtures.cjs');
const { openBlog } = require('../helpers/blog/home');
const { readArticle } = require('../helpers/blog/listing');
const { seeArticle } = require('../helpers/blog/article');
const {
    seeEmptyReadingList, saveArticle, seeSavedArticle, openSavedArticle, removeSavedArticle
} = require('../helpers/blog/reading-list');

test.describe('Reading list', () => {
    test('lets a reader save an article for later and remove it after reading', async ({ page }) => {
        const { path, published } = await blog('article');

        await openBlog(page, path);
        await seeEmptyReadingList(page);
        await readArticle(page, published);
        await saveArticle(page);
        await seeSavedArticle(page, published);

        await openBlog(page, path);
        await openSavedArticle(page, published);
        await seeArticle(page, published);

        await removeSavedArticle(page, published);
        await seeEmptyReadingList(page);
        await openBlog(page, path);
        await seeEmptyReadingList(page);
    });
});
