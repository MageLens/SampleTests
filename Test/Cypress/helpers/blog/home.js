// Copyright (c)  MageLens

/** Open the configured blog home page within the current store view. */
function openBlog (path) {
    return cy.visit(path);
}

/** Verify the reader sees the store's page-not-found page instead of unavailable content. */
function seePageNotFound () {
    cy.title().should('eq', '404 Not Found');
    return cy.get('main h1').should('contain.text', 'Whoops, our bad...');
}

module.exports = { openBlog, seePageNotFound };
