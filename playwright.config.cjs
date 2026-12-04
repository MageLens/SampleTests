// Copyright (c)  MageLens

const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
    testDir: './Test/Playwright',
    use: {
        baseURL: process.env.MAGENTO_BASE_URL,
        channel: 'chrome',
        ...(process.env.CHROME_FOR_TESTING && { launchOptions: { executablePath: process.env.CHROME_FOR_TESTING } }),
        ignoreHTTPSErrors: process.env.SAMPLE_IGNORE_HTTPS_ERRORS === '1'
    }
});
