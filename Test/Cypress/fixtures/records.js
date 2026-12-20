// Copyright (c)  MageLens

const assert = require('node:assert/strict');

const { storeSettings } = require('./store');

const collections = { post: 'posts', category: 'categories', tag: 'tags', author: 'authors' };
const pathPrefixes = { post: '', category: 'category/', tag: 'tag/', author: 'author/' };
const identityField = entity => entity === 'author' ? 'slug' : 'url_key';

async function blogApi (connection, endpoint, body, token, method = body ? 'POST' : 'GET') {
    const headers = { Accept: 'application/json', Authorization: 'Bearer ' + token };
    if (body) headers['Content-Type'] = 'application/json';
    const url = new URL('rest/V1/blog/' + endpoint, connection.base);
    const response = await connection.send(url, method, headers, body && JSON.stringify(body));
    assert.ok(response.status === 200, 'Mage-OS Blog REST request failed for ' + endpoint.split('?')[0] + '.');
    const record = JSON.parse(response.content);
    assert.ok(record && typeof record === 'object', 'Mage-OS Blog REST rejected ' + endpoint.split('?')[0] + '.');
    return record;
}

const sortedIds = list => list.map(Number).sort((a, b) => a - b).join(',');

function differences (record, fields) {
    return Object.entries(fields).filter(([name, value]) => Array.isArray(value)
        ? sortedIds(record[name] ?? []) !== sortedIds(value)
        : String(record[name]) !== String(value)).map(([name]) => name);
}

function storefrontPath (base, url) {
    const parsed = new URL(url, base);
    assert.ok(parsed.origin === base.origin && !parsed.pathname.startsWith('//'),
        'Expected a path in the test storefront.');
    return parsed.pathname;
}

function blogRecords (client) {
    const { base } = client;
    let fixturesChanged = false;
    const urlKeys = new Map();

    async function adminBlogApi (endpoint, body, method) {
        const record = await blogApi(client, endpoint, body, client.token(), method);
        if (body) fixturesChanged = true;
        return record;
    }

    async function search (entity, field, value) {
        const filter = 'searchCriteria[filterGroups][0][filters][0]';
        const { items } = await adminBlogApi(collections[entity] + '?' + filter + '[field]=' + field +
            '&' + filter + '[value]=' + encodeURIComponent(value));
        assert.ok(Array.isArray(items), 'Mage-OS Blog did not return a list of ' + collections[entity] + '.');
        return items;
    }

    async function find (entity, fields) {
        const field = identityField(entity);
        const items = await search(entity, field, fields[field]);
        assert.ok(items.length <= 1, 'Multiple records use Blog ' + field + ' ' + fields[field] + '.');
        return items[0];
    }

    function accept (entity, record, fields) {
        const field = identityField(entity);
        const different = differences(record, fields);
        assert.ok(!different.length, 'Existing record differs from Blog fixture ' + fields[field] +
            ' in ' + different.join(', ') + '.');
        const id = Number(record[entity + '_id']);
        urlKeys.set(entity + ':' + id, fields[field]);
        return id;
    }

    async function findOrCreate (entity, fields) {
        const existing = await find(entity, fields);
        return existing ? accept(entity, existing, fields) : create(entity, fields);
    }

    async function create (entity, fields) {
        await adminBlogApi(collections[entity], { [entity]: fields });
        const created = await find(entity, fields);
        assert.ok(created, 'Mage-OS Blog did not save fixture ' + fields[identityField(entity)] + '.');
        return accept(entity, created, fields);
    }

    async function postById (id) {
        const [record] = await search('post', 'post_id', id);
        assert.ok(record, 'Mage-OS Blog did not return post ' + id + '.');
        return record;
    }

    function linked (record, field) {
        assert.ok(Array.isArray(record[field]), 'Mage-OS Blog did not return ' + field + ' for post ' + record.post_id + '.');
        return record[field].map(Number);
    }

    const links = async (post, field) => linked(await postById(post), field);

    async function addLink (post, field, id) {
        const record = await postById(post);
        const current = linked(record, field);
        if (current.includes(id)) return;
        const expected = [...current, id];
        await adminBlogApi('posts/' + post, {
            post: { url_key: record.url_key, title: record.title, [field]: expected }
        }, 'PUT');
        const saved = await links(post, field);
        assert.ok(saved.length === expected.length && expected.every(id => saved.includes(id)),
            'Mage-OS Blog did not save ' + field + '.');
    }

    // Only the fields changed by a journey (or disabled by an older release) may be restored.
    async function restorePost (identity, state) {
        const fields = { ...identity, ...state };
        const existing = await find('post', identity);
        if (!existing) return create('post', fields);
        const id = accept('post', existing, identity);
        if (differences(existing, state).length) {
            await adminBlogApi('posts/' + id, {
                post: { url_key: existing.url_key, title: existing.title, ...state }
            }, 'PUT');
        }
        const saved = await find('post', identity);
        assert.ok(saved && accept('post', saved, fields) === id, 'Could not restore ' + fields.url_key + '.');
        return id;
    }

    // Public URLs depend on the saved links and refreshed Magento caches.
    const views = [];
    function view (entity, id, fixture) {
        views.push({ entity, id, fixture });
        return fixture;
    }

    async function resolvePaths () {
        const { route } = await client.configure(storeSettings(), fixturesChanged);
        for (const { entity, id, fixture } of views) {
            const urlKey = urlKeys.get(entity + ':' + id);
            assert.ok(urlKey, 'Missing URL key for ' + entity + ' ' + id + '.');
            fixture.path = storefrontPath(base, route + '/' + pathPrefixes[entity] + urlKey);
        }
        return storefrontPath(base, route);
    }

    return { findOrCreate, restorePost, links, addLink, view, resolvePaths, path: url => storefrontPath(base, url) };
}

module.exports = { blogRecords, storefrontPath };
