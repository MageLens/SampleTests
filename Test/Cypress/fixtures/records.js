// Copyright (c)  MageLens

const assert = require('node:assert/strict');

async function blogApi (connection, endpoint, fields, token, method = fields ? 'POST' : 'GET') {
    const body = fields && JSON.stringify({ data: JSON.stringify(fields) });
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body) {
        headers['Content-Type'] = 'application/json';
    }
    const url = new URL('rest/V1/blog/' + endpoint, connection.base);
    const response = await connection.send(url, method, headers, body);
    assert.ok(response.status === 200, 'Magefan Blog REST request failed for ' + endpoint + '.');
    const envelope = JSON.parse(response.content);
    const record = typeof envelope === 'string' ? JSON.parse(envelope) : envelope;
    assert.ok(record && typeof record === 'object' && !record.error, 'Magefan Blog REST rejected ' + endpoint + '.');
    return record;
}

function storefrontPath (base, url) {
    const parsed = new URL(url, base);
    assert.ok(parsed.origin === base.origin && !parsed.pathname.startsWith('//'),
        'Expected a path in the test storefront.');
    return parsed.pathname;
}

function blogRecords (client) {
    const { base, find } = client;
    let fixturesChanged = false;

    async function adminBlogApi (endpoint, fields, method) {
        const record = await blogApi(client, endpoint, fields, client.token(), method);
        if (fields) fixturesChanged = true;
        return record;
    }

    async function findOrCreate (entity, fields) {
        const existing = await find(entity, fields);
        if (existing !== undefined) return existing;
        return create(entity, fields);
    }

    async function create (entity, fields) {
        await adminBlogApi(entity, fields);
        const created = await find(entity, fields);
        assert.ok(created, 'Magefan Blog did not save fixture ' + fields.identifier + '.');
        return created;
    }

    async function links (post, field) {
        const record = await adminBlogApi('post/' + post);
        assert.ok(Array.isArray(record[field]), 'Magefan Blog did not return ' + field + ' for post ' + post + '.');
        return record[field].map(Number);
    }

    async function addLink (post, field, id) {
        const current = await links(post, field);
        if (current.includes(id)) return;
        const expected = [...current, id];
        await adminBlogApi('post/' + post, { [field]: expected }, 'PUT');
        const saved = await links(post, field);
        assert.ok(saved.length === expected.length && expected.every(id => saved.includes(id)),
            'Magefan Blog did not save ' + field + '.');
    }

    // Only the fields changed by a journey (or disabled by an older release) may be restored.
    async function restorePost (identity, state) {
        const fields = { ...identity, ...state };
        const id = await find('post', identity);
        if (id === undefined) return create('post', fields);
        const current = await adminBlogApi('post/' + id);
        if (Object.entries(state).some(([key, value]) => String(current[key]) !== String(value))) {
            await adminBlogApi('post/' + id, state, 'PUT');
        }
        assert.ok(await find('post', fields) === id, 'Could not restore ' + fields.identifier + '.');
        return id;
    }

    // Public URLs depend on the saved links and refreshed Magento caches.
    const views = [];
    function view (entity, id, fixture) {
        views.push({ entity, id, fixture });
        return fixture;
    }

    async function resolvePaths (settings) {
        const { route, trimSlash, storeId } = await client.configure(settings, fixturesChanged, views.length);
        for (const { entity, id, fixture } of views) {
            const record = await blogApi(client, entity + '/view/' + id + '/' + storeId);
            const url = record[entity + '_url'];
            assert.ok(url, 'Missing storefront URL for ' + entity + ' ' + id + '.');
            fixture.path = storefrontPath(base, url);
        }
        return storefrontPath(base, route + (trimSlash === '1' ? '' : '/'));
    }

    return { findOrCreate, restorePost, links, addLink, view, resolvePaths, path: url => storefrontPath(base, url) };
}

module.exports = { blogRecords, storefrontPath };
