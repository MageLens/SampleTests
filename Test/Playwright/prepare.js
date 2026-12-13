// Copyright (c)  MageLens

// Each test declares the records it needs, regardless of runner configuration.
const journeys = {
    article: ['published'],
    htmlAudit: ['invalidMarkup'],
    category: ['category', 'published', 'unrelated', 'draft', 'privateCategory'],
    search: ['published', 'unrelated', 'search'],
    emptySearch: ['draft', 'search'],
    tag: ['published', 'taggedArticle', 'unrelated', 'draft', 'tag'],
    archive: ['archive'],
    tagCloud: ['published', 'tag'],
    feed: ['published', 'draft'],
    editor: ['admin', 'draft'],
    publication: ['admin', 'publication']
};

function required (journey) {
    if (!Object.hasOwn(journeys, journey)) throw new Error('Unknown Blog journey: ' + journey);
    return journeys[journey];
}

function check (condition, message) {
    if (!condition) throw new Error(message);
}

async function blogApi (connection, endpoint, fields, token, method = fields ? 'POST' : 'GET') {
    const body = fields && JSON.stringify({ data: JSON.stringify(fields) });
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body) {
        headers['Content-Type'] = 'application/json';
    }
    const url = new URL('rest/V1/blog/' + endpoint, connection.base);
    const response = await connection.send(url, method, headers, body);
    check(response.status === 200, 'Magefan Blog REST request failed for ' + endpoint + '.');
    const envelope = JSON.parse(response.content);
    const record = typeof envelope === 'string' ? JSON.parse(envelope) : envelope;
    check(record && typeof record === 'object' && !record.error, 'Magefan Blog REST rejected ' + endpoint + '.');
    return record;
}

function storefrontPath (base, url) {
    const parsed = new URL(url, base);
    check(parsed.origin === base.origin && !parsed.pathname.startsWith('//'),
        'Expected a path in the test storefront.');
    return parsed.pathname;
}

async function prepare (journey, client) {
    const needs = new Set(required(journey));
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
        check(created, 'Magefan Blog did not save Blog fixture ' + fields.identifier + '.');
        return created;
    }

    async function addLink (post, field, id) {
        const endpoint = 'post/' + post;
        const read = async () => {
            const record = await adminBlogApi(endpoint);
            check(Array.isArray(record[field]), 'Magefan Blog did not return ' + field + ' for ' + endpoint + '.');
            return record[field].map(Number);
        };
        const current = await read();
        if (current.includes(id)) return;
        const expected = [...current, id];
        await adminBlogApi(endpoint, { [field]: expected }, 'PUT');
        const saved = await read();
        check(saved.length === expected.length && expected.every(id => saved.includes(id)),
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
        check(await find('post', fields) === id, 'Could not restore ' + fields.identifier + '.');
        return id;
    }

    const blog = {};
    // Resolve public URLs after all links are saved and Magento's caches are clean.
    const views = [];
    function view (entity, id, fixture) {
        views.push({ entity, id, fixture });
    }

    if (needs.has('admin')) blog.admin = await client.editor();

    const search = { published: 'pack water', draft: 'Unreleased trail guide' };
    if (needs.has('search')) blog.search = search;

    // A shared article may already exist without the category or tag for a later test.
    let published, draft, unrelated;
    if (needs.has('published')) {
        const title = 'How to plan a day hike (MageLens demo)';
        const body = 'Check the route and ' + search.published + ' before leaving home.';
        published = await findOrCreate('post', {
            identifier: 'magelens-demo-day-hike', title, store_ids: [0],
            is_active: 1, content: '<p>' + body + '</p>'
        });
        blog.published = { title, body };
        view('post', published, blog.published);
    }
    if (needs.has('unrelated')) {
        const title = 'How to store a bicycle (MageLens demo)';
        unrelated = await findOrCreate('post', {
            identifier: 'magelens-demo-store-a-bicycle', title, store_ids: [0],
            categories: [], is_active: 1, content: '<p>Keep it dry.</p>'
        });
        blog.unrelated = { title };
    }
    if (needs.has('draft')) {
        const title = search.draft + ' (MageLens demo)';
        draft = await findOrCreate('post', {
            identifier: 'magelens-demo-unreleased-trail-guide', title, store_ids: [0],
            is_active: 0, content: '<p>This draft is private.</p>'
        });
        blog.draft = { title, path: storefrontPath(base, 'blog/post/view/id/' + draft) };
    }
    if (needs.has('category')) {
        const title = 'Trail guides (MageLens demo)';
        const category = await findOrCreate('category', {
            identifier: 'magelens-demo-trail-guides', title, store_ids: [0],
            is_active: 1, include_in_sidebar_tree: '1', display_mode: 0
        });
        for (const post of [published, draft]) await addLink(post, 'categories', category);
        blog.category = { title };
        view('category', category, blog.category);
    }
    if (needs.has('privateCategory')) {
        const id = await findOrCreate('category', {
            identifier: 'magelens-demo-editorial-planning', title: 'Editorial planning (MageLens demo)',
            store_ids: [0], is_active: 0
        });
        blog.privateCategory = { path: storefrontPath(base, 'blog/category/view/id/' + id) };
    }
    if (needs.has('publication')) {
        const title = 'How to pack a rain jacket (MageLens demo)';
        const body = 'Keep a waterproof layer within easy reach.';
        // The editor can normalize the body and publish time on save.
        const id = await restorePost({
            identifier: 'magelens-demo-pack-a-rain-jacket', title, store_ids: [0], categories: []
        }, {
            is_active: 0, publish_time: '2020-01-15 12:00:00', content: '<p>' + body + '</p>'
        });
        blog.publication = { title, body, path: storefrontPath(base, 'blog/post/view/id/' + id) };
    }
    if (needs.has('tag')) {
        const title = 'Hiking essentials (MageLens demo)';
        const tag = await findOrCreate('tag', {
            identifier: 'magelens-demo-hiking-essentials', title, store_ids: [0], is_active: 1
        });
        blog.tag = { title };
        view('tag', tag, blog.tag);
        await addLink(published, 'tags', tag);
        if (needs.has('taggedArticle')) {
            const title = 'How to pack a first-aid kit (MageLens demo)';
            const body = 'Bring bandages and blister pads for the trail.';
            const taggedArticle = await findOrCreate('post', {
                identifier: 'magelens-demo-first-aid-kit', title, store_ids: [0],
                categories: [], is_active: 1, content: '<p>' + body + '</p>'
            });
            const { tags } = await adminBlogApi('post/' + unrelated);
            check(Array.isArray(tags) && !tags.map(Number).includes(tag),
                'Expected the unrelated article to exclude the hiking tag.');
            for (const post of [draft, taggedArticle]) await addLink(post, 'tags', tag);
            blog.taggedArticle = { title, body };
            view('post', taggedArticle, blog.taggedArticle);
        }
    }
    if (needs.has('archive')) {
        const archive = {
            month: 'April 2016',
            published: {
                title: 'How to clean hiking boots (MageLens demo)',
                body: 'Brush off dry mud before rinsing the soles.'
            },
            otherMonth: { title: 'How to store a trail map (MageLens demo)' },
            draft: { title: 'Unreleased boot fitting guide (MageLens demo)' }
        };
        const archivedPost = await findOrCreate('post', {
            identifier: 'magelens-demo-clean-hiking-boots', title: archive.published.title,
            store_ids: [0], categories: [], is_active: 1, publish_time: '2016-04-15 12:00:00',
            content: '<p>' + archive.published.body + '</p>'
        });
        await findOrCreate('post', {
            identifier: 'magelens-demo-store-a-trail-map', title: archive.otherMonth.title,
            store_ids: [0], categories: [], is_active: 1, publish_time: '2016-05-15 12:00:00',
            content: '<p>Keep it folded in a waterproof pouch.</p>'
        });
        await findOrCreate('post', {
            identifier: 'magelens-demo-unreleased-boot-fitting-guide', title: archive.draft.title,
            store_ids: [0], categories: [], is_active: 0, publish_time: '2016-04-16 12:00:00',
            content: '<p>This fitting guide is still being edited.</p>'
        });
        blog.archive = archive;
        view('post', archivedPost, archive.published);
    }
    const invalidMarkupBody = 'Check the fit before heading out.';
    const invalidMarkupContent = '<p id="magelens-demo-invalid-html" class="example" class="duplicate">' +
        invalidMarkupBody + '</p>';
    if (needs.has('invalidMarkup')) {
        const title = 'HTML validation example (MageLens demo)';
        const id = await restorePost({
            identifier: 'magelens-demo-invalid-html', title, store_ids: [0], categories: [], content: invalidMarkupContent
        }, { is_active: 1 });
        blog.invalidMarkup = { title, body: invalidMarkupBody };
        view('post', id, blog.invalidMarkup);
    }
    const sidebarSettings = {};
    if (journey === 'archive') {
        sidebarSettings['mfblog/sidebar/archive/enabled'] = '1';
        sidebarSettings['mfblog/sidebar/archive/group_by'] = 'month_year';
        sidebarSettings['mfblog/sidebar/archive/format_date'] = 'F Y';
    }
    if (journey === 'tagCloud') {
        sidebarSettings['mfblog/sidebar/tag_claud/enabled'] = '1';
        sidebarSettings['mfblog/sidebar/tag_claud/animated'] = '1';
        sidebarSettings['mfblog/sidebar/tag_claud/cloud_height'] = '180';
    }
    if (journey === 'feed') sidebarSettings['mfblog/sidebar/rss_feed/enabled'] = '1';
    const { route, trimSlash, storeId } = await client.configure(sidebarSettings, fixturesChanged, views.length);
    blog.path = storefrontPath(base, route + (trimSlash === '1' ? '' : '/'));
    for (const { entity, id, fixture } of views) {
        const record = await blogApi(client, entity + '/view/' + id + '/' + storeId);
        const url = record[entity + '_url'];
        check(url, 'Missing storefront URL for ' + entity + ' ' + id + '.');
        fixture.path = storefrontPath(base, url);
    }
    if (blog.invalidMarkup) {
        const response = await client.send(new URL(blog.invalidMarkup.path, base), 'GET');
        check(response.status === 200, 'Could not open the invalid markup article.');
        check(response.content.includes(invalidMarkupContent),
            'The invalid markup example did not reach the storefront HTML source.');
    }
    return blog;
}

module.exports = { prepare, storefrontPath };
