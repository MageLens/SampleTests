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
    const saveRequest = enabled ? 'publishBlogPost' : 'unpublishBlogPost';
    const editorLoadTimeout = Cypress.config('pageLoadTimeout');
    cy.intercept({ method: 'POST', pathname: /\/blog\/post\/save\// }).as(saveRequest);
    cy.contains('button', 'Save and Continue Edit').click();
    cy.wait('@' + saveRequest, { responseTimeout: editorLoadTimeout }).then(({ response }) => {
        expect(response.statusCode).to.be.within(300, 399);
        expect(response.headers.location).to.match(/\/blog\/post\/edit\//);
    });
    cy.get(postStatus, { timeout: editorLoadTimeout }).should(enabled ? 'be.checked' : 'not.be.checked');
    cy.get('.message-error').should('not.exist');

    // Reopen the editor so the switch must reflect the persisted value.
    cy.reload();
    cy.get(postStatus, { timeout: editorLoadTimeout }).should(enabled ? 'be.checked' : 'not.be.checked');
}

module.exports = { seeUnpublishedDraft, savePostStatus };
