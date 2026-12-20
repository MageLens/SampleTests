// Copyright (c)  MageLens

/** Open the configured blog home page within the current store view. */
function openBlog (path) {
    return cy.visit(path);
}

module.exports = { openBlog };
