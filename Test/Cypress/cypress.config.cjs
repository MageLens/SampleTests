// Copyright (c)  MageLens

const { readFileSync } = require('node:fs');
const { defineConfig } = require('cypress');

module.exports = defineConfig({
    video: false,
    viewportWidth: 1100,
    viewportHeight: 900,
    defaultCommandTimeout: 15000,
    requestTimeout: 15000,
    env: {
        MAGENTO_ADMIN_USER: process.env.MAGENTO_ADMIN_USER,
        MAGENTO_ADMIN_PASSWORD: process.env.MAGENTO_ADMIN_PASSWORD
    },
    e2e: {
        baseUrl: process.env.MAGENTO_BASE_URL,
        specPattern: '**/*.cy.js',
        supportFile: 'cypress.support.js',
        setupNodeEvents (_on, config) {
            const file = process.env.SAMPLE_FIXTURES_FILE || 'coverage/project-fixtures.json';
            config.expose = { ...config.expose, projectFixtures: JSON.parse(readFileSync(file, 'utf8')) };
            return config;
        }
    }
});
