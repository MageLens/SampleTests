// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { lookup } = require('node:dns');
const { readFileSync } = require('node:fs');
const http = require('node:http');
const https = require('node:https');

const { prepareJourney, suiteSidebarSettings } = require('./fixtures/journeys');
const { storefrontPath } = require('./fixtures/records');
const { configureSidebar } = require('./fixtures/sidebar');

const env = process.env;
const administrator = env.MAGENTO_ADMIN_USER;
const blogEditor = {
    username: 'magelens_sample_blog_editor',
    password: env.MAGENTO_EDITOR_PASSWORD,
    email: 'magelens-blog-editor@example.test'
};

function php (script, args) {
    const result = spawnSync(env.MAGENTO_PHP || 'php', [script, '--no-ansi', '--no-interaction', ...args], {
        cwd: env.MAGENTO_ROOT, encoding: 'utf8'
    });
    // Keep CLI diagnostics out of errors because this process also creates an Admin token.
    const command = script + ' ' + args[0];
    if (result.error) throw new Error('Cannot run ' + command + '. Check MAGENTO_PHP and MAGENTO_ROOT.');
    assert.equal(result.status, 0, command + ' failed.');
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
    assert.ok(records.length <= 1, 'Multiple records use Blog URL key ' + fields.identifier + '.');
    if (!records.length) return undefined;
    assert.equal(Number(records[0].matches), 1, 'Existing record differs from Blog fixture ' + fields.identifier + '.');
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
    assert.ok(password, 'Set MAGENTO_EDITOR_PASSWORD for the Blog editor fixture.');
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
        'The Blog Admin fixture must belong to the test editor and be active.');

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

function verifyShop () {
    assert.ok(env.MAGENTO_BASE_URL && env.MAGENTO_ROOT && env.MAGENTO_DB_HOST && administrator,
        'Set MAGENTO_BASE_URL, MAGENTO_ROOT, MAGENTO_DB_HOST and MAGENTO_ADMIN_USER for the disposable test shop.');
    const base = new URL(env.MAGENTO_BASE_URL);
    assert.ok(['http:', 'https:'].includes(base.protocol) && !base.username && !base.password &&
        !base.search && !base.hash, 'MAGENTO_BASE_URL must be an HTTP(S) storefront URL without credentials.');
    if (!base.pathname.endsWith('/')) base.pathname += '/';
    assert.equal(magerun('config:env:show', 'db.connection.default.host'), env.MAGENTO_DB_HOST,
        'Magento database host does not match MAGENTO_DB_HOST for the disposable test shop.');
    const scope = base.protocol === 'https:' ? 'secure' : 'unsecure';
    const configured = php('bin/magento', ['config:show', 'web/' + scope + '/base_url']);
    assert.ok(configured && new URL(configured).href === base.href,
        'Magento storefront URL does not match MAGENTO_BASE_URL for the disposable test shop.');
    const prefix = magerun('config:env:show', 'db.table_prefix');
    assert.match(prefix, /^[A-Za-z0-9_]*$/);
    assert.match(administrator, /^[A-Za-z0-9_.@-]+$/);
    return { base, prefix };
}

let stdinCa;

function connect (base) {
    const options = {};
    if (env.MAGENTO_HTTP_HOST) options.lookup = (_host, settings, done) => lookup(env.MAGENTO_HTTP_HOST, settings, done);
    if (env.MAGENTO_CA_FILE) {
        // stdin is a single stream shared by every journey in this process.
        options.ca = env.MAGENTO_CA_FILE === '-' ? (stdinCa ??= readFileSync(0)) : readFileSync(env.MAGENTO_CA_FILE);
        options.allowPartialTrustChain = true;
    }
    return { base, options, transport: base.protocol === 'https:' ? https : http };
}

function applySidebar (settings) {
    const changed = configureSidebar(settings, php);
    if (changed) php('bin/magento', ['cache:clean', 'config', 'full_page']);
    return changed;
}

// Callers that need a stable store configuration can apply all widget settings
// before the suite. Records and editor accounts still belong to each journey.
function configureStore () {
    verifyShop();
    return applySidebar(suiteSidebarSettings());
}

async function prepare (journey) {
    const { base, prefix } = verifyShop();
    const connection = connect(base);
    let token;

    function adminToken () {
        if (!token) {
            token = magerun('admin:token:create', administrator).split('\n').at(-1);
            assert.ok(/^[A-Za-z0-9_.-]+$/.test(token), 'MageRun did not return an Admin token.');
        }
        return token;
    }

    function configure (sidebarSettings, fixturesChanged, hasViews) {
        const sidebarChanged = applySidebar(sidebarSettings);
        if (fixturesChanged && !sidebarChanged) php('bin/magento', ['cache:clean', 'full_page']);
        // config:show prints saved overrides; these are the pinned module defaults.
        const route = php('bin/magento', ['config:show', 'mfblog/permalink/route']) || 'blog';
        const trimSlash = php('bin/magento', ['config:show', 'mfblog/permalink/redirect_to_no_slash']) || '1';
        const storeId = hasViews && readValue('(SELECT group_info.default_store_id FROM ' + prefix +
            'store_website website JOIN ' + prefix + 'store_group group_info ON group_info.group_id = ' +
            'website.default_group_id WHERE website.is_default = 1)');
        return { route, trimSlash, storeId };
    }

    try {
        return await prepareJourney(journey, {
            base,
            send: (...args) => request(connection, ...args),
            token: adminToken,
            editor: () => prepareBlogEditor(connection, prefix),
            find: (entity, fields) => findFixture(prefix, entity, fields),
            configure
        });
    } finally {
        if (token) {
            const digest = createHash('sha256').update(token).digest('hex');
            query('UPDATE ' + prefix + "oauth_token SET revoked = 1 WHERE SHA2(token, 256) = '" + digest + "'");
        }
    }
}

module.exports = { prepare, configureStore };
