// Copyright (c)  MageLens

const { mistypedPassword, correctedPassword } = require('../fixtures/password');
const {
    openSignIn, enterPassword, revealPassword, hidePassword, seeMaskedPassword, seeVisiblePassword
} = require('../helpers/customer/sign-in');

describe('Customer sign-in', () => {
    it('lets a shopper check and correct a password before signing in', () => {
        openSignIn();
        enterPassword(mistypedPassword);
        seeMaskedPassword(mistypedPassword);

        revealPassword();
        seeVisiblePassword(mistypedPassword);
        enterPassword(correctedPassword);
        seeVisiblePassword(correctedPassword);

        hidePassword();
        seeMaskedPassword(correctedPassword);
    });
});
