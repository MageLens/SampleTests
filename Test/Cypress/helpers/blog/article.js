// Copyright (c)  MageLens

/** Verify the opened article's heading and body.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
function seeArticle (article) {
    cy.get('main h1').should('contain.text', article.title);
    return cy.get('main .mageos-blog-post__content').should('contain.text', article.body);
}

/** Guests can find Sign In directly on Luma or in the My Account menu on Hyvä. */
function findSignIn () {
    return cy.get('body').then(body => {
        if (!body.find('#customer-menu').length) {
            return cy.contains('header .authorization-link a', 'Sign In').should('be.visible');
        }

        const menu = () => cy.get('#customer-menu');
        const signIn = () => cy.contains('nav[aria-label="My Account"] a', 'Sign In');
        signIn().should('not.be.visible');
        menu().click();
        signIn().should('be.visible');
        menu().click();
        return signIn().should('not.be.visible');
    });
}

/** Try the direct storefront route of a seeded draft as a guest.
 * @param {{path: string}} draft Fixture draft with a store-relative route.
 */
function followDraftLink (draft) {
    return cy.visit(draft.path, { failOnStatusCode: false });
}

module.exports = { seeArticle, findSignIn, followDraftLink };
