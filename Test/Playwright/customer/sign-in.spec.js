// Copyright (c)  MageLens

const { test } = require('@playwright/test');
const { mistypedPassword, correctedPassword } = require('../fixtures/password');
const {
    openSignIn, enterPassword, revealPassword, hidePassword, seeMaskedPassword, seeVisiblePassword
} = require('../helpers/customer/sign-in');

test.describe('Customer sign-in', () => {
    test('lets a shopper check and correct a password before signing in', async ({ page }) => {
        await openSignIn(page);
        await enterPassword(page, mistypedPassword);
        await seeMaskedPassword(page, mistypedPassword);

        await revealPassword(page);
        await seeVisiblePassword(page, mistypedPassword);
        await enterPassword(page, correctedPassword);
        await seeVisiblePassword(page, correctedPassword);

        await hidePassword(page);
        await seeMaskedPassword(page, correctedPassword);
    });
});
