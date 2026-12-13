// Copyright (c)  MageLens

// Integration check for a disposable shop with no SampleTests records.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

const variant = process.argv[2];
assert.ok(['Cypress', 'Playwright'].includes(variant), 'Specify Cypress or Playwright.');
const source = path.resolve(__dirname, '../Test', variant);
const { MAGENTO_PHP, MAGENTO_MAGERUN, MAGENTO_ROOT, MAGENTO_DB_HOST, CHROME_FOR_TESTING } = process.env;

function magerun (...args) {
    return execFileSync(MAGENTO_PHP || 'php', [
        MAGENTO_MAGERUN || 'bin/n98-magerun2.phar', '--no-ansi', '--no-interaction', ...args
    ], { cwd: MAGENTO_ROOT, encoding: 'utf8' }).trim();
}

assert.ok(MAGENTO_DB_HOST && MAGENTO_ROOT, 'Set MAGENTO_DB_HOST and MAGENTO_ROOT for the disposable shop.');
assert.equal(magerun('config:env:show', 'db.connection.default.host'), MAGENTO_DB_HOST);
const prefix = magerun('config:env:show', 'db.table_prefix');
assert.match(prefix, /^[A-Za-z0-9_]*$/);

function records () {
    const sql = `SELECT CONCAT(post_id, ':', identifier) AS fixture FROM ${prefix}magefan_blog_post
        WHERE identifier LIKE 'magelens-demo-%'
        UNION ALL SELECT identifier FROM ${prefix}magefan_blog_category WHERE identifier LIKE 'magelens-demo-%'
        UNION ALL SELECT identifier FROM ${prefix}magefan_blog_tag WHERE identifier LIKE 'magelens-demo-%'
        UNION ALL SELECT username FROM ${prefix}admin_user WHERE username = 'magelens_sample_blog_editor'
        ORDER BY fixture`;
    return magerun('db:query', '--format=csv', sql).split('\n').slice(1).map(row => row.replace(/"/g, ''));
}

assert.deepEqual(records(), [], 'Start with a fresh disposable shop. This check never deletes shop records.');
const sidebar = () => magerun('db:query', '--format=csv',
    `SELECT path, value FROM ${prefix}core_config_data WHERE path LIKE 'mfblog/sidebar/%' ORDER BY config_id`);
const before = sidebar();
const project = mkdtempSync(path.join(tmpdir(), 'sample-tests-'));
try {
    // Exercise the real config and spec without copying any fixture output.
    cpSync(source, project, {
        recursive: true,
        filter: file => !['node_modules', 'coverage', 'cypress', 'test-results', 'playwright-report'].includes(path.basename(file))
    });
    symlinkSync(path.join(source, 'node_modules'), path.join(project, 'node_modules'), 'dir');
    const title = 'lets a reader open a published article from the blog';
    let args = ['playwright', 'test', '--grep', title];
    if (variant === 'Cypress') {
        assert.ok(CHROME_FOR_TESTING, 'Set CHROME_FOR_TESTING for Cypress.');
        // Cypress selects individual tests with it.only. Edit only the temporary copy.
        const spec = path.join(project, 'blog.cy.js');
        const text = readFileSync(spec, 'utf8');
        assert.ok(text.includes("it('" + title + "'"));
        writeFileSync(spec, text.replace("it('" + title + "'", "it.only('" + title + "'"));
        args = ['cypress', 'run', '--browser', CHROME_FOR_TESTING, '--spec', 'blog.cy.js'];
    }
    const run = () => execFileSync('npx', args, { cwd: project, stdio: 'inherit' });
    run();
    const first = records();
    assert.equal(first.length, 1, 'Only the requested article should have been created.');
    assert.match(first[0], /^\d+:magelens-demo-day-hike$/);
    run();
    assert.deepEqual(records(), first, 'The same article should be reused on rerun.');
    assert.equal(sidebar(), before, 'The article test should not change sidebar settings.');
} finally {
    rmSync(project, { recursive: true, force: true });
}
