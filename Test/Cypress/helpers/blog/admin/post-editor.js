// Copyright (c)  MageLens

const postStatus = 'input[name="is_active"][type="checkbox"]';

function seeUnpublishedDraft (draft) {
    cy.get('input[name="title"]:visible', { timeout: Cypress.config('pageLoadTimeout') })
        .should('have.value', draft.title);
    cy.get(postStatus).should('not.be.checked');
}

function savePostStatus (enabled) {
    cy.get(postStatus).should(enabled ? 'not.be.checked' : 'be.checked');
    cy.get(postStatus + ' + label').click();
    cy.get(postStatus).should(enabled ? 'be.checked' : 'not.be.checked');
    // The form's Save action reads Page Builder stages before submitting.
    cy.window().should(win => {
        const registry = win.requirejs?.defined('uiRegistry') && win.requirejs('uiRegistry');
        const ready = ['general.content', 'short_content.short_content'].every(field => {
            const editor = registry && registry.get('blog_post_form.blog_post_form.' + field);
            return editor && (!editor.pageBuilder || editor.pageBuilder.isStageReady());
        });
        expect(ready, 'post content editors are ready').to.equal(true);
    });
    cy.contains('button', 'Save and Continue Edit').click();
    cy.get('.message-success', { timeout: Cypress.config('pageLoadTimeout') })
        .should('contain.text', 'Post has been saved.');
    cy.get(postStatus).should(enabled ? 'be.checked' : 'not.be.checked');
}

module.exports = { seeUnpublishedDraft, savePostStatus };
