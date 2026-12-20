// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { test } = require('node:test');

const base = new URL('https://shop.test/');
const enabled = { 'mageos_blog/general/enabled': '1' };

// Model only the post operations needed for isolated article and archive tests.
function postFixtures () {
    const posts = [];
    const settings = [];
    const client = {
        base,
        token: () => 'token',
        find (entity, fields) {
            assert.equal(entity, 'post');
            const index = posts.findIndex(post => post.identifier === fields.identifier);
            if (index < 0) return undefined;
            assert.deepEqual(posts[index], fields);
            return index + 1;
        },
        send (url, method, headers, body) {
            if (method === 'POST') {
                assert.equal(url.pathname, '/rest/V1/blog/post');
                posts.push(JSON.parse(JSON.parse(body).data));
                return { status: 200, content: '{}' };
            }
            assert.equal(method, 'GET');
            assert.equal(url.pathname, '/rest/V1/blog/post/view/1/7');
            return { status: 200, content: '{"post_url":"/blog/article"}' };
        },
        configure (store) {
            settings.push(store);
            return { route: 'blog', trimSlash: '1', storeId: 7 };
        }
    };
    return { client, posts, settings };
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
            const client = {
                base,
                token: () => 'token',
                find: entity => entity === 'category' ? 7 : 42,
                send: async () => ({
                    status: 200, content: '{"categories":[7],"post_url":"/post","category_url":"/category"}'
                }),
                configure (settings) {
                    configureSettings(settings, php);
                    return { route: 'blog', trimSlash: '1', storeId: 7 };
                }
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
        const { client, posts, settings } = postFixtures();
        const first = await prepare('article', client);
        assert.equal(first.published.path, '/blog/article');
        assert.deepEqual(await prepare('article', client), first);
        assert.equal(posts.length, 1);
        assert.equal(posts[0].title, first.published.title);
        assert.deepEqual(settings, [enabled, enabled]);
    });

    test(runner + ' stops when the new article cannot be verified', async () => {
        const { client, settings } = postFixtures();
        client.find = () => undefined;
        await assert.rejects(prepare('article', client), /did not save/);
        assert.deepEqual(settings, []);
    });

    test(runner + ' rejects HTML when the storefront strips the duplicate attribute', async () => {
        const { client, posts } = postFixtures();
        const send = client.send;
        client.send = (url, ...args) => {
            if (url.pathname !== '/blog/article') return send(url, ...args);
            assert.match(posts[0].content, /class="example" class="duplicate"/);
            return { status: 200, content: posts[0].content.replace(' class="duplicate"', '') };
        };
        await assert.rejects(prepare('htmlAudit', client), /did not reach the storefront HTML source/);
    });

    test(runner + ' prepares only the monthly archive and its three posts', async () => {
        const { client, posts, settings } = postFixtures();
        const { archive } = await prepare('archive', client);
        assert.deepEqual(posts.map(post => [post.title, post.is_active, post.publish_time.slice(0, 7)]), [
            [archive.published.title, 1, '2016-04'],
            [archive.otherMonth.title, 1, '2016-05'],
            [archive.draft.title, 0, '2016-04']
        ]);
        assert.deepEqual(settings, [enabled]);
    });

    test(runner + ' requests the blog switch before browsing the tag cloud', async () => {
        let store;
        await prepare('tagCloud', {
            base,
            find: entity => entity === 'post' ? 42 : 7,
            token: () => 'token',
            send: async () => ({ status: 200, content: '{"tags":[7],"post_url":"/post","tag_url":"/tag"}' }),
            configure (settings) {
                store = settings;
                return { route: 'blog', trimSlash: '1', storeId: 7 };
            }
        });
        assert.deepEqual(store, enabled);
    });
}
