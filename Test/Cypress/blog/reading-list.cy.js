// Copyright (c)  MageLens

const { withBlog } = require('../helpers/blog/fixtures');
const { openBlog } = require('../helpers/blog/home');
const { readArticle } = require('../helpers/blog/listing');
const { seeArticle } = require('../helpers/blog/article');
const {
    seeEmptyReadingList, saveArticle, seeSavedArticle, openSavedArticle, removeSavedArticle
} = require('../helpers/blog/reading-list');

describe('Reading list', () => {
    it('lets a reader save an article for later and remove it after reading', withBlog('article', ({ path, published }) => {
        openBlog(path);
        seeEmptyReadingList();
        readArticle(published);
        saveArticle();
        seeSavedArticle(published);

        openBlog(path);
        openSavedArticle(published);
        seeArticle(published);

        removeSavedArticle(published);
        seeEmptyReadingList();
        openBlog(path);
        seeEmptyReadingList();
    }));
});
