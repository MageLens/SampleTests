// Copyright (c)  MageLens

const { withBlog } = require('../helpers/blog/fixtures');
const { seeArticle } = require('../helpers/blog/article');
const { seeByline, seeNoByline } = require('../helpers/blog/author');

describe('Mage-OS Blog store settings', () => {
    it('hides the byline when Show Author is disabled for the store view', withBlog('byline', ({ author, published }) => {
        cy.visit(published.path);
        seeArticle(published);
        seeByline(author);

        cy.task('prepareBlog', 'hideAuthor', { log: false, timeout: 180000 });
        cy.reload();
        seeArticle(published);
        seeNoByline(author);
    }));
});
