// Copyright (c)  MageLens

const articleLinks = '.post-list .post-title a';
const articleTitle = article => cy.contains('main ' + articleLinks, article.title);
const nextPageLink = '.toolbar-blog-posts :is(.pages-item-next a, a.pages-item-next)[href]:not([aria-disabled="true"])';

/** Read the blog fixtures prepared for this coverage run. */
function blog () {
    return Cypress.expose('projectFixtures').Magefan_Blog;
}

/** Open the configured blog home page within the current store view. */
function openBlog () {
    return cy.visit(blog().path);
}

/** Verify that a seeded article is visible in the current listing.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
function seeArticleInList (article) {
    return articleTitle(article).should('be.visible');
}

/** Follow a seeded article's title, advancing through the listing as needed.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
function readArticle (article) {
    return cy.get('main').then(main => {
        const links = main.find(articleLinks).filter(':visible').toArray();
        if (links.some(link => link.textContent.includes(article.title))) {
            return articleTitle(article).click();
        }

        const next = main.find(nextPageLink).filter(':visible').first();
        expect(next, 'Next blog page while looking for ' + article.title).to.have.length(1);
        return cy.location('href').then(currentUrl => {
            cy.wrap(next).click();
            cy.location('href').should('not.eq', currentUrl);
            return readArticle(article);
        });
    });
}

/** Verify the opened article's heading and body.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
function seeArticle (article) {
    cy.get('main h1').should('contain.text', article.title);
    return cy.get('main .post-content').should('contain.text', article.body);
}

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

/** Verify that a seeded article is absent from the loaded listing.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
function seeArticleExcluded (article) {
    return articleTitle(article).should('not.exist');
}

/** Try the direct storefront route of a seeded draft as a guest.
 * @param {{path: string}} draft Fixture draft with a store-relative route.
 */
function followDraftLink (draft) {
    return cy.visit(draft.path);
}

/** Try the direct storefront route of an unpublished category as a guest.
 * @param {{path: string}} category Fixture category with a store-relative route.
 */
function followPrivateCategoryLink (category) {
    return cy.visit(category.path);
}

/** Verify that the reader was returned to the blog after trying unavailable content. */
function seeBlog () {
    return cy.location('pathname').should('eq', blog().path);
}

/** Submit the blog sidebar search form.
 * @param {string} query Search phrase from the prepared fixtures.
 */
function searchBlog (query) {
    cy.get('#blog_search_mini_form input[name="q"]').type(query);
    return cy.get('#blog_search_mini_form button[type="submit"]').click();
}

/** Verify the results page is for the submitted query.
 * @param {string} query Search phrase from the prepared fixtures.
 */
function seeSearchResults (query) {
    return cy.get('main h1').should('contain.text', query);
}

/** Verify the result is visible and links to the matching article.
 * @param {{title: string, path: string}} article Fixture article with its canonical storefront path.
 */
function seeArticleInSearchResults (article) {
    return cy.location('origin').then(origin => {
        return articleTitle(article).should('be.visible').and('have.prop', 'href', new URL(article.path, origin).href);
    });
}

/** Verify the search results show the empty state. */
function seeNoSearchResults () {
    return cy.get('main .message.info.empty').should('be.visible');
}

/** Follow the tag link on the opened article.
 * @param {{title: string}} tag Fixture tag from this run.
 */
function browseTag (tag) {
    return cy.contains('main .post-tags a', tag.title).click();
}

/** Verify the tag page's canonical path and heading.
 * @param {{title: string, path: string}} tag Fixture tag from this run.
 */
function seeTag (tag) {
    cy.location('pathname').should('eq', tag.path);
    return cy.get('main h1').should('contain.text', tag.title);
}

module.exports = {
    blog, openBlog, seeArticleInList, readArticle, seeArticle, browseCategory, seeCategory, seeArticleExcluded,
    followDraftLink, followPrivateCategoryLink, seeBlog, searchBlog, seeSearchResults, seeArticleInSearchResults,
    seeNoSearchResults, browseTag, seeTag
};
