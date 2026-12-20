// Copyright (c)  MageLens

const postListing = '[data-component^="mageos_blog_post_listing."]';
const postRows = '.admin__data-grid-outer-wrap:has(' + postListing + ') tbody tr.data-row';

function openBlogPosts () {
    // Magento adds the overlay when it initializes the navigation widget.
    cy.get('.admin__menu-overlay').should('exist');
    cy.get('#menu-magento-backend-content > a').click();
    cy.contains('#menu-magento-backend-content a', /^Posts$/).click();
}

function filterPostsByTitle (title) {
    // The listing renders its toolbar once the grid data provider has loaded.
    cy.get('.admin__data-grid-loading-mask' + postListing, { timeout: 60000 }).should('not.be.visible');
    // The sticky toolbar repeats this button while it is hidden.
    cy.get('[data-action="grid-filter-expand"]:visible').click();
    cy.get('.admin__data-grid-filters input[name="title"]').clear().type(title);
    cy.get('[data-action="grid-filter-apply"]').click();
    // A fresh shop can list only the draft before the filtered rows arrive.
    cy.get('.admin__data-grid-filters-current:visible').should('contain.text', title);
    cy.get('.admin__data-grid-loading-mask' + postListing).should('not.be.visible');
}

function seeDisabledDraft (draft) {
    cy.get(postRows).should(rows => {
        expect(rows).to.have.length(1);
        expect(rows.text()).to.include(draft.title).and.include('Draft');
    });
}

function openDraft (draft) {
    cy.contains(postRows, draft.title).within(() => {
        cy.get('.action-select').click();
        cy.contains('.action-menu-item', 'Edit').click();
    });
}

module.exports = { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft };
