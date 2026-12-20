// Copyright (c)  MageLens

const { articleTitle } = require('./listing');

/** Open the blog search results; the blog offers no search form.
 * @param {string} path Store-relative blog home path.
 * @param {string} query Search phrase from the prepared fixtures.
 */
function searchBlog (path, query) {
    return cy.visit(path + '/search?q=' + encodeURIComponent(query));
}

/** Verify the results page is for the submitted query.
 * @param {string} query Search phrase from the prepared fixtures.
 */
function seeSearchResults (query) {
    return cy.get('main h1').should('contain.text', query);
}

/** Verify the result is visible and links to the matching article.
 * @param {{title: string, path: string}} article Fixture article with its canonical storefront path.
 */
function seeArticleInSearchResults (article) {
    return cy.location('origin').then(origin => {
        return articleTitle(article).should('be.visible').and('have.prop', 'href', new URL(article.path, origin).href);
    });
}

/** Verify the search results show the empty state. */
function seeNoSearchResults () {
    return cy.get('main .mageos-blog-empty').should('be.visible');
}

module.exports = { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults };
