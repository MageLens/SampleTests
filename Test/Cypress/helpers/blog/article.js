// Copyright (c)  MageLens

/** Verify the opened article's heading and body.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
function seeArticle (article) {
    cy.get('main h1').should('contain.text', article.title);
    return cy.get('main .mageos-blog-post__content').should('contain.text', article.body);
}

/** Try the direct storefront route of unpublished content as a guest.
 * @param {{path: string}} record Fixture draft or private category with a store-relative route.
 */
function followPrivateLink (record) {
    cy.intercept('GET', record.path).as('privateLink');
    cy.visit(record.path, { failOnStatusCode: false });
    return cy.wait('@privateLink').its('response.statusCode').should('eq', 404);
}

module.exports = { seeArticle, followPrivateLink };
