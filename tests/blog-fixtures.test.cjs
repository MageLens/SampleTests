// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { test } = require('node:test');

const base = new URL('https://shop.test/');
const key = 'magelens-demo-day-hike';

function grid (number, pages, rows) {
    return `<input id="posts_page-current" name="page" value="${number}">
        <label for="posts_page-current">of <span>${pages}</span></label>
        <th data-column="display_type">URL Key</th>` +
        rows.map(([id, identifier]) => `<tr data-role="row">
            <td data-column="id">${id}</td><td data-column="display_type">${identifier}</td></tr>`).join('');
}

for (const runner of ['Cypress', 'Playwright']) {
    const { prepareBlogViaAdmin } = require('../Test/' + runner + '/admin');
    const { prepare } = require('../Test/' + runner + '/prepare');

    // Only the article endpoints are available. Any other fixture or setting
    // requested by this journey fails the check.
    function article (pages) {
        let post;
        return () => prepareBlogViaAdmin('article', base, async (url, method, headers, body) => {
            const ok = content => ({ status: 200, content });
            switch (method + ' ' + url.pathname) {
            case 'GET /admin': return ok('<input name="form_key" value="abc">');
            case 'POST /admin': return ok('<a href="/admin/blog/post/index/">Posts</a>');
            case 'POST /rest/V1/integration/admin/token': return ok('"token"');
            case 'GET /admin/blog/post/index/': {
                assert.equal(url.searchParams.get('filter[display_type]'), key);
                const number = Number(url.searchParams.get('page'));
                return ok(pages(number, post));
            }
            case 'POST /rest/V1/blog/post':
                assert.equal(post, undefined, 'Tried to create the article twice');
                post = JSON.parse(JSON.parse(body).data);
                assert.equal(post.identifier, key);
                return ok('{}');
            case 'GET /rest/V1/blog/post/42': return ok(JSON.stringify(post));
            case 'GET /rest/V1/blog/post/view/42/1': return ok('{"post_url":"/blog/day-hike"}');
            default: assert.fail('Unexpected fixture request to ' + url.pathname);
            }
        });
    }

    test(runner + ' creates only the article and reuses it on a later grid page', async () => {
        const run = article((number, post) => number === 1
            ? grid(1, 2, [[1, key + '-another']])
            : grid(2, 2, post ? [[42, key]] : [[2, key + '-more']]));
        const first = await run();
        assert.equal(first.published.path, '/blog/day-hike');
        assert.deepEqual(await run(), first);
    });

    test(runner + ' rejects exact duplicates on separate pages', async () => {
        const run = article(number => grid(number, 2, [[number, key]]));
        await assert.rejects(run, /Multiple records/);
    });

    test(runner + ' stops before writing if the grid ignores the page parameter', async () => {
        const run = article(() => grid(1, 2, [[1, key + '-another']]));
        await assert.rejects(run, /grid page 2/);
    });

    test(runner + ' requests an enabled animated tag cloud before browsing', async () => {
        let sidebar;
        await prepare('tagCloud', {
            base,
            find: entity => entity === 'post' ? 42 : 7,
            token: () => 'token',
            send: async () => ({ status: 200, content: '{"tags":[7],"post_url":"/post","tag_url":"/tag"}' }),
            configure (settings) {
                sidebar = settings;
                return { route: 'blog', trimSlash: '1', storeId: 1 };
            }
        });
        assert.deepEqual(sidebar, {
            'mfblog/sidebar/tag_claud/enabled': '1',
            'mfblog/sidebar/tag_claud/animated': '1',
            'mfblog/sidebar/tag_claud/cloud_height': '180'
        });
    });
}
