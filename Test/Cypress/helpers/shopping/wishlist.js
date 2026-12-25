// Copyright (c)  MageLens

const { productAction, seeProducts } = require('./catalog');
const items = ':is(ol#wishlist-sidebar, ul[aria-labelledby="wishlist-sidebar"]) > li';

// Luma binds the customer greeting and form submission handlers after page load.
function waitForCustomerHeader (expected) {
    const greeting = `header [data-bind="scope: 'customer'"]`;
    cy.get('body').then(body => {
        if (body.find(greeting).length) cy.get(greeting).first().invoke('text').should('match', expected);
    });
}

function signIn (shopper) {
    cy.visit(shopper.path);
    waitForCustomerHeader(/\S/);
    cy.get('main input[name="login[username]"]').type(shopper.email);
    cy.get('main input[name="login[password]"]').type(shopper.password, { log: false });
    cy.get('form:has(input[name="login[username]"]) button[name="send"]').click();
    cy.contains('main h1', 'My Account').should('be.visible');
    waitForCustomerHeader(/Welcome, .+!/);
}

function saveForLater (product) {
    waitForCustomerHeader(/Welcome, .+!/);
    productAction(product, 'wishlist', 'Add to Wish List');
    cy.contains(/has been added to your wish list/i).should('be.visible');
}

function seeWishList (...products) {
    seeProducts(items, products);
}

function removeFromWishList (product) {
    cy.get(items).contains('a', product.name).closest('li')
        .find('[title="Remove This Item"], button[aria-label^="Remove product"]').click();
}

module.exports = { signIn, saveForLater, seeWishList, removeFromWishList };
