// Copyright (c)  MageLens

const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: '.',
    testIgnore: process.env.SAMPLE_LUMA_READING_LIST === '1' ? [] : ['blog/reading-list.spec.js', 'customer/sign-in.spec.js'],
    // The blog specs update shared records in the same disposable shop.
    workers: 1,
    timeout: 90000,
    expect: { timeout: 15000 },
    use: {
        baseURL: process.env.MAGENTO_BASE_URL,
        channel: 'chrome',
        viewport: { width: 1100, height: 900 },
        ...(process.env.CHROME_FOR_TESTING && { launchOptions: { executablePath: process.env.CHROME_FOR_TESTING } }),
        ignoreHTTPSErrors: process.env.SAMPLE_IGNORE_HTTPS_ERRORS === '1'
    }
});
