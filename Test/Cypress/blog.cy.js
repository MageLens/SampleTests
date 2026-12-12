// Copyright (c)  MageLens

const { blog } = require('./helpers/blog/fixtures');
const { openBlog, seeBlog } = require('./helpers/blog/home');
const { seeArticleInList, readArticle, seeArticleExcluded } = require('./helpers/blog/listing');
const { seeArticle, followDraftLink } = require('./helpers/blog/article');
const { browseCategory, seeCategory, followPrivateCategoryLink } = require('./helpers/blog/category');
const { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults } = require('./helpers/blog/search');
const { browseTag, seeTag, seeAnimatedTagCloud } = require('./helpers/blog/tag');
const { browseArchive, seeArchive } = require('./helpers/blog/archive');
const { seePublishedArticleInFeed } = require('./helpers/blog/feed');

describe('Magefan Blog', () => {
    it('lets a reader open a published article from the blog', () => {
        const { published } = blog();

        openBlog();
        readArticle(published);
        seeArticle(published);
        if (typeof cy.mageLensValidateHtml === 'function') cy.mageLensValidateHtml();
    });

    it('audits a published article with a duplicate HTML attribute', function () {
        const { invalidMarkup } = blog();
        if (!invalidMarkup) this.skip();

        openBlog();
        readArticle(invalidMarkup);
        seeArticle(invalidMarkup);
        if (typeof cy.mageLensValidateHtml === 'function') cy.mageLensValidateHtml();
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
        seeArticleInSearchResults(published);
        seeArticleExcluded(unrelated);
    });

    it('shows no results for a search that only matches a draft', () => {
        const { draft, search } = blog();

        openBlog();
        searchBlog(search.draft);
        seeSearchResults(search.draft);
        seeNoSearchResults();
        seeArticleExcluded(draft);
    });

    it('lets a reader discover another published article through its tag', () => {
        const { published, taggedArticle, unrelated, draft, tag } = blog();

        openBlog();
        readArticle(published);
        browseTag(tag);
        seeTag(tag);
        seeArticleInList(published);
        seeArticleExcluded(unrelated);
        seeArticleExcluded(draft);
        readArticle(taggedArticle);
        seeArticle(taggedArticle);
    });

    it('lets a reader find a published article in a monthly archive', () => {
        const { archive } = blog();

        openBlog();
        browseArchive(archive.month);
        seeArchive(archive.month);
        seeArticleInList(archive.published);
        seeArticleExcluded(archive.otherMonth);
        seeArticleExcluded(archive.draft);
        readArticle(archive.published);
        seeArticle(archive.published);
    });

    it('draws the animated tag cloud for a published topic', () => {
        const { tag } = blog();

        openBlog();
        seeAnimatedTagCloud(tag);
    });

    it('offers an RSS feed with links to published articles', () => {
        const { published, draft } = blog();

        openBlog();
        seePublishedArticleInFeed(published, draft);
    });
});
