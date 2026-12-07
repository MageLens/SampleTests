// Copyright (c)  MageLens

const postStatus = 'input[name="is_active"][type="checkbox"]';

function seeUnpublishedDraft (draft) {
    cy.get('input[name="title"]:visible').should('have.value', draft.title);
    cy.get(postStatus).should('not.be.checked');
}

function savePostStatus (enabled) {
    cy.get(postStatus).should(enabled ? 'not.be.checked' : 'be.checked');
    cy.get(postStatus + ' + label').click();
    cy.get(postStatus).should(enabled ? 'be.checked' : 'not.be.checked');
    cy.contains('button', 'Save and Continue Edit').click();
    cy.get('.message-success').should('contain.text', 'Post has been saved.');
    cy.get(postStatus).should(enabled ? 'be.checked' : 'not.be.checked');
}

module.exports = { seeUnpublishedDraft, savePostStatus };
