// Copyright (c)  MageLens

const postStatus = 'select[name="status"]';
const statusLabel = published => published ? 'Published' : 'Draft';

function seeUnpublishedDraft (draft) {
    cy.get('input[name="title"]:visible', { timeout: Cypress.config('pageLoadTimeout') })
        .should('have.value', draft.title);
    cy.get(postStatus + ' option:checked').should('have.text', statusLabel(false));
}

function savePostStatus (published) {
    const editorLoadTimeout = Cypress.config('pageLoadTimeout');
    cy.get(postStatus + ' option:checked', { timeout: editorLoadTimeout }).should('have.text', statusLabel(!published));
    cy.get(postStatus).select(statusLabel(published));
    // The form's Save action reads Page Builder stages before submitting.
    cy.window().should(win => {
        const registry = win.requirejs?.defined('uiRegistry') && win.requirejs('uiRegistry');
        const ready = ['content.short_content', 'content.content'].every(field => {
            const editor = registry && registry.get('mageos_blog_post_form.mageos_blog_post_form.' + field);
            return editor && (!editor.pageBuilder || editor.pageBuilder.isStageReady());
        });
        expect(ready, 'post content editors are ready').to.equal(true);
    });
    return cy.location('pathname').then(editorPath => {
        cy.contains('.page-actions button', /^\s*Save\s*$/).click();
        cy.get('.message-success', { timeout: editorLoadTimeout }).should('contain.text', 'Post saved.');

        // Reopen the editor so the status must reflect the persisted value.
        cy.visit(editorPath);
        cy.get(postStatus + ' option:checked', { timeout: editorLoadTimeout }).should('have.text', statusLabel(published));
        return cy.wrap(editorPath);
    });
}

module.exports = { seeUnpublishedDraft, savePostStatus };
