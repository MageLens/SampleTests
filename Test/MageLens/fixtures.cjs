// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { lookup } = require('node:dns');
const { readFileSync } = require('node:fs');
const { request } = require('node:https');

const base = new URL(process.argv[2]);
const ca = readFileSync(0);
const administrator = process.argv[3] || 'application';

function php (script, args) {
    const result = spawnSync('php', [script, '--no-ansi', '--no-interaction', ...args], { encoding: 'utf8' });
    // Keep CLI diagnostics out of errors because this process also creates an Admin token.
    assert.equal(result.status, 0, script + ' ' + args[0] + ' failed.');
    return result.stdout.trim();
}

function magerun (command, ...args) {
    return php('bin/n98-magerun2.phar', [command, ...args]);
}

function query (sql) {
    return magerun('db:query', '--format=csv', sql);
}

function readValue (sql) {
    const value = query('SELECT HEX(CAST(' + sql + ' AS CHAR)) AS fixture_value').split('\n').at(-1);
    assert.match(value, /^"?[A-F0-9]+"?$/);
    return JSON.parse(Buffer.from(value.replace(/"/g, ''), 'hex').toString('utf8'));
}

function sqlString (value) {
    return '_utf8mb4 0x' + Buffer.from(String(value)).toString('hex');
}

function findFixture (prefix, entity, fields) {
    const table = prefix + 'magefan_blog_' + entity;
    const id = entity + '_id';
    const checks = Object.entries(fields).map(([field, value]) => {
        if (Array.isArray(value)) {
            const link = field === 'store_ids' ? 'store_id' : 'category_id';
            const suffix = field === 'store_ids' ? '_store' : '_category';
            return "(SELECT COALESCE(GROUP_CONCAT(" + link + " ORDER BY " + link + "), '') FROM " +
                table + suffix + ' WHERE ' + id + ' = fixture.' + id + ') = ' +
                (value.length ? sqlString(value.join(',')) : "''");
        }
        return 'BINARY fixture.' + field + ' = ' + sqlString(value);
    });
    const records = readValue("(SELECT COALESCE(JSON_ARRAYAGG(JSON_OBJECT('id', fixture." + id +
        ", 'matches', (" + checks.join(' AND ') + '))), JSON_ARRAY()) FROM ' + table +
        ' fixture WHERE fixture.identifier = ' + sqlString(fields.identifier) + ')');
    assert.ok(records.length <= 1, 'Multiple records use demo key ' + fields.identifier + '.');
    if (!records.length) return undefined;
    assert.equal(Number(records[0].matches), 1, 'Existing record differs from demo fixture ' + fields.identifier + '.');
    return Number(records[0].id);
}

function blogApi (endpoint, fields, token) {
    const body = fields && JSON.stringify({ data: JSON.stringify(fields) });
    const headers = { Accept: 'application/json' };
    if (body) {
        headers['Content-Type'] = 'application/json';
        headers['Content-Length'] = Buffer.byteLength(body);
        headers.Authorization = 'Bearer ' + token;
    }
    return new Promise((resolve, reject) => {
        const req = request(new URL('rest/V1/blog/' + endpoint, base), {
            method: body ? 'POST' : 'GET',
            headers,
            ca,
            allowPartialTrustChain: true,
            lookup: (hostname, options, done) => lookup('app', options, done)
        }, response => {
            let content = '';
            response.setEncoding('utf8').on('data', chunk => { content += chunk; });
            response.on('error', reject);
            response.on('end', () => {
                try {
                    assert.equal(response.statusCode, 200, 'Magefan Blog REST request failed for ' + endpoint + '.');
                    const envelope = JSON.parse(content);
                    const record = typeof envelope === 'string' ? JSON.parse(envelope) : envelope;
                    assert.ok(record && typeof record === 'object' && !record.error,
                        'Magefan Blog REST rejected ' + endpoint + '.');
                    resolve(record);
                } catch (error) {
                    reject(error);
                }
            });
        });
        req.setTimeout(30000, () => req.destroy(new Error('Magefan Blog REST request timed out.')));
        req.on('error', reject);
        req.end(body);
    });
}

function storefrontPath (url) {
    const parsed = new URL(url, base);
    assert.ok(parsed.origin === base.origin && !parsed.pathname.startsWith('//'),
        'Expected a path in the local demo storefront.');
    return parsed.pathname;
}

async function prepare () {
    assert.equal(magerun('config:env:show', 'db.connection.default.host'), 'db',
        'MageLens demo fixtures require the local db service.');
    const prefix = magerun('config:env:show', 'db.table_prefix');
    assert.match(prefix, /^[A-Za-z0-9_]*$/);
    assert.match(administrator, /^[A-Za-z0-9_.@-]+$/);
    let token;

    async function findOrCreate (entity, fields) {
        const existing = findFixture(prefix, entity, fields);
        if (existing !== undefined) return existing;
        if (!token) {
            token = magerun('admin:token:create', administrator).split('\n').at(-1);
            assert.ok(/^[A-Za-z0-9_.-]+$/.test(token), 'MageRun did not return an Admin token.');
        }
        await blogApi(entity, fields, token);
        const created = findFixture(prefix, entity, fields);
        assert.ok(created, 'Magefan Blog did not save demo fixture ' + fields.identifier + '.');
        return created;
    }

    try {
        const storeId = readValue('(SELECT group_info.default_store_id FROM ' + prefix +
            'store_website website JOIN ' + prefix + 'store_group group_info ON group_info.group_id = ' +
            'website.default_group_id WHERE website.is_default = 1)');
        const categoryTitle = 'Trail guides (MageLens demo)';
        const category = await findOrCreate('category', {
            identifier: 'magelens-demo-trail-guides', title: categoryTitle, store_ids: [0],
            is_active: 1, include_in_sidebar_tree: '1', display_mode: 0
        });
        const privateCategory = await findOrCreate('category', {
            identifier: 'magelens-demo-editorial-planning', title: 'Editorial planning (MageLens demo)',
            store_ids: [0], is_active: 0
        });
        const publishedTitle = 'How to plan a day hike (MageLens demo)';
        const body = 'Check the route and pack water before leaving home.';
        const published = await findOrCreate('post', {
            identifier: 'magelens-demo-day-hike', title: publishedTitle, store_ids: [0],
            categories: [category], is_active: 1, content: '<p>' + body + '</p>'
        });
        const unrelatedTitle = 'How to store a bicycle (MageLens demo)';
        await findOrCreate('post', {
            identifier: 'magelens-demo-store-a-bicycle', title: unrelatedTitle, store_ids: [0],
            categories: [], is_active: 1, content: '<p>Keep it dry.</p>'
        });
        const draftTitle = 'Unreleased trail guide (MageLens demo)';
        const draft = await findOrCreate('post', {
            identifier: 'magelens-demo-unreleased-trail-guide', title: draftTitle, store_ids: [0],
            categories: [category], is_active: 0, content: '<p>This draft is private.</p>'
        });
        if (token) php('bin/magento', ['cache:clean', 'full_page']);
        // config:show prints saved overrides; these are the pinned module defaults.
        const route = php('bin/magento', ['config:show', 'mfblog/permalink/route']) || 'blog';
        const trimSlash = php('bin/magento', ['config:show', 'mfblog/permalink/redirect_to_no_slash']) || '1';
        const path = storefrontPath(route + (trimSlash === '1' ? '' : '/'));
        const categoryView = await blogApi('category/view/' + category + '/' + storeId);
        const postView = await blogApi('post/view/' + published + '/' + storeId);
        return {
            Magefan_Blog: {
                path,
                category: { title: categoryTitle },
                published: { title: publishedTitle, body },
                unrelated: { title: unrelatedTitle },
                draft: { title: draftTitle, path: storefrontPath('blog/post/view/id/' + draft) },
                privateCategory: { path: storefrontPath('blog/category/view/id/' + privateCategory) },
                warmupPaths: [path, storefrontPath(categoryView.category_url), storefrontPath(postView.post_url)]
            }
        };
    } finally {
        if (token) {
            const digest = createHash('sha256').update(token).digest('hex');
            query('UPDATE ' + prefix + "oauth_token SET revoked = 1 WHERE SHA2(token, 256) = '" + digest + "'");
        }
    }
}

prepare().then(fixtures => {
    process.stdout.write(JSON.stringify(fixtures) + '\n');
}).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
