// Copyright (c)  MageLens

function openCategoryInListView (category) {
    cy.visit(category.path + '?product_list_mode=list');
    cy.get('main h1').should('contain.text', category.name);
}

function reloadCategory (category) {
    cy.reload();
    cy.get('main h1').should('contain.text', category.name);
}

function productAction (product, action, title) {
    const card = '#product-item-info_' + product.id;
    const button = '[data-product-id="' + product.id + '"][data-addto="' + action + '"]';
    cy.get(card + ' [title="' + title + '"], ' + button).scrollIntoView().should('be.visible').click();
}

function seeProducts (items, products) {
    cy.get(items).should('have.length', products.length);
    for (const product of products) cy.get(items).contains('a', product.name).should('be.visible');
}

module.exports = { openCategoryInListView, reloadCategory, productAction, seeProducts };
