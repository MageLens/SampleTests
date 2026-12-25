// Copyright (c)  MageLens

function openCategory (category) {
    cy.visit(category.path);
    cy.get('main h1').should('contain.text', category.name);
}

function reloadCategory () {
    cy.reload();
    cy.get('main h1').should('contain.text', 'Trail gear');
}

function productAction (product, action, title) {
    const card = '[data-container]:has(form[data-product-sku="' + product.sku + '"])';
    const button = '[data-product-id="' + product.id + '"][data-addto="' + action + '"]';
    cy.get(card + ' [title="' + title + '"], ' + button).first().scrollIntoView().should('be.visible').click();
}

function seeProducts (items, products) {
    cy.get(items).should('have.length', products.length);
    for (const product of products) cy.contains(items + ' a', product.name).should('be.visible');
}

module.exports = { openCategory, reloadCategory, productAction, seeProducts };
