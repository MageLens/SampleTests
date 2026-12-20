// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { describe, test } = require('node:test');

const base = new URL('https://shop.test/');
const enabled = { 'mageos_blog/general/enabled': '1' };

const collections = {
    posts: { singular: 'post', fields: ['post_id', 'url_key', 'title', 'content', 'status', 'store_ids', 'category_ids', 'tag_ids', 'author_id', 'publish_date'] },
    categories: { singular: 'category', fields: ['category_id', 'url_key', 'title', 'store_ids', 'is_active'] },
    tags: { singular: 'tag', fields: ['tag_id', 'url_key', 'title', 'store_ids', 'is_active'] },
    authors: { singular: 'author', fields: ['author_id', 'slug', 'name', 'is_active'] }
};
const reject = (status, message) => ({ status, content: JSON.stringify({ message }) });
const ok = record => ({ status: 200, content: JSON.stringify(record) });

// Answers like the Mage-OS Blog REST API: wrong path, method, body key or fields are rejected.
function blogShop () {
    const stored = { posts: [], categories: [], tags: [], authors: [] };
    const requests = [];
    const settings = [];
    const shop = { dropWrites: false, stored, requests, settings };

    function write (collection, id, body, headers) {
        const { singular, fields } = collections[collection];
        if (headers['Content-Type'] !== 'application/json') return reject(400, 'Content-Type must be JSON.');
        const payload = JSON.parse(body);
        if (Object.keys(payload).join() !== singular) return reject(400, 'Expected the "' + singular + '" body key.');
        const record = payload[singular];
        const key = collection === 'authors' ? 'slug' : 'url_key';
        const unknown = Object.keys(record).filter(name => !fields.includes(name));
        if (unknown.length) return reject(400, 'Unknown fields ' + unknown.join() + '.');
        if (!record[key] || !(record.title || record.name)) return reject(400, key + ' and a title are required.');
        const rows = stored[collection];
        const index = id === undefined ? -1 : rows.findIndex(row => row[singular + '_id'] === id);
        if (id !== undefined && index < 0) return reject(404, 'No such record.');
        if (rows.some(row => row[key] === record[key] && row[singular + '_id'] !== id)) {
            return reject(400, 'The ' + key + ' is already used.');
        }
        const defaults = collection === 'posts' ? { category_ids: [], tag_ids: [] } : {};
        const saved = { ...defaults, [singular + '_id']: id ?? rows.length + 1, ...rows[index], ...record };
        if (!shop.dropWrites) {
            if (index < 0) rows.push(saved); else rows[index] = saved;
        }
        return ok(saved);
    }

    function search (collection, query) {
        const field = query.get('searchCriteria[filterGroups][0][filters][0][field]');
        const value = query.get('searchCriteria[filterGroups][0][filters][0][value]');
        if (!collections[collection].fields.includes(field) || value === null) return reject(400, 'Invalid search criteria.');
        const items = stored[collection].filter(row => String(row[field]) === value);
        return ok({ items, total_count: items.length });
    }

    shop.send = (url, method, headers, body) => {
        requests.push({ method, path: url.pathname, body: body && JSON.parse(body) });
        const route = url.pathname.match(/^\/rest\/V1\/blog\/(posts|categories|tags|authors)(?:\/(\d+))?$/);
        if (!route) return reject(404, 'Request does not match any route.');
        if (headers.Authorization !== 'Bearer token') return reject(401, 'Consumer is not authorized.');
        const [, collection, id] = route;
        if (method === 'GET' && id === undefined) return search(collection, url.searchParams);
        if (method === 'POST' && id === undefined) return write(collection, undefined, body, headers);
        if (method === 'PUT' && id !== undefined && collection === 'posts') return write(collection, Number(id), body, headers);
        return reject(405, 'Request method is not allowed.');
    };
    shop.client = {
        base,
        token: () => 'token',
        send: (...args) => shop.send(...args),
        configure (store, fixturesChanged) {
            settings.push([store, fixturesChanged]);
            return { route: 'blog' };
        }
    };
    return shop;
}

for (const runner of ['Cypress', 'Playwright']) {
    const { prepareJourney: prepare } = require('../Test/' + runner + '/fixtures/journeys');
    const { storeSettings, configureSettings } = require('../Test/' + runner + '/fixtures/store');

    function mockStore (t, shop = { host: 'db', url: base.href }) {
        const original = process.env;
        const entry = require.resolve('../Test/' + runner + '/fixtures.cjs');
        t.after(() => {
            process.env = original;
            delete require.cache[entry];
        });
        process.env = {
            MAGENTO_ROOT: '/shop', MAGENTO_ADMIN_USER: 'admin',
            MAGENTO_DB_HOST: 'db', MAGENTO_BASE_URL: base.href
        };
        const settings = {};
        const writes = [];
        const cleans = [];
        t.mock.method(require('node:child_process'), 'spawnSync', (command, args) => {
            const [script, , , action, key, value] = args;
            const result = stdout => ({ status: 0, stdout });
            if (script === 'bin/n98-magerun2.phar' && action === 'config:env:show') {
                if (key === 'db.connection.default.host') return result(shop.host);
                if (key === 'db.table_prefix') return result('');
            }
            assert.equal(script, 'bin/magento');
            if (action === 'config:show' && key === 'web/secure/base_url') return result(shop.url);
            if (action === 'config:show') return result(settings[key] || '');
            if (action === 'config:set') {
                writes.push(key);
                settings[key] = value;
            } else if (action === 'cache:clean') cleans.push(args.slice(4));
            else assert.fail('Unexpected store command ' + action);
            return result('');
        });
        return { entry, settings, writes, cleans };
    }

    test(runner + ' preserves stdin for HTTPS and reuses the CA across journeys', async t => {
        const { entry } = mockStore(t);
        process.env.MAGENTO_CA_FILE = '-';
        const fs = require('node:fs');
        const read = fs.readFileSync;
        const ca = Buffer.from('test CA');
        let reads = 0;
        t.mock.method(fs, 'readFileSync', (file, ...args) => {
            if (file !== 0) return read(file, ...args);
            return ++reads === 1 ? ca : Buffer.alloc(0);
        });
        t.mock.method(require('../Test/' + runner + '/fixtures/journeys'), 'prepareJourney',
            (journey, client) => client.send(client.base, 'GET'));
        const sent = [];
        t.mock.method(require('node:https'), 'request', (url, options, respond) => {
            sent.push(options.ca);
            const response = require('node:stream').Readable.from(['ok']);
            respond(response);
            return { setTimeout () {}, on () {}, end () {} };
        });

        const { configureStore, prepare } = require(entry);
        configureStore();
        assert.equal(reads, 0);
        await prepare('article');
        await prepare('search');
        assert.equal(reads, 1);
        assert.deepEqual(sent, [ca, ca]);
    });

    test(runner + ' verifies the shop and enables the blog once without creating records', t => {
        const shop = { host: 'other', url: 'https://other.test/' };
        const { entry, settings, writes, cleans } = mockStore(t, shop);
        const { configureStore } = require(entry);
        assert.throws(configureStore, /database host does not match/);
        shop.host = 'db';
        assert.throws(configureStore, /storefront URL does not match/);
        assert.deepEqual(writes, []);
        shop.url = base.href;

        assert.equal(configureStore(), true);
        assert.deepEqual(settings, enabled);
        assert.equal(configureStore(), false);
        assert.deepEqual(writes, ['mageos_blog/general/enabled']);
        assert.deepEqual(cleans, [['config', 'full_page']]);
    });

    for (const journey of ['article', 'search', 'category']) {
        test(runner + ' enables and verifies the blog switch for ' + journey, async () => {
            const path = 'mageos_blog/general/enabled';
            const commands = [];
            let value = '0';
            const php = (script, [command, setting, newValue]) => {
                assert.equal(script, 'bin/magento');
                assert.equal(setting, path);
                commands.push(command);
                if (command === 'config:set') value = newValue;
                return value;
            };
            const { client } = blogShop();
            client.configure = settings => {
                configureSettings(settings, php);
                return { route: 'blog' };
            };
            await prepare(journey, client);
            assert.equal(value, '1');
            assert.deepEqual(commands, ['config:show', 'config:set', 'config:show']);
            commands.length = 0;
            await prepare(journey, client);
            assert.deepEqual(commands, ['config:show']);
        });
    }

    test(runner + ' rejects a store write that leaves the blog disabled', () => {
        assert.throws(() => configureSettings(storeSettings(), () => '0'), /Could not prepare/);
    });

    test(runner + ' reads the blog route from the Mage-OS permalink setting and falls back to blog', async t => {
        const { entry, settings } = mockStore(t);
        t.mock.method(require('../Test/' + runner + '/fixtures/journeys'), 'prepareJourney',
            (journey, client) => client.configure({}, false, 0).route);
        const { prepare: prepareShop } = require(entry);
        assert.equal(await prepareShop('article'), 'blog');
        settings['mageos_blog/permalink/route'] = 'news';
        assert.equal(await prepareShop('article'), 'news');
    });

    test(runner + ' creates and reuses only the selected article with the blog switch', async () => {
        const shop = blogShop();
        const first = await prepare('article', shop.client);
        assert.equal(first.published.path, '/blog/magelens-demo-day-hike');
        assert.deepEqual(await prepare('article', shop.client), first);
        assert.deepEqual(shop.stored.posts.map(post => [post.url_key, post.title, post.status, post.store_ids]), [
            ['magelens-demo-day-hike', first.published.title, 2, [0]]
        ]);
        assert.deepEqual(shop.requests.filter(request => request.method !== 'GET').map(request => request.method), ['POST']);
        assert.deepEqual(shop.settings, [[enabled, true], [enabled, false]]);
    });

    test(runner + ' stops when the new article cannot be verified', async () => {
        const shop = blogShop();
        shop.dropWrites = true;
        await assert.rejects(prepare('article', shop.client), /did not save fixture magelens-demo-day-hike/);
        assert.deepEqual(shop.settings, []);
    });

    test(runner + ' rejects HTML when the storefront strips the duplicate attribute', async () => {
        const shop = blogShop();
        const send = shop.send;
        shop.client.send = (url, ...args) => {
            if (url.pathname !== '/blog/magelens-demo-invalid-html') return send(url, ...args);
            const [{ content }] = shop.stored.posts;
            assert.match(content, /class="example" class="duplicate"/);
            return { status: 200, content: content.replace(' class="duplicate"', '') };
        };
        await assert.rejects(prepare('htmlAudit', shop.client), /did not reach the storefront HTML source/);
    });

    test(runner + ' prepares only the monthly archive and its three posts', async () => {
        const shop = blogShop();
        const { archive } = await prepare('archive', shop.client);
        assert.deepEqual(shop.stored.posts.map(post => [post.title, post.status, post.publish_date.slice(0, 7)]), [
            [archive.published.title, 2, '2016-04'],
            [archive.otherMonth.title, 2, '2016-05'],
            [archive.draft.title, 0, '2016-04']
        ]);
        assert.deepEqual(shop.settings, [[enabled, true]]);
    });

    test(runner + ' links the category to its posts through the REST API', async () => {
        const shop = blogShop();
        const { category } = await prepare('category', shop.client);
        assert.equal(category.path, '/blog/category/magelens-demo-trail-guides');
        assert.deepEqual(shop.stored.posts.map(post => [post.url_key, post.category_ids]), [
            ['magelens-demo-day-hike', [1]],
            ['magelens-demo-store-a-bicycle', []],
            ['magelens-demo-unreleased-trail-guide', [1]]
        ]);
    });

    test(runner + ' requests the blog switch before browsing the tag cloud', async () => {
        const shop = blogShop();
        await prepare('tagCloud', shop.client);
        assert.deepEqual(shop.settings, [[enabled, true]]);
    });

    describe(runner + ' REST records', () => {
        const { blogRecords } = require('../Test/' + runner + '/fixtures/records');
        const day = { url_key: 'magelens-demo-day-hike', title: 'Day hike', store_ids: [0], status: 2 };

        test('findOrCreate creates once and reuses the record', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            const id = await records.findOrCreate('post', day);
            assert.equal(await records.findOrCreate('post', { ...day, store_ids: [0] }), id);
            assert.deepEqual(shop.requests.filter(request => request.method === 'POST'), [
                { method: 'POST', path: '/rest/V1/blog/posts', body: { post: day } }
            ]);
            assert.equal(shop.stored.posts.length, 1);
        });

        test('findOrCreate rejects an existing record with different fields', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            await records.findOrCreate('post', day);
            await assert.rejects(records.findOrCreate('post', { ...day, status: 0 }),
                /magelens-demo-day-hike in status/);
            await assert.rejects(records.findOrCreate('post', { ...day, store_ids: [0, 1] }),
                /magelens-demo-day-hike in store_ids/);
        });

        test('findOrCreate compares ID lists regardless of order', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            const fields = { ...day, category_ids: [3, 1] };
            const id = await records.findOrCreate('post', fields);
            assert.equal(await records.findOrCreate('post', { ...fields, category_ids: [1, 3] }), id);
        });

        test('findOrCreate uses the singular body key for every record type', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            await records.findOrCreate('category', { url_key: 'trail', title: 'Trail', store_ids: [0], is_active: 1 });
            await records.findOrCreate('tag', { url_key: 'hiking', title: 'Hiking', store_ids: [0], is_active: 1 });
            await records.findOrCreate('author', { slug: 'mara', name: 'Mara', is_active: 1 });
            assert.deepEqual(shop.requests.filter(request => request.method === 'POST').map(request => request.path), [
                '/rest/V1/blog/categories', '/rest/V1/blog/tags', '/rest/V1/blog/authors'
            ]);
            assert.deepEqual(shop.stored.authors.map(author => author.slug), ['mara']);
        });

        test('findOrCreate rejects a URL key used by several records', async () => {
            const shop = blogShop();
            shop.stored.posts.push({ post_id: 1, ...day }, { post_id: 2, ...day });
            await assert.rejects(blogRecords(shop.client).findOrCreate('post', day), /Multiple records use Blog url_key magelens-demo-day-hike/);
        });

        test('REST failures stop the fixture', async () => {
            const shop = blogShop();
            shop.client.token = () => 'wrong';
            await assert.rejects(blogRecords(shop.client).findOrCreate('post', day), /REST request failed for posts/);
        });

        test('restorePost changes only the given state', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            const identity = { url_key: day.url_key, title: day.title, store_ids: [0], category_ids: [] };
            const id = await records.findOrCreate('post', { ...identity, status: 0 });
            assert.equal(await records.restorePost(identity, { status: 2 }), id);
            const puts = shop.requests.filter(request => request.method === 'PUT');
            assert.deepEqual(puts, [{
                method: 'PUT', path: '/rest/V1/blog/posts/' + id,
                body: { post: { url_key: day.url_key, title: day.title, status: 2 } }
            }]);
            assert.equal(shop.stored.posts[0].status, 2);
            await records.restorePost(identity, { status: 2 });
            assert.equal(shop.requests.filter(request => request.method === 'PUT').length, 1);
        });

        test('restorePost creates a missing post with the identity and the state', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            await records.restorePost({ url_key: 'late', title: 'Late', store_ids: [0] }, { status: 0 });
            assert.deepEqual(shop.stored.posts.map(post => [post.url_key, post.status]), [['late', 0]]);
        });

        test('restorePost rejects a record whose identity differs', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            await records.findOrCreate('post', day);
            await assert.rejects(records.restorePost({ ...day, title: 'Other' }, { status: 0 }), /in title/);
        });

        test('addLink keeps the saved links and adds one ID once', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            const id = await records.findOrCreate('post', { ...day, tag_ids: [4] });
            await records.addLink(id, 'tag_ids', 9);
            await records.addLink(id, 'tag_ids', 9);
            assert.deepEqual(await records.links(id, 'tag_ids'), [4, 9]);
            assert.deepEqual(shop.requests.filter(request => request.method === 'PUT').map(request => request.body), [
                { post: { url_key: day.url_key, title: day.title, tag_ids: [4, 9] } }
            ]);
        });

        test('resolvePaths builds storefront paths from url keys', async () => {
            const shop = blogShop();
            const records = blogRecords(shop.client);
            const post = await records.findOrCreate('post', day);
            const category = await records.findOrCreate('category', { url_key: 'trail', title: 'T', store_ids: [0], is_active: 1 });
            const tag = await records.findOrCreate('tag', { url_key: 'hiking', title: 'H', store_ids: [0], is_active: 1 });
            const author = await records.findOrCreate('author', { slug: 'mara', name: 'Mara', is_active: 1 });
            const fixtures = [
                records.view('post', post, {}), records.view('category', category, {}),
                records.view('tag', tag, {}), records.view('author', author, {})
            ];
            assert.equal(await records.resolvePaths(), '/blog');
            assert.deepEqual(fixtures.map(fixture => fixture.path), [
                '/blog/magelens-demo-day-hike', '/blog/category/trail', '/blog/tag/hiking', '/blog/author/mara'
            ]);
            assert.deepEqual(shop.settings, [[enabled, true]]);
        });
    });
}
