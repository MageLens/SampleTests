// Copyright (c)  MageLens

function seeUnpublishedDraft (draft) {
    cy.get('input[name="title"]:visible').should('have.value', draft.title);
    cy.get('input[name="is_active"][type="checkbox"]').should('not.be.checked');
}

module.exports = { seeUnpublishedDraft };
