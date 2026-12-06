// Copyright (c)  MageLens

const { expect } = require('../../runner.cjs');

async function signInToAdmin (page, baseURL, { path, username, password } = {}) {
    const prepared = [path, username, password].every(value => typeof value === 'string' && value.length > 0);
    expect(prepared, 'Missing Blog Admin fixture credentials. Run npm run fixtures.').toBe(true);

    const origin = new URL(baseURL).origin;
    await page.goto(path);
    await expect(page).toHaveURL(current => current.origin === origin);
    await page.locator('#username').fill(username);
    try {
        await page.locator('#login').fill(password);
    } catch {
        throw new Error('Could not fill the Magento Admin password field.');
    }
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

module.exports = { signInToAdmin };
