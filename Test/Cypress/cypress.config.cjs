// Copyright (c)  MageLens

const { prepare } = require('./fixtures.cjs');
const { defineConfig } = require('cypress');

module.exports = defineConfig({
    video: false,
    viewportWidth: 1100,
    viewportHeight: 900,
    defaultCommandTimeout: 15000,
    requestTimeout: 15000,
    e2e: {
        baseUrl: process.env.MAGENTO_BASE_URL,
        specPattern: '**/*.cy.js',
        excludeSpecPattern: process.env.SAMPLE_LUMA_READING_LIST === '1' ? [] : ['blog/reading-list.cy.js', 'customer/sign-in.cy.js'],
        supportFile: 'cypress.support.js',
        setupNodeEvents (on) {
            on('task', { prepareBlog: prepare });
        }
    }
});
