// Copyright (c)  MageLens

const articleLinks = '.post-list .post-title a';
const articleTitle = article => cy.contains('main ' + articleLinks, article.title);
const nextPageLink = '.toolbar-blog-posts :is(.pages-item-next a, a.pages-item-next)[href]:not([aria-disabled="true"])';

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

/** Verify that a seeded article is absent from the loaded listing.
 * @param {{title: string, body?: string}} article Fixture article from this run.
 */
function seeArticleExcluded (article) {
    return articleTitle(article).should('not.exist');
}

module.exports = { articleTitle, seeArticleInList, readArticle, seeArticleExcluded };
