// Copyright (c)  MageLens

Cypress.on('window:before:load', win => {
    // Opt out of cross-document animations inside the Cypress application frame.
    const sheet = new win.CSSStyleSheet();
    sheet.replaceSync('@view-transition { navigation: none; }');
    win.document.adoptedStyleSheets = [...win.document.adoptedStyleSheets, sheet];
});
