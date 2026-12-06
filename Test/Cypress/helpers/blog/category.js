// Copyright (c)  MageLens

/** Follow the seeded category link from the blog sidebar.
 * @param {{title: string}} category Fixture category from this run.
 */
function browseCategory (category) {
    return cy.contains('main .block-categories a', category.title).click();
}

/** Verify the category page heading.
 * @param {{title: string}} category Fixture category from this run.
 */
function seeCategory (category) {
    return cy.get('main h1').should('contain.text', category.title);
}

/** Try the direct storefront route of an unpublished category as a guest.
 * @param {{path: string}} category Fixture category with a store-relative route.
 */
function followPrivateCategoryLink (category) {
    return cy.visit(category.path);
}

module.exports = { browseCategory, seeCategory, followPrivateCategoryLink };
