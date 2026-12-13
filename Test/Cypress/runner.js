// Copyright (c)  MageLens

function validateHtml () {
    if (typeof cy.mageLensValidateHtml === 'function') cy.mageLensValidateHtml();
}

module.exports = { validateHtml };
