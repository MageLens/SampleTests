// Copyright (c)  MageLens

/** Verify the opened article's heading and body.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
function seeArticle (article) {
    cy.get('main h1').should('contain.text', article.title);
    return cy.get('main .mageos-blog-post__content').should('contain.text', article.body);
}

/** Try the direct storefront route of a seeded draft as a guest.
 * @param {{path: string}} draft Fixture draft with a store-relative route.
 */
function followDraftLink (draft) {
    return cy.visit(draft.path, { failOnStatusCode: false });
}

module.exports = { seeArticle, followDraftLink };
