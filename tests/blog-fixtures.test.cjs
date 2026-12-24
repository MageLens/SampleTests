// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { describe, test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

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
        const typed = { ...record };
        if ('is_active' in typed) typed.is_active = Boolean(typed.is_active);
        if ('status' in typed) typed.status = Number(typed.status);
        const saved = { ...defaults, [singular + '_id']: id ?? rows.length + 1, ...rows[index], ...typed };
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
        const page = url.pathname.match(/^\/blog\/([^/]+)$/);
        if (page && method === 'GET') {
            const post = stored.posts.find(row => row.url_key === page[1] && row.status === 2);
            return post ? { status: 200, content: '<html><body>' + post.content + '</body></html>' } : reject(404, 'Not found.');
        }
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
        editor: async () => ({ user: 'editor' }),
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

    function bylineRoot (t) {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-byline-'));
        t.after(() => fs.rmSync(root, { recursive: true, force: true }));
        fs.mkdirSync(path.join(root, 'var'));
        return root;
    }

    test(runner + ' skips cleanup after an unrelated URL change only when no override is pending', t => {
        const { entry, writes } = mockStore(t, { host: 'db', url: 'https://changed.test/' });
        process.env.MAGENTO_ROOT = bylineRoot(t);
        const { restoreShowAuthor } = require(entry);
        assert.equal(restoreShowAuthor(), false);
        fs.writeFileSync(path.join(process.env.MAGENTO_ROOT, 'var/sample-tests-show-author.json'), '{"store":7,"id":23}');
        assert.throws(restoreShowAuthor, /storefront URL does not match/);
        assert.deepEqual(writes, []);
    });

    test(runner + ' checks the disposable shop before changing Show Author or restoring it', async t => {
        const { entry, writes } = mockStore(t, { host: 'different' });
        process.env.MAGENTO_ROOT = bylineRoot(t);
        fs.writeFileSync(path.join(process.env.MAGENTO_ROOT, 'var/sample-tests-show-author.json'), '{"store":7,"id":23}');
        const { prepare, restoreShowAuthor } = require(entry);
        await assert.rejects(prepare('byline'), /database host does not match/);
        await assert.rejects(prepare('hideAuthor'), /database host does not match/);
        assert.throws(restoreShowAuthor, /database host does not match/);
        assert.deepEqual(writes, []);
    });

    test(runner + ' disables Show Author only for the existing default view and restores its own row on request', t => {
        const { bylineSettings } = require('../Test/' + runner + '/fixtures/byline');
        const root = bylineRoot(t);
        const commands = [];
        let row = 19;
        const fixture = () => bylineSettings({
            root, prefix: 'shop_',
            readValue (sql) {
                if (sql.includes('shop_store_website')) {
                    assert.match(sql, /default_group_id.*default_store_id.*is_default = 1.*is_active = 1/);
                    return [{ id: 7, code: 'english', website: 4 }];
                }
                if (sql.endsWith('FROM shop_core_config_data)')) return 19;
                assert.match(sql, /shop_core_config_data.*mageos_blog\/general\/show_author/);
                if (sql.includes('COUNT(*)')) {
                    assert.match(sql, /'default'.*'websites'.*scope_id = 4.*'stores'.*scope_id = 7/);
                    return row ? 1 : 0;
                }
                assert.match(sql, /scope = 'stores' AND scope_id = 7.*value = '0'/);
                return row;
            },
            php (script, args) {
                assert.equal(script, 'bin/magento');
                commands.push(args);
                if (args[0] === 'config:set') row = 23;
            },
            query (sql) {
                assert.match(sql, /^DELETE FROM shop_core_config_data WHERE config_id = 23 AND scope = 'stores' AND scope_id = 7 AND path = 'mageos_blog\/general\/show_author' AND value = '0'$/);
                if (row === 23) row = null;
            }
        });

        assert.throws(fixture().hide, /must inherit/);
        assert.deepEqual(commands, []);
        row = null;
        fixture().hide();
        assert.equal(row, 23);
        const clean = ['cache:clean', 'config', 'full_page'];
        assert.deepEqual(commands, [
            ['config:set', '--scope=stores', '--scope-code=english', 'mageos_blog/general/show_author', '0'], clean
        ]);
        assert.throws(fixture().inheritedView, /must inherit/);
        row = 29;
        assert.throws(fixture().restore, /must inherit/);
        assert.equal(row, 29);
        row = 23;
        assert.equal(fixture().restore(), true);
        assert.equal(row, null);
        assert.equal(fixture().restore(), false);
        assert.deepEqual(commands.slice(2), [clean]);
    });

    for (const failure of ['config:set', 'row lookup']) {
        test(runner + ' recovers a disabled byline after a failed ' + failure, t => {
            const { bylineSettings } = require('../Test/' + runner + '/fixtures/byline');
            const root = bylineRoot(t);
            const receipt = path.join(root, 'var/sample-tests-show-author.json');
            let row = null;
            let fail = true;
            let allowDelete = false;
            let cleans = 0;
            const fixture = () => bylineSettings({
                root, prefix: 'shop_',
                readValue (sql) {
                    if (sql.includes('shop_store_website')) return [{ id: 7, code: 'english', website: 4 }];
                    if (sql.includes('COUNT(*)')) return row ? 1 : 0;
                    if (sql.endsWith('FROM shop_core_config_data)')) return 19;
                    if (fail) throw new Error('row lookup failed');
                    return row;
                },
                php (script, [command]) {
                    if (command === 'cache:clean') return ++cleans;
                    assert.equal(command, 'config:set');
                    assert.deepEqual(JSON.parse(fs.readFileSync(receipt, 'utf8')), { store: 7, before: 19 });
                    row = 23;
                    if (fail && failure === command) throw new Error('config:set failed');
                },
                query (sql) {
                    const expected = fail ? '> 19' : '= 23';
                    assert.equal(sql, 'DELETE FROM shop_core_config_data WHERE config_id ' + expected +
                        " AND scope = 'stores' AND scope_id = 7 AND path = 'mageos_blog/general/show_author' AND value = '0'");
                    if (allowDelete) row = null;
                }
            });
            assert.throws(fixture().hide, new RegExp(failure + ' failed'));
            assert.equal(row, 23);
            assert.throws(fixture().restore, /must inherit/);
            assert.ok(fs.existsSync(receipt));
            allowDelete = true;
            assert.equal(fixture().restore(), true);
            assert.equal(row, null);
            assert.equal(cleans, 1);
            assert.equal(fs.existsSync(receipt), false);
            fail = false;
            assert.equal(fixture().hide(), true);
            assert.equal(fixture().restore(), true);
            assert.equal(row, null);
        });
    }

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
            (journey, client) => client.configure({}, false).route);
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

    test(runner + ' the HTML example fails when the storefront drops the duplicate class', async () => {
        const shop = blogShop();
        const send = shop.send;
        shop.client.send = (url, ...args) => {
            if (url.pathname !== '/blog/magelens-demo-invalid-html') return send(url, ...args);
            const [{ content }] = shop.stored.posts;
            assert.match(content, /class="example" class="duplicate"/);
            return { status: 200, content: content.replace(' class="duplicate"', '') };
        };
        await assert.rejects(prepare('htmlAudit', shop.client),
            { message: 'The invalid markup example did not reach the storefront HTML source.' });
    });

    test(runner + ' the HTML example fails when the storefront does not serve the article', async () => {
        const shop = blogShop();
        const send = shop.send;
        shop.client.send = (url, ...args) => url.pathname === '/blog/magelens-demo-invalid-html'
            ? reject(404, 'Not found.') : send(url, ...args);
        await assert.rejects(prepare('htmlAudit', shop.client), { message: /Could not open the invalid markup article/ });
    });

    test(runner + ' unknown journey is rejected before any request', async () => {
        const shop = blogShop();
        for (const journey of ['archive', 'tagCloud', 'unknown']) {
            await assert.rejects(prepare(journey, shop.client), { message: 'Unknown Blog journey: ' + journey });
        }
        assert.deepEqual(shop.requests, []);
    });

    const created = {
        article: ['magelens-demo-day-hike'],
        htmlAudit: ['magelens-demo-invalid-html'],
        category: [
            'magelens-demo-day-hike', 'magelens-demo-store-a-bicycle', 'magelens-demo-unreleased-trail-guide',
            'magelens-demo-trail-guides', 'magelens-demo-editorial-planning'
        ],
        search: ['magelens-demo-day-hike', 'magelens-demo-store-a-bicycle'],
        emptySearch: ['magelens-demo-unreleased-trail-guide'],
        tag: [
            'magelens-demo-day-hike', 'magelens-demo-hiking-essentials', 'magelens-demo-store-a-bicycle',
            'magelens-demo-unreleased-trail-guide', 'magelens-demo-first-aid-kit'
        ],
        byline: ['magelens-demo-trail-writer', 'magelens-demo-read-a-trail-map'],
        author: [
            'magelens-demo-trail-writer', 'magelens-demo-read-a-trail-map', 'magelens-demo-store-a-bicycle'
        ],
        feed: ['magelens-demo-day-hike', 'magelens-demo-unreleased-trail-guide'],
        editor: ['magelens-demo-unreleased-trail-guide'],
        publication: ['magelens-demo-pack-a-rain-jacket']
    };

    for (const [journey, keys] of Object.entries(created)) {
        test(runner + ' every journey prepares only its own records: ' + journey, async () => {
            const shop = blogShop();
            const blog = await prepare(journey, shop.client);
            const posted = shop.requests.filter(request => request.method === 'POST').map(request => {
                const [record] = Object.values(request.body);
                return record.url_key ?? record.slug;
            });
            assert.deepEqual(posted, keys);
            assert.equal(blog.path, '/blog');
        });
    }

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

    test(runner + ' builds draft and private category paths from URL keys', async () => {
        const shop = blogShop();
        const { draft, privateCategory, category } = await prepare('category', shop.client);
        assert.equal(draft.path, '/blog/magelens-demo-unreleased-trail-guide');
        assert.equal(category.path, '/blog/category/magelens-demo-trail-guides');
        assert.equal(privateCategory.path, '/blog/category/magelens-demo-editorial-planning');
        assert.deepEqual(shop.stored.categories.map(row => [row.url_key, row.is_active]), [
            ['magelens-demo-trail-guides', true], ['magelens-demo-editorial-planning', false]
        ]);
        assert.deepEqual(shop.stored.posts.map(row => row.status), [2, 2, 0]);
        const publication = (await prepare('publication', shop.client)).publication;
        assert.equal(publication.path, '/blog/magelens-demo-pack-a-rain-jacket');
    });

    test(runner + ' the publication draft starts unpublished and the editor is returned', async () => {
        const shop = blogShop();
        const { admin, publication } = await prepare('publication', shop.client);
        assert.deepEqual(admin, { user: 'editor' });
        assert.deepEqual(publication, {
            title: 'How to pack a rain jacket (MageLens demo)',
            body: 'Keep a waterproof layer within easy reach.',
            path: '/blog/magelens-demo-pack-a-rain-jacket'
        });
        assert.deepEqual(shop.stored.posts.map(row => [row.status, row.publish_date]), [[0, '2020-01-15 12:00:00']]);
    });

    test(runner + ' links the tag to its posts and keeps the unrelated post out', async () => {
        const shop = blogShop();
        const { tag, taggedArticle, published, draft, unrelated } = await prepare('tag', shop.client);
        assert.equal(tag.path, '/blog/tag/magelens-demo-hiking-essentials');
        assert.equal(taggedArticle.path, '/blog/magelens-demo-first-aid-kit');
        const rows = Object.fromEntries(shop.stored.posts.map(row => [row.post_id, row.tag_ids]));
        assert.deepEqual(rows[published.id], [tag.id]);
        assert.deepEqual(rows[draft.id], [tag.id]);
        assert.deepEqual(rows[unrelated.id], []);
    });

    test(runner + ' the author journey creates one author with one published article', async () => {
        const shop = blogShop();
        const { author, published, unrelated, path } = await prepare('author', shop.client);
        assert.equal(path, '/blog');
        assert.deepEqual(shop.stored.authors.map(row => [row.slug, row.name, row.is_active]), [
            ['magelens-demo-trail-writer', 'Trail Writer (MageLens demo)', true]
        ]);
        assert.deepEqual(author, { name: 'Trail Writer (MageLens demo)', path: '/blog/author/magelens-demo-trail-writer' });
        const [writer] = shop.stored.authors;
        const byUrlKey = Object.fromEntries(shop.stored.posts.map(row => [row.url_key, row]));
        assert.equal(byUrlKey['magelens-demo-read-a-trail-map'].author_id, writer.author_id);
        assert.equal(byUrlKey['magelens-demo-read-a-trail-map'].status, 2);
        assert.equal(byUrlKey['magelens-demo-store-a-bicycle'].author_id, undefined);
        assert.equal(published.path, '/blog/magelens-demo-read-a-trail-map');
        assert.equal(published.title, 'How to read a trail map (MageLens demo)');
        assert.equal(unrelated.title, 'How to store a bicycle (MageLens demo)');
        assert.equal(typeof published.body, 'string');
    });

    test(runner + ' sends booleans for is_active and numbers for status like the live API returns them', async () => {
        const shop = blogShop();
        await prepare('category', shop.client);
        await prepare('author', shop.client);
        await prepare('tag', shop.client);
        const bodies = shop.requests.filter(request => request.method === 'POST').map(request => Object.values(request.body)[0]);
        for (const record of bodies) {
            if ('is_active' in record) assert.equal(typeof record.is_active, 'boolean');
            if ('status' in record) assert.equal(typeof record.status, 'number');
            if ('store_ids' in record) assert.deepEqual(record.store_ids, [0]);
        }
        assert.ok(bodies.every(record => !('identifier' in record) && !('publish_time' in record) && !('categories' in record)));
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
            await records.findOrCreate('category', { url_key: 'trail', title: 'Trail', store_ids: [0], is_active: true });
            await records.findOrCreate('tag', { url_key: 'hiking', title: 'Hiking', store_ids: [0], is_active: true });
            await records.findOrCreate('author', { slug: 'mara', name: 'Mara', is_active: true });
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
            const category = await records.findOrCreate('category', { url_key: 'trail', title: 'T', store_ids: [0], is_active: true });
            const tag = await records.findOrCreate('tag', { url_key: 'hiking', title: 'H', store_ids: [0], is_active: true });
            const author = await records.findOrCreate('author', { slug: 'mara', name: 'Mara', is_active: true });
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
