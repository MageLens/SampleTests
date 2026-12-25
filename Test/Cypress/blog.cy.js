// Copyright (c)  MageLens

const { withBlog } = require('./helpers/blog/fixtures');
const { openBlog, seePageNotFound } = require('./helpers/blog/home');
const { seeArticleInList, readArticle, seeArticleExcluded } = require('./helpers/blog/listing');
const { seeArticle, findSignIn, followDraftLink } = require('./helpers/blog/article');
const { browseCategory, seeCategory, followPrivateCategoryLink } = require('./helpers/blog/category');
const { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults } = require('./helpers/blog/search');
const { browseTag, seeTag } = require('./helpers/blog/tag');
const { browseAuthor, seeAuthor } = require('./helpers/blog/author');
const { seePublishedArticleInFeed } = require('./helpers/blog/feed');

describe('Mage-OS Blog', () => {
    it('lets a reader open a published article from the blog', withBlog('article', ({ path, published }) => {
        openBlog(path);
        readArticle(published);
        seeArticle(published);
        findSignIn();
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
        followDraftLink(draft);
        seePageNotFound();
        followPrivateCategoryLink(privateCategory);
        seePageNotFound();
    }));

    it('lets a reader find an article by its body text', withBlog('search', ({ path, published, unrelated, search }) => {
        openBlog(path);
        seeArticleInList(unrelated);
        searchBlog(search.published);
        seeSearchResults(search.published);
        seeArticleInSearchResults(published);
        seeArticleExcluded(unrelated);
    }));

    it('shows no results for a search that only matches a draft', withBlog('emptySearch', ({ path, draft, search }) => {
        openBlog(path);
        searchBlog(search.draft);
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
        seePublishedArticleInFeed(published, draft);
    }));
});

if (Cypress.expose('lumaReadingList')) {
    describe('Luma article tools', () => {
        it('reveals and masks the sign-in password from a published article', withBlog('article', ({ published }) => {
            cy.visit(published.path);
            seeArticle(published);
            cy.contains('header .authorization-link a', 'Sign In').click();
            const field = '#login-form input[name="login[password]"]';
            const toggle = '#login-form [data-role="show-password"]';
            const sample = 'trail-map';
            cy.get(field).should('be.visible').and('have.attr', 'type', 'password');
            cy.get(field).type(sample);
            cy.get(toggle).check();
            cy.get(field).should('have.value', sample).and('have.attr', 'type', 'text');
            cy.get(toggle).uncheck();
            cy.get(field).should('have.value', sample).and('have.attr', 'type', 'password');
        }));

        it('adds a published article to the reading list and removes it', withBlog('article', ({ published }) => {
            cy.visit(published.path);
            seeArticle(published);
            const list = '[aria-label="Reading list"]';
            const output = list + ' [role="status"]';
            cy.get(output).should('be.visible').and('have.text', 'Your reading list is empty.');
            cy.contains(list + ' button', 'Save article').click();
            cy.get(output).should('be.visible').and('have.text', published.title);
            cy.contains(list + ' button', 'Remove article').click();
            cy.get(output).should('be.visible').and('have.text', 'Your reading list is empty.');
        }));
    });
}
