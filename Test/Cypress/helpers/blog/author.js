// Copyright (c)  MageLens

/** Follow the author link on the opened article.
 * @param {{name: string}} author Fixture author from this run.
 */
function browseAuthor (author) {
    return cy.contains('main .mageos-blog-post__meta a', author.name).click();
}

/** Verify the author page's canonical path and heading.
 * @param {{name: string, path: string}} author Fixture author from this run.
 */
function seeAuthor (author) {
    cy.location('pathname').should('eq', author.path);
    return cy.get('main h1').should('contain.text', author.name);
}

module.exports = { browseAuthor, seeAuthor };
