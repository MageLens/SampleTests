// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { storefrontPath } = require('./records');

function fixtureKey (definition) {
    const json = JSON.stringify(definition, (_, value) => value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value);
    return 'ml-' + createHash('sha256').update(json).digest('hex').slice(0, 20);
}

function check (key, actual, expected) {
    for (const [field, value] of Object.entries(expected)) {
        assert.deepEqual(actual[field], value, key + ' differs in ' + field +
            ': expected ' + JSON.stringify(value) + ', got ' + JSON.stringify(actual[field]));
    }
}

function shopApi (client) {
    return async (path, body, allowMissing = false) => {
        const headers = { Authorization: 'Bearer ' + client.token(), 'Content-Type': 'application/json' };
        const { status, content } = await client.send(new URL('rest/V1/' + path, client.base),
            body ? 'POST' : 'GET', headers, body && JSON.stringify(body));
        if (allowMissing && status === 404) return null;
        assert.equal(status, 200, 'Could not prepare ' + path.split('?')[0] + ' (HTTP ' + status + ')');
        return JSON.parse(content);
    };
}

function search (field, value) {
    const filter = 'searchCriteria[filter_groups][0][filters][0]';
    return '?' + filter + '[field]=' + field + '&' + filter + '[value]=' + encodeURIComponent(value);
}

async function prepareCategory (api, root) {
    const fields = { parent_id: root, is_active: true, include_in_menu: false };
    const key = fixtureKey({ ...fields, name: 'Trail gear' });
    const name = 'Trail gear ' + key;
    const { items } = await api('categories/list' + search('name', name));
    assert.ok(items.length <= 1, 'Duplicate category ' + name);
    const category = items[0] || await api('categories', { category: { name, ...fields,
        custom_attributes: [{ attribute_code: 'url_key', value: key }] } });
    const saved = await api('categories/' + category.id);
    check(name, saved, { ...fields, name });
    check(name, { url_key: saved.custom_attributes.find(a => a.attribute_code === 'url_key')?.value }, { url_key: key });
    return { id: saved.id, name };
}

async function prepareProduct (api, category, website, name, price) {
    const definition = { name, price, type_id: 'simple', status: 1, visibility: 4, weight: 1,
        attribute_set_id: 4, websites: [website], categories: [category.id], qty: 12, inStock: true };
    const sku = fixtureKey(definition);
    const { websites, categories, qty, inStock, ...fields } = definition;
    const endpoint = 'products/' + sku;
    let saved = await api(endpoint, null, true);
    if (!saved) {
        await api('products', { product: { ...fields, sku,
            custom_attributes: [{ attribute_code: 'url_key', value: sku }],
            extension_attributes: {
                website_ids: websites, category_links: [{ category_id: String(category.id), position: 0 }],
                stock_item: { qty, is_in_stock: inStock }
            } } });
        saved = await api(endpoint);
    }
    const attributes = saved.extension_attributes;
    check(name + ' (' + sku + ')', { ...saved, websites: attributes.website_ids,
        categories: attributes.category_links.map(link => Number(link.category_id)),
        qty: attributes.stock_item.qty, inStock: attributes.stock_item.is_in_stock }, { ...definition, sku });
    return { id: saved.id, sku, name };
}

function shopperPassword (key) {
    const file = join(process.env.MAGENTO_ROOT, 'var', key + '.password');
    try {
        writeFileSync(file, randomBytes(18).toString('hex') + 'Aa1!', { mode: 0o600, flag: 'wx' });
    } catch (error) {
        if (error.code !== 'EEXIST') throw error;
    }
    return readFileSync(file, 'utf8');
}

async function prepareShopper (api, client, website) {
    const fields = { firstname: 'Sky', lastname: 'Walker', website_id: website };
    const key = fixtureKey({ ...fields, wishlist: [], mutable: true });
    const email = key + '@example.test';
    const password = shopperPassword(key);
    const { items } = await api('customers/search' + search('email', email));
    assert.ok(items.length <= 1, 'Duplicate shopper ' + email);
    const account = items[0] || await api('customers', { customer: { ...fields, email }, password });
    check(email, await api('customers/' + account.id), { ...fields, email });

    async function graphql (query, variables, token) {
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = 'Bearer ' + token;
        const response = await client.send(new URL('graphql', client.base), 'POST', headers, JSON.stringify({ query, variables }));
        const { data, errors } = JSON.parse(response.content);
        assert.ok(response.status === 200 && data && !errors, 'Could not prepare wish list for ' + email);
        return data;
    }
    const { generateCustomerToken } = await graphql(
        'mutation($email:String!, $password:String!) { generateCustomerToken(email:$email,password:$password) { token } }',
        { email, password });
    const authenticated = query => graphql(query, {}, generateCustomerToken.token);
    const read = async () => (await authenticated('{customer {wishlists {id items_count items_v2 {items {id}}}}}')).customer.wishlists;
    try {
        for (const list of await read()) {
            if (!list.items_count) continue;
            const ids = list.items_v2.items.map(item => String(item.id));
            await graphql('mutation($id:ID!, $items:[ID!]!) {removeProductsFromWishlist(wishlistId:$id, wishlistItemsIds:$items) {user_errors {code}}}',
                { id: list.id, items: ids }, generateCustomerToken.token);
        }
        assert.ok((await read()).every(list => list.items_count === 0), 'Could not empty wish list for ' + email);
    } finally {
        await authenticated('mutation { revokeCustomerToken { result } }');
    }
    return { email, password, path: storefrontPath(client.base, 'customer/account/login/') };
}

async function prepareShopping (journey, client, { php, readValue, prefix }) {
    const api = shopApi(client);
    const [group] = (await api('store/storeGroups')).filter(item => item.default_store_id === 1);
    assert.ok(group, 'Expected the default storefront for the disposable shop.');
    const category = await prepareCategory(api, group.root_category_id);
    const jacket = await prepareProduct(api, category, group.website_id, 'Summit Trail Jacket', 80);
    const backpack = await prepareProduct(api, category, group.website_id, 'Ridge Trail Backpack', 45);
    php('bin/magento', ['indexer:reindex', 'catalog_category_product', 'catalog_product_category',
        'cataloginventory_stock', 'catalog_product_price', 'catalogsearch_fulltext']);
    php('bin/magento', ['cache:clean', 'full_page']);
    assert.ok(Number.isSafeInteger(category.id));
    const path = readValue("(SELECT JSON_QUOTE(request_path) FROM " + prefix + "url_rewrite WHERE entity_type='category' " +
        'AND entity_id=' + category.id + ' AND store_id=1 AND redirect_type=0 AND is_autogenerated=1 LIMIT 1)');
    assert.ok(path, 'Missing category URL for ' + category.name);
    category.path = storefrontPath(client.base, path);
    const shopping = { category, jacket, backpack };
    if (journey === 'wishlist') shopping.shopper = await prepareShopper(api, client, group.website_id);
    return shopping;
}

module.exports = { prepareShopping, fixtureKey, prepareProduct, prepareShopper };
