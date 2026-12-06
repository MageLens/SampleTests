// Copyright (c)  MageLens

/** Follow the tag link on the opened article.
 * @param {{title: string}} tag Fixture tag from this run.
 */
function browseTag (tag) {
    return cy.contains('main .post-tags a', tag.title).click();
}

/** Verify the tag page's canonical path and heading.
 * @param {{title: string, path: string}} tag Fixture tag from this run.
 */
function seeTag (tag) {
    cy.location('pathname').should('eq', tag.path);
    return cy.get('main h1').should('contain.text', tag.title);
}

function seeAnimatedTagCloud (tag) {
    const canvasSelector = 'main .block-tagclaud canvas';
    cy.get(canvasSelector).scrollIntoView().should('be.visible').should(([canvas]) => {
        const { width, height } = canvas;
        const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
        const hasDrawnPixels = pixels.some((value, index) => index % 4 === 3 && value > 0);
        expect(hasDrawnPixels, 'visible pixels drawn on the tag canvas').to.equal(true);
    });
    // The canvas draws the links supplied by its fallback markup.
    return cy.get(canvasSelector).find('a').filter((_, link) => link.textContent.trim() === tag.title)
        .should(([link]) => expect(new URL(link.href).pathname).to.equal(tag.path));
}

module.exports = { browseTag, seeTag, seeAnimatedTagCloud };
