// Copyright (c)  MageLens

const meta = 'main .mageos-blog-post__meta';

function seeByline (author) {
    cy.contains(meta + ' a', author.name).should('be.visible').should(link => {
        expect(link[0].pathname).to.eq(author.path);
    });
}

function seeNoByline (author) {
    cy.get(meta).should('have.length', 1).and('not.contain.text', author.name);
    cy.get(meta + ' a').should('not.exist');
}

/** Follow the author link on the opened article.
 * @param {{name: string}} author Fixture author from this run.
 */
function browseAuthor (author) {
    return cy.contains(meta + ' a', author.name).click();
}

/** Verify the author page's canonical path and heading.
 * @param {{name: string, path: string}} author Fixture author from this run.
 */
function seeAuthor (author) {
    cy.location('pathname').should('eq', author.path);
    return cy.get('main h1').should('contain.text', author.name);
}

module.exports = { browseAuthor, seeAuthor, seeByline, seeNoByline };
