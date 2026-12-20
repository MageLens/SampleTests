// Copyright (c)  MageLens

const { withBlog } = require('./helpers/blog/fixtures');
const { openBlog } = require('./helpers/blog/home');
const { seeArticleInList, readArticle, seeArticleExcluded } = require('./helpers/blog/listing');
const { seeArticle, followPrivateLink } = require('./helpers/blog/article');
const { browseCategory, seeCategory } = require('./helpers/blog/category');
const { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults } = require('./helpers/blog/search');
const { browseTag, seeTag } = require('./helpers/blog/tag');
const { browseAuthor, seeAuthor } = require('./helpers/blog/author');
const { seePublishedArticleInFeed } = require('./helpers/blog/feed');

describe('Mage-OS Blog', () => {
    it('lets a reader open a published article from the blog', withBlog('article', ({ path, published }) => {
        openBlog(path);
        readArticle(published);
        seeArticle(published);
    }));

    it('opens a published article with a duplicate HTML attribute', withBlog('htmlAudit', ({ path, invalidMarkup }) => {
        openBlog(path);
        readArticle(invalidMarkup);
        seeArticle(invalidMarkup);
    }));

    it('filters category articles and keeps unpublished content private', withBlog('category', ({
        path, category, published, unrelated, draft, privateCategory
    }) => {
        openBlog(path);
        seeArticleInList(unrelated);
        browseCategory(category);
        seeCategory(category);
        seeArticleInList(published);
        seeArticleExcluded(unrelated);
        seeArticleExcluded(draft);
        followPrivateLink(draft);
        followPrivateLink(privateCategory);
    }));

    it('lets a reader find an article by its body text', withBlog('search', ({ path, published, unrelated, search }) => {
        openBlog(path);
        seeArticleInList(unrelated);
        searchBlog(path, search.published);
        seeSearchResults(search.published);
        seeArticleInSearchResults(published);
        seeArticleExcluded(unrelated);
    }));

    it('shows no results for a search that only matches a draft', withBlog('emptySearch', ({ path, draft, search }) => {
        searchBlog(path, search.draft);
        seeSearchResults(search.draft);
        seeNoSearchResults();
        seeArticleExcluded(draft);
    }));

    it('lets a reader discover another published article through its tag', withBlog('tag', ({
        path, published, taggedArticle, unrelated, draft, tag
    }) => {
        openBlog(path);
        readArticle(published);
        browseTag(tag);
        seeTag(tag);
        seeArticleInList(published);
        seeArticleExcluded(unrelated);
        seeArticleExcluded(draft);
        readArticle(taggedArticle);
        seeArticle(taggedArticle);
    }));

    it('lets a reader open an author\'s published articles', withBlog('author', ({ path, author, published, unrelated }) => {
        openBlog(path);
        readArticle(published);
        browseAuthor(author);
        seeAuthor(author);
        seeArticleInList(published);
        seeArticleExcluded(unrelated);
    }));

    it('offers an RSS feed with links to published articles', withBlog('feed', ({ path, published, draft }) => {
        openBlog(path);
        seePublishedArticleInFeed(path, published, draft);
    }));
});
