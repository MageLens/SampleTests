// Copyright (c)  MageLens

/** Open the configured blog home page within the current store view. */
function openBlog (path) {
    return cy.visit(path);
}

/** Verify that the reader was returned to the blog after trying unavailable content. */
function seeBlog (path) {
    return cy.location('pathname').should('eq', path);
}

module.exports = { openBlog, seeBlog };
