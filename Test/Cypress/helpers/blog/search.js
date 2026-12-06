// Copyright (c)  MageLens

const { articleTitle } = require('./listing');

/** Submit the blog sidebar search form.
 * @param {string} query Search phrase from the prepared fixtures.
 */
function searchBlog (query) {
    cy.get('#blog_search_mini_form input[name="q"]').type(query);
    return cy.get('#blog_search_mini_form button[type="submit"]').click();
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
    return cy.get('main .message.info.empty').should('be.visible');
}

module.exports = { searchBlog, seeSearchResults, seeArticleInSearchResults, seeNoSearchResults };
