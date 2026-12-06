// Copyright (c)  MageLens

const { readFileSync } = require('node:fs');

/** Read the blog fixtures prepared for this coverage run. */
function blog () {
    return JSON.parse(readFileSync(process.env.SAMPLE_FIXTURES_FILE || 'coverage/project-fixtures.json', 'utf8')).Magefan_Blog;
}

module.exports = { blog };
