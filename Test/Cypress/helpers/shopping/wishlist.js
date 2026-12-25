// Copyright (c)  MageLens

const { productAction, seeProducts } = require('./catalog');
const items = ':is(ol#wishlist-sidebar, ul[aria-labelledby="wishlist-sidebar"]) > li';

function signIn (shopper) {
    cy.visit(shopper.path);
    cy.get('#email').type(shopper.email);
    cy.get('#pass').type(shopper.password, { log: false });
    cy.get('button[name="send"]').click();
    cy.contains('main h1', 'My Account').should('be.visible');
}

function saveForLater (product) {
    productAction(product, 'wishlist', 'Add to Wish List');
    cy.contains(/has been added to your wish list/i).should('be.visible');
}

function seeWishList (...products) {
    seeProducts(items, products);
}

function removeFromWishList (product) {
    cy.contains(items + ' a', product.name).closest('li')
        .find('[title="Remove This Item"], button[aria-label^="Remove product"]').click();
}

module.exports = { signIn, saveForLater, seeWishList, removeFromWishList };
