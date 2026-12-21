// Copyright (c)  MageLens

const { followDraftLink } = require('./article');

/** Open the seeded category page.
 * @param {{path: string}} category Fixture category with a store-relative route.
 */
function browseCategory (category) {
    return cy.visit(category.path);
}

/** Verify the category page heading.
 * @param {{title: string}} category Fixture category from this run.
 */
function seeCategory (category) {
    return cy.get('main h1').should('contain.text', category.title);
}

/** Try the direct storefront route of an unpublished category as a guest. */
const followPrivateCategoryLink = followDraftLink;

module.exports = { browseCategory, seeCategory, followPrivateCategoryLink };
