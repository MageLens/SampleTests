// Copyright (c)  MageLens

const list = '[aria-label="Reading list"]';
const savedArticle = article => cy.contains(list + ' a', article.title);

function seeEmptyReadingList () {
    cy.get(list + ' [role="status"]').should('be.visible').and('have.text', 'Your reading list is empty.');
    return cy.get(list + ' a').should('not.exist');
}

function saveArticle () {
    return cy.contains(list + ' button', 'Save article').click();
}

function seeSavedArticle (article) {
    return savedArticle(article).should('be.visible').and('have.text', article.title);
}

function openSavedArticle (article) {
    return savedArticle(article).click();
}

function removeSavedArticle (article) {
    return savedArticle(article).closest('li').contains('button', 'Remove article').click();
}

module.exports = { seeEmptyReadingList, saveArticle, seeSavedArticle, openSavedArticle, removeSavedArticle };
