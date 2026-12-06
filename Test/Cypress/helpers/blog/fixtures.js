// Copyright (c)  MageLens

/** Read the blog fixtures prepared for this coverage run. */
function blog () {
    return Cypress.expose('projectFixtures').Magefan_Blog;
}

module.exports = { blog };
