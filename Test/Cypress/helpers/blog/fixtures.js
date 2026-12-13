// Copyright (c)  MageLens

function withBlog (journey, run) {
    return () => cy.task('prepareBlog', journey, { log: false, timeout: 180000 }).then(run);
}

module.exports = { withBlog };
