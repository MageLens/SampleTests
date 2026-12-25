// Copyright (c)  MageLens

const { productAction, seeProducts } = require('./catalog');
const sidebar = '[data-role="compare-products-sidebar"], [x-data="initCompareOnCompareSidebar"]';
const items = ':is(#compare-items, ul[aria-labelledby="compare-sidebar"]) > li';

function addToComparison (product) {
    productAction(product, 'compare', 'Add to Compare');
}

function seeComparison (...products) {
    seeProducts(items, products);
}

function confirmRemoval (control, accept) {
    control.then(button => {
        if (button.is('button')) {
            const answer = cy.stub().returns(accept);
            cy.once('window:confirm', answer);
            cy.wrap(button).click().then(() => expect(answer).to.have.been.calledOnce);
        } else {
            cy.wrap(button).click();
            cy.contains('[data-role="action"]', accept ? 'OK' : 'Cancel').click();
            cy.get('[data-role="modal-content"]:visible').should('not.exist');
        }
    });
}

function removeButton (product) {
    return cy.get(items).contains('a', product.name).closest('li')
        .find('[title="Remove This Item"], button[aria-label^="Remove product"]');
}

function cancelRemoval (product) {
    confirmRemoval(removeButton(product), false);
}

function removeFromComparison (product) {
    confirmRemoval(removeButton(product), true);
}

function clearComparison () {
    confirmRemoval(cy.get('#compare-clear-all, button[aria-label="Remove all Products"]'), true);
}

function seeEmptyComparison () {
    cy.get(sidebar).should('exist');
    cy.get(items).should('not.exist');
    cy.get('#compare-clear-all, button[aria-label="Remove all Products"]').should('not.exist');
}

module.exports = { addToComparison, seeComparison, cancelRemoval, removeFromComparison, clearComparison, seeEmptyComparison };
