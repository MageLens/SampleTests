// Copyright (c)  MageLens

const { readFileSync } = require('node:fs');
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
        supportFile: 'cypress.support.js',
        setupNodeEvents (_on, config) {
            // Read the original strings after Cypress has parsed its environment overrides.
            for (const name of ['MAGENTO_ADMIN_USER', 'MAGENTO_ADMIN_PASSWORD']) {
                const value = process.env[name] ?? process.env['CYPRESS_' + name];
                if (value !== undefined) config.env[name] = value;
            }
            const file = process.env.SAMPLE_FIXTURES_FILE || 'coverage/project-fixtures.json';
            config.expose = { ...config.expose, projectFixtures: JSON.parse(readFileSync(file, 'utf8')) };
            return config;
        }
    }
});
