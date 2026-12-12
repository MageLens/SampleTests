// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { lookup } = require('node:dns');
const { readFileSync } = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');

const env = process.env;
const root = path.resolve(env.MAGENTO_ROOT || '.');
const administrator = env.MAGENTO_ADMIN_USER || 'application';
const blogEditor = {
    username: 'magelens_sample_blog_editor',
    password: '[MageLensDemo123]',
    email: 'magelens-blog-editor@example.test'
};

function php (script, args) {
    const result = spawnSync(env.MAGENTO_PHP || 'php', [script, '--no-ansi', '--no-interaction', ...args], {
        cwd: root, encoding: 'utf8'
    });
    // Keep CLI diagnostics out of errors because this process also creates an Admin token.
    assert.equal(result.status, 0, script + ' ' + args[0] + ' failed.');
    return result.stdout.trim();
}

function magerun (command, ...args) {
    return php(env.MAGENTO_MAGERUN || 'bin/n98-magerun2.phar', [command, ...args]);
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

function request (connection, url, method, headers = {}, body) {
    return new Promise((resolve, reject) => {
        const req = connection.transport.request(url, {
            ...connection.options, method, headers
        }, response => {
            let content = '';
            response.setEncoding('utf8').on('data', chunk => { content += chunk; });
            response.on('error', reject);
            response.on('end', () => {
                resolve({ status: response.statusCode, headers: response.headers, content });
            });
        });
        req.setTimeout(30000, () => req.destroy(new Error('Magento fixture request timed out.')));
        req.on('error', reject);
        req.end(body);
    });
}

async function blogApi (connection, endpoint, fields, token, method = fields ? 'POST' : 'GET') {
    const body = fields && JSON.stringify({ data: JSON.stringify(fields) });
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body) {
        headers['Content-Type'] = 'application/json';
        headers['Content-Length'] = Buffer.byteLength(body);
    }
    const url = new URL('rest/V1/blog/' + endpoint, connection.base);
    const response = await request(connection, url, method, headers, body);
    assert.equal(response.status, 200, 'Magefan Blog REST request failed for ' + endpoint + '.');
    const envelope = JSON.parse(response.content);
    const record = typeof envelope === 'string' ? JSON.parse(envelope) : envelope;
    assert.ok(record && typeof record === 'object' && !record.error, 'Magefan Blog REST rejected ' + endpoint + '.');
    return record;
}

function storefrontPath (base, url) {
    const parsed = new URL(url, base);
    assert.ok(parsed.origin === base.origin && !parsed.pathname.startsWith('//'),
        'Expected a path in the local demo storefront.');
    return parsed.pathname;
}

function adminPath (base) {
    const useCustomPath = php('bin/magento', ['config:show', 'admin/url/use_custom_path']);
    const frontName = useCustomPath && useCustomPath !== '0'
        ? php('bin/magento', ['config:show', 'admin/url/custom_path'])
        : php('bin/magento', ['info:adminuri']).match(/^Admin URI: \/(\S+)$/m)?.[1];
    assert.match(frontName || '', /^[\w-]+$/, 'Magento did not report a valid Admin front name.');
    return storefrontPath(base, frontName);
}

async function prepareBlogEditor (connection, prefix) {
    const { username, password, email } = blogEditor;
    const findEditor = () => readValue(
        "(SELECT COALESCE(JSON_ARRAYAGG(JSON_OBJECT('email', email, 'active', is_active)), JSON_ARRAY()) FROM " +
        prefix + 'admin_user WHERE username = ' + sqlString(username) + ')'
    )[0];

    let editor = findEditor();
    if (!editor) {
        php('bin/magento', ['admin:user:create', '--admin-user=' + username, '--admin-password=' + password,
            '--admin-email=' + email, '--admin-firstname=MageLens', '--admin-lastname=Blog Editor']);
        editor = findEditor();
    }
    assert.ok(editor?.email === email && Number(editor.active) === 1,
        'The Blog Admin fixture must belong to the demo editor and be active.');

    // Verify the fixture through Admin sign-in before the browser journeys. The
    // REST token endpoint can require a separate two-factor configuration.
    const path = adminPath(connection.base);
    const url = new URL(path, connection.base);
    const login = await request(connection, url, 'GET');
    const formKey = login.content.match(/<input\b[^>]*\bname="form_key"[^>]*\bvalue="([A-Za-z0-9]+)"/i)?.[1];
    const cookie = (login.headers['set-cookie'] || []).map(value => value.split(';', 1)[0]).join('; ');
    assert.ok(login.status === 200 && formKey && cookie, 'Could not open the Blog Admin fixture sign-in form.');
    const body = new URLSearchParams({ form_key: formKey, 'login[username]': username, 'login[password]': password }).toString();
    const signedIn = await request(connection, url, 'POST', {
        Cookie: cookie,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body)
    }, body);
    const destination = new URL(signedIn.headers.location || path, url);
    assert.ok(signedIn.status === 302 && destination.origin === url.origin && destination.pathname.startsWith(path + '/'),
        'Could not sign in with the Blog Admin fixture credentials.');

    return { path, username, password };
}

async function prepare () {
    assert.ok(env.MAGENTO_BASE_URL && env.MAGENTO_DB_HOST,
        'Set MAGENTO_BASE_URL and MAGENTO_DB_HOST for the disposable test shop.');
    const base = new URL(env.MAGENTO_BASE_URL);
    assert.ok(['http:', 'https:'].includes(base.protocol) && !base.username && !base.password &&
        !base.search && !base.hash, 'MAGENTO_BASE_URL must be an HTTP(S) storefront URL without credentials.');
    if (!base.pathname.endsWith('/')) base.pathname += '/';
    const options = {};
    if (env.MAGENTO_HTTP_HOST) options.lookup = (_host, settings, done) => lookup(env.MAGENTO_HTTP_HOST, settings, done);
    if (env.MAGENTO_CA_FILE) {
        options.ca = readFileSync(env.MAGENTO_CA_FILE === '-' ? 0 : env.MAGENTO_CA_FILE);
        options.allowPartialTrustChain = true;
    }
    const connection = { base, options, transport: base.protocol === 'https:' ? https : http };
    assert.equal(magerun('config:env:show', 'db.connection.default.host'), env.MAGENTO_DB_HOST,
        'Magento database host does not match MAGENTO_DB_HOST for the disposable test shop.');
    const prefix = magerun('config:env:show', 'db.table_prefix');
    assert.match(prefix, /^[A-Za-z0-9_]*$/);
    assert.match(administrator, /^[A-Za-z0-9_.@-]+$/);
    const admin = await prepareBlogEditor(connection, prefix);
    let token;
    let fixturesChanged = false;

    async function adminBlogApi (endpoint, fields, method) {
        if (!token) {
            token = magerun('admin:token:create', administrator).split('\n').at(-1);
            assert.ok(/^[A-Za-z0-9_.-]+$/.test(token), 'MageRun did not return an Admin token.');
        }
        const record = await blogApi(connection, endpoint, fields, token, method);
        if (fields) fixturesChanged = true;
        return record;
    }

    async function findOrCreate (entity, fields) {
        const existing = findFixture(prefix, entity, fields);
        if (existing !== undefined) return existing;
        await adminBlogApi(entity, fields);
        const created = findFixture(prefix, entity, fields);
        assert.ok(created, 'Magefan Blog did not save demo fixture ' + fields.identifier + '.');
        return created;
    }

    async function postTags (post) {
        const { tags } = await adminBlogApi('post/' + post);
        assert.ok(Array.isArray(tags), 'Magefan Blog did not return tags for demo post ' + post + '.');
        return tags.map(Number);
    }

    async function addPostTag (post, tag) {
        const tags = await postTags(post);
        if (tags.includes(tag)) return;
        const expected = [...tags, tag];
        await adminBlogApi('post/' + post, { tags: expected }, 'PUT');
        const saved = await postTags(post);
        assert.deepEqual(new Set(saved), new Set(expected), 'Magefan Blog did not save the demo post tags.');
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
        const publishedSearch = 'pack water';
        const body = 'Check the route and ' + publishedSearch + ' before leaving home.';
        const published = await findOrCreate('post', {
            identifier: 'magelens-demo-day-hike', title: publishedTitle, store_ids: [0],
            categories: [category], is_active: 1, content: '<p>' + body + '</p>'
        });
        const unrelatedTitle = 'How to store a bicycle (MageLens demo)';
        const unrelated = await findOrCreate('post', {
            identifier: 'magelens-demo-store-a-bicycle', title: unrelatedTitle, store_ids: [0],
            categories: [], is_active: 1, content: '<p>Keep it dry.</p>'
        });
        const draftSearch = 'Unreleased trail guide';
        const draftTitle = draftSearch + ' (MageLens demo)';
        const draft = await findOrCreate('post', {
            identifier: 'magelens-demo-unreleased-trail-guide', title: draftTitle, store_ids: [0],
            categories: [category], is_active: 0, content: '<p>This draft is private.</p>'
        });
        const publicationTitle = 'How to pack a rain jacket (MageLens demo)';
        const publicationBody = 'Keep a waterproof layer within easy reach.';
        const publicationDraft = {
            identifier: 'magelens-demo-pack-a-rain-jacket', title: publicationTitle, store_ids: [0],
            categories: []
        };
        const publicationState = {
            is_active: 0, publish_time: '2020-01-15 12:00:00', content: '<p>' + publicationBody + '</p>'
        };
        const publicationFields = { ...publicationDraft, ...publicationState };
        let publication = findFixture(prefix, 'post', publicationDraft);
        if (publication === undefined) {
            publication = await findOrCreate('post', publicationFields);
        } else {
            // The editor can normalize the body and publish time on save.
            const current = await adminBlogApi('post/' + publication);
            if (Number(current.is_active) !== publicationState.is_active ||
                current.publish_time !== publicationState.publish_time || current.content !== publicationState.content) {
                await adminBlogApi('post/' + publication, publicationState, 'PUT');
            }
            assert.equal(findFixture(prefix, 'post', publicationFields), publication);
        }
        const tagTitle = 'Hiking essentials (MageLens demo)';
        const tag = await findOrCreate('tag', {
            identifier: 'magelens-demo-hiking-essentials', title: tagTitle, store_ids: [0], is_active: 1
        });
        const taggedArticleTitle = 'How to pack a first-aid kit (MageLens demo)';
        const taggedArticleBody = 'Bring bandages and blister pads for the trail.';
        const taggedArticle = await findOrCreate('post', {
            identifier: 'magelens-demo-first-aid-kit', title: taggedArticleTitle, store_ids: [0],
            categories: [], is_active: 1, content: '<p>' + taggedArticleBody + '</p>'
        });
        const unrelatedTags = await postTags(unrelated);
        assert.ok(!unrelatedTags.includes(tag), 'The unrelated demo article has the demo hiking tag.');
        for (const post of [published, draft, taggedArticle]) {
            await addPostTag(post, tag);
        }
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
        const invalidMarkupBody = 'Check the fit before heading out.';
        const invalidMarkupPost = {
            identifier: 'magelens-demo-invalid-html', title: 'HTML validation example (MageLens demo)',
            store_ids: [0], categories: []
        };
        const invalidMarkupContent = '<p id="magelens-demo-invalid-html" class="example" class="duplicate">' + invalidMarkupBody + '</p>';
        const invalidMarkupEnabled = env.SAMPLE_HTML_VALIDATION === '1';
        const invalidMarkupState = { is_active: Number(invalidMarkupEnabled) };
        const invalidMarkupFields = {
            ...invalidMarkupPost, ...invalidMarkupState,
            ...(invalidMarkupEnabled && { content: invalidMarkupContent })
        };
        let invalidMarkupId = findFixture(prefix, 'post', invalidMarkupPost);
        if (invalidMarkupId === undefined) {
            if (invalidMarkupEnabled) invalidMarkupId = await findOrCreate('post', invalidMarkupFields);
        } else {
            const current = await adminBlogApi('post/' + invalidMarkupId);
            if (invalidMarkupEnabled) {
                assert.equal(current.content, invalidMarkupContent,
                    'Restore the original duplicate-class markup before enabling the HTML validation example.');
            }
            if (Number(current.is_active) !== invalidMarkupState.is_active) {
                await adminBlogApi('post/' + invalidMarkupId, invalidMarkupState, 'PUT');
            }
            assert.equal(findFixture(prefix, 'post', invalidMarkupFields), invalidMarkupId);
        }
        const sidebarSettings = {
            'mfblog/sidebar/tag_claud/animated': '1',
            'mfblog/sidebar/tag_claud/cloud_height': '180',
            'mfblog/sidebar/rss_feed/enabled': '1'
        };
        let sidebarChanged = false;
        for (const [setting, value] of Object.entries(sidebarSettings)) {
            if (php('bin/magento', ['config:show', setting]) === value) continue;
            php('bin/magento', ['config:set', setting, value]);
            assert.equal(php('bin/magento', ['config:show', setting]), value, 'Could not prepare ' + setting + '.');
            sidebarChanged = true;
        }
        if (sidebarChanged) php('bin/magento', ['cache:clean', 'config', 'full_page']);
        else if (fixturesChanged) php('bin/magento', ['cache:clean', 'full_page']);
        // config:show prints saved overrides; these are the pinned module defaults.
        const route = php('bin/magento', ['config:show', 'mfblog/permalink/route']) || 'blog';
        const trimSlash = php('bin/magento', ['config:show', 'mfblog/permalink/redirect_to_no_slash']) || '1';
        const path = storefrontPath(base, route + (trimSlash === '1' ? '' : '/'));
        const categoryView = await blogApi(connection, 'category/view/' + category + '/' + storeId);
        const postView = await blogApi(connection, 'post/view/' + published + '/' + storeId);
        const tagView = await blogApi(connection, 'tag/view/' + tag + '/' + storeId);
        const taggedArticleView = await blogApi(connection, 'post/view/' + taggedArticle + '/' + storeId);
        const archivedPostView = await blogApi(connection, 'post/view/' + archivedPost + '/' + storeId);
        const publishedPath = storefrontPath(base, postView.post_url);
        const tagPath = storefrontPath(base, tagView.tag_url);
        const taggedArticlePath = storefrontPath(base, taggedArticleView.post_url);
        let invalidMarkup;
        if (invalidMarkupEnabled) {
            const view = await blogApi(connection, 'post/view/' + invalidMarkupId + '/' + storeId);
            const articlePath = storefrontPath(base, view.post_url);
            const response = await request(connection, new URL(articlePath, base), 'GET');
            assert.equal(response.status, 200, 'Could not open the invalid markup demo article.');
            assert.ok(response.content.includes(invalidMarkupContent),
                'The invalid markup example did not reach the storefront HTML source.');
            invalidMarkup = { title: invalidMarkupPost.title, body: invalidMarkupBody, path: articlePath };
        }
        return {
            Magefan_Blog: {
                path,
                admin,
                category: { title: categoryTitle },
                published: { title: publishedTitle, body, path: publishedPath },
                ...(invalidMarkup && { invalidMarkup }),
                unrelated: { title: unrelatedTitle },
                draft: { title: draftTitle, path: storefrontPath(base, 'blog/post/view/id/' + draft) },
                publication: { title: publicationTitle, body: publicationBody,
                    path: storefrontPath(base, 'blog/post/view/id/' + publication) },
                privateCategory: { path: storefrontPath(base, 'blog/category/view/id/' + privateCategory) },
                search: { published: publishedSearch, draft: draftSearch },
                tag: { title: tagTitle, path: tagPath },
                taggedArticle: { title: taggedArticleTitle, body: taggedArticleBody, path: taggedArticlePath },
                archive,
                warmupPaths: [path, storefrontPath(base, categoryView.category_url), publishedPath, tagPath,
                    taggedArticlePath, storefrontPath(base, archivedPostView.post_url),
                    ...(invalidMarkup ? [invalidMarkup.path] : [])]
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
    const contents = JSON.stringify(fixtures) + '\n';
    if (!process.argv.includes('--write')) {
        process.stdout.write(contents);
        return;
    }
    const { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } = require('node:fs');
    const output = path.resolve(env.SAMPLE_FIXTURES_FILE || 'coverage/project-fixtures.json');
    mkdirSync(path.dirname(output), { recursive: true });
    const staging = mkdtempSync(path.join(path.dirname(output), '.fixtures-'));
    const file = path.join(staging, 'fixtures.json');
    try {
        writeFileSync(file, contents, { mode: 0o600 });
        renameSync(file, output);
    } finally {
        rmSync(staging, { recursive: true, force: true });
    }
}).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
