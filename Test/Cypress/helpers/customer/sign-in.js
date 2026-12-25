// Copyright (c)  MageLens

const password = '#login-form input[name="login[password]"]';
const showPassword = '#login-form [data-role="show-password"]';

function openSignIn () {
    cy.visit('/');
    return cy.contains('header .authorization-link a', 'Sign In').click();
}

function enterPassword (value) {
    return cy.get(password).clear().type(value, { log: false, parseSpecialCharSequences: false });
}

function revealPassword () {
    return cy.get(showPassword).check();
}

function hidePassword () {
    return cy.get(showPassword).uncheck();
}

function seeMaskedPassword (value) {
    return cy.get(password).should('be.visible').and('have.value', value).and('have.attr', 'type', 'password');
}

function seeVisiblePassword (value) {
    return cy.get(password).should('be.visible').and('have.value', value).and('have.attr', 'type', 'text');
}

module.exports = { openSignIn, enterPassword, revealPassword, hidePassword, seeMaskedPassword, seeVisiblePassword };
