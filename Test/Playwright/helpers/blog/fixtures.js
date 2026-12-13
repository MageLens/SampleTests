// Copyright (c)  MageLens

const { existsSync } = require('node:fs');
const { request } = require('@playwright/test');
const { prepareBlogViaAdmin } = require('../../admin');

async function blog (journey) {
    if (process.env.MAGENTO_BASE_URL || !process.env.PLAYWRIGHT_BASE_URL) {
        return require('../../fixtures.cjs').prepare(journey);
    }

    if (!existsSync('src/app/code/Magefan/Blog/.magelens-demo') || existsSync('src/.magelens-imported')) {
        throw new Error('Automatic demo login is restricted to the disposable MageLens installation.');
    }
    const base = new URL(process.env.PLAYWRIGHT_BASE_URL);
    // Separate API contexts keep Admin and REST requests out of the browser session.
    const admin = await request.newContext({ ignoreHTTPSErrors: true });
    const api = await request.newContext({ ignoreHTTPSErrors: true });
    try {
        return await prepareBlogViaAdmin(journey, base, async (url, method, headers, body) => {
            const context = url.pathname.startsWith('/admin') ? admin : api;
            const response = await context.fetch(url.href, { method, headers, data: body, timeout: 60000 });
            return { status: response.status(), content: await response.text() };
        });
    } finally {
        await Promise.all([admin.dispose(), api.dispose()]);
    }
}

module.exports = { blog };
