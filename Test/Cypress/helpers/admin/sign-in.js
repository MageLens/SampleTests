// Copyright (c)  MageLens

function signInToAdmin ({ path, username, password } = {}) {
    const prepared = [path, username, password].every(value => typeof value === 'string' && value.length > 0);
    expect(prepared, 'Missing Blog Admin fixture credentials. Run npm run fixtures.').to.equal(true);

    cy.visit(path);
    cy.location('origin').should('eq', new URL(Cypress.config('baseUrl')).origin);
    cy.get('#username').type(username, { parseSpecialCharSequences: false });
    cy.get('#login').type(password, { log: false, parseSpecialCharSequences: false });
    cy.contains('button', 'Sign in', { matchCase: false }).click();
}

module.exports = { signInToAdmin };
