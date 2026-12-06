// Copyright (c)  MageLens

function browseArchive (month) {
    return cy.contains('main .block-archive a', month).click();
}

function seeArchive (month) {
    return cy.get('main h1').should('contain.text', month);
}

module.exports = { browseArchive, seeArchive };
