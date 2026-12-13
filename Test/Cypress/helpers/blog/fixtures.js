// Copyright (c)  MageLens

const { prepareDemo } = require('../../demo');

function withBlog (journey, run) {
    return () => {
        if (!Cypress.expose('coverageRun')) {
            cy.task('prepareBlog', journey, { log: false, timeout: 180000 }).then(run);
            return;
        }

        // The coverage runner uses its own config. Keep setup off the measured
        // session, then let its support command restore the current attempt.
        const base = new URL(Cypress.config('baseUrl'));
        cy.readFile('src/app/code/Magefan/Blog/.magelens-demo', { log: false }).should('match', /^[a-f0-9]{40}\s*$/);
        cy.clearCookies({ log: false });
        cy.then({ timeout: 180000 }, () => prepareDemo(journey, base, async (url, method, headers, body) => {
            const response = await window.fetch(url, {
                method, headers, body, mode: 'same-origin', signal: AbortSignal.timeout(60000),
                credentials: url.pathname.startsWith('/admin') ? 'same-origin' : 'omit'
            });
            return { status: response.status, content: await response.text() };
        })).then(blog => {
            cy.mageLensClearSessionCookies().then(() => run(blog));
        });
    };
}

module.exports = { withBlog };
