// Copyright (c)  MageLens

const postTitles = '#mfBlogPostGrid tbody .col-title';

function openBlogPosts () {
    // Magento adds the overlay when it initializes the navigation widget.
    cy.get('.admin__menu-overlay').should('exist');
    cy.get('#menu-magento-backend-content > a').click();
    cy.contains('#menu-magento-backend-content a', /^Posts$/).click();
}

function filterPostsByTitle (title) {
    cy.get('#mfBlogPostGrid thead .col-title input').clear().type(title);
    cy.get('#mfBlogPostGrid [data-action="grid-filter-apply"]').click();
}

function seeDisabledDraft (draft) {
    cy.get(postTitles).should(titles => {
        expect(titles).to.have.length(1);
        expect(titles.text().trim()).to.equal(draft.title);
    });
    cy.get(postTitles).closest('tr').find('.col-status').should(status => {
        expect(status.text().trim()).to.equal('Disabled');
    });
}

function openDraft (draft) {
    // The grid binds row clicks after replacing the filtered HTML.
    cy.contains(postTitles, draft.title).should(cell => {
        const win = cell[0].ownerDocument.defaultView;
        const grid = win.jQuery('#mfBlogPostGrid').data('gridObject');
        expect(grid?.rows?.includes(cell.closest('tr')[0]), 'post row is initialized').to.equal(true);
    }).click();
}

module.exports = { openBlogPosts, filterPostsByTitle, seeDisabledDraft, openDraft };
