// Copyright (c)  MageLens

const adapter = process.env.SAMPLE_PLAYWRIGHT_ADAPTER;

if (adapter) {
    module.exports = require(adapter);
} else {
    const { test, expect } = require('@playwright/test');
    module.exports = { test: test.extend({ mageLensValidateHtml: undefined }), expect };
}
