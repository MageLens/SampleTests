// Copyright (c)  MageLens

const { readFileSync } = require('node:fs');
const { defineConfig } = require('cypress');

module.exports = defineConfig({
    video: false,
    e2e: {
        baseUrl: process.env.MAGENTO_BASE_URL,
        specPattern: 'Test/Cypress/**/*.cy.js',
        supportFile: false,
        setupNodeEvents (_on, config) {
            const file = process.env.SAMPLE_FIXTURES_FILE || 'coverage/project-fixtures.json';
            config.expose = { ...config.expose, projectFixtures: JSON.parse(readFileSync(file, 'utf8')) };
            return config;
        }
    }
});
