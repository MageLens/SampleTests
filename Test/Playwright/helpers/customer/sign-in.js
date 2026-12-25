// Copyright (c)  MageLens

const { expect } = require('@playwright/test');
const password = page => page.locator('#login-form input[name="login[password]"]');
const showPassword = page => page.getByRole('checkbox', { name: 'Show Password' });

async function openSignIn (page) {
    await page.goto('/');
    await page.locator('header .authorization-link a').filter({ hasText: 'Sign In' }).click();
}

async function enterPassword (page, value) {
    await password(page).fill(value);
}

async function revealPassword (page) {
    await showPassword(page).check();
}

async function hidePassword (page) {
    await showPassword(page).uncheck();
}

async function seeMaskedPassword (page, value) {
    await expect(password(page)).toBeVisible();
    await expect(password(page)).toHaveValue(value);
    await expect(password(page)).toHaveAttribute('type', 'password');
}

async function seeVisiblePassword (page, value) {
    await expect(password(page)).toBeVisible();
    await expect(password(page)).toHaveValue(value);
    await expect(password(page)).toHaveAttribute('type', 'text');
}

module.exports = { openSignIn, enterPassword, revealPassword, hidePassword, seeMaskedPassword, seeVisiblePassword };
