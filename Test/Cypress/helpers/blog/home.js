// Copyright (c)  MageLens

const { blog } = require('./fixtures');

/** Open the configured blog home page within the current store view. */
function openBlog () {
    return cy.visit(blog().path);
}

/** Verify that the reader was returned to the blog after trying unavailable content. */
function seeBlog () {
    return cy.location('pathname').should('eq', blog().path);
}

module.exports = { openBlog, seeBlog };
