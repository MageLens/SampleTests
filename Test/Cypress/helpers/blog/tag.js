// Copyright (c)  MageLens

/** Follow the tag link on the opened article.
 * @param {{title: string}} tag Fixture tag from this run.
 */
function browseTag (tag) {
    return cy.contains('main .mageos-blog-tags a', tag.title).click();
}

/** Verify the tag page's canonical path and heading.
 * @param {{title: string, path: string}} tag Fixture tag from this run.
 */
function seeTag (tag) {
    cy.location('pathname').should('eq', tag.path);
    return cy.get('main h1').should('contain.text', tag.title);
}

module.exports = { browseTag, seeTag };
