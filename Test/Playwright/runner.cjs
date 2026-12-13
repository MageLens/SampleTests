// Copyright (c)  MageLens

const adapter = process.env.SAMPLE_PLAYWRIGHT_ADAPTER;
const { test, expect } = require(adapter || '@playwright/test');

module.exports = {
    expect,
    test: test.extend({
        validateHtml: adapter ? async ({ mageLensValidateHtml }, use) => use(mageLensValidateHtml) : undefined
    })
};
