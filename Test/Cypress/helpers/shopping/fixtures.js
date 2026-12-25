// Copyright (c)  MageLens

function withShop (journey, run) {
    return () => cy.task('prepareBlog', journey, { log: false, timeout: 180000 }).then(run);
}

module.exports = { withShop };
