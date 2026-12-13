// Copyright (c)  MageLens

const { prepareBlogViaAdmin } = require('../../admin');

async function send (url, method, headers, body) {
    const response = await window.fetch(url, {
        method, headers, body, mode: 'same-origin', signal: AbortSignal.timeout(60000),
        credentials: url.pathname.startsWith('/admin') ? 'same-origin' : 'omit'
    });
    return { status: response.status, content: await response.text() };
}

function withBlog (journey, run) {
    return () => {
        if (Cypress.expose('blogFixtureTask')) {
            cy.task('prepareBlog', journey, { log: false, timeout: 180000 }).then(run);
            return;
        }

        // Check both markers before touching cookies or signing in.
        cy.readFile('src/.magelens-imported', { log: false, timeout: 3000 }).should(contents => {
            if (contents !== null) throw new Error('Automatic Blog setup is disabled on imported shops.');
        });
        cy.readFile('src/app/code/Magefan/Blog/.magelens-demo', { log: false }).should('match', /^[a-f0-9]{40}\s*$/);

        // Keep the Admin setup session separate from the browser journey.
        const base = new URL(Cypress.config('baseUrl'));
        cy.getCookies({ log: false }).then(cookies => {
            cy.clearCookies({ log: false });
            cy.then({ timeout: 180000 }, () => prepareBlogViaAdmin(journey, base, send)).then(blog => {
                cy.clearCookies({ log: false });
                for (const { name, value, ...options } of cookies) {
                    cy.setCookie(name, value, { ...options, log: false });
                }
                cy.then(() => run(blog));
            });
        });
    };
}

module.exports = { withBlog };
