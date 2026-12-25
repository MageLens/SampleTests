// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

test('both standalone projects prepare the same shopping data', () => {
    const source = runner => fs.readFileSync(path.join(__dirname, '../Test', runner, 'fixtures/shopping.js'));
    assert.deepEqual(source('Cypress'), source('Playwright'));
});

const { fixtureKey, prepareProduct, prepareShopper } = require('../Test/Cypress/fixtures/shopping');

test('fixture keys preserve nested values and list order regardless of object key order', () => {
    const key = fixtureKey({ qty: 12, stock: { sites: [2, 1], active: true } });
    assert.equal(key, fixtureKey({ stock: { active: true, sites: [2, 1] }, qty: 12 }));
    assert.notEqual(key, fixtureKey({ stock: { active: true, sites: [1, 2] }, qty: 12 }));
    assert.notEqual(key, fixtureKey({ stock: { active: false, sites: [2, 1] }, qty: 12 }));
});

test('both journeys verify stock and relationships before reusing a product', async () => {
    let saved;
    let creates = 0;
    const prepare = () => prepareProduct(async (endpoint, body) => {
        if (endpoint === 'products') {
            creates++;
            saved = { ...body.product, id: 21 };
        } else if (saved) assert.equal(endpoint, 'products/' + saved.sku);
        return saved;
    }, { id: 5 }, 1, 'Jacket', 80);
    const jacket = await prepare();
    saved.price = 15;
    await assert.rejects(prepare, /Jacket .* differs in price: expected 80, got 15/);
    saved.price = 80;
    saved.extension_attributes.website_ids = [2];
    await assert.rejects(prepare, /websites/);
    saved.extension_attributes.website_ids = [1];
    saved.extension_attributes.category_links[0].category_id = '4';
    await assert.rejects(prepare, /categories/);
    saved.extension_attributes.category_links[0].category_id = '5';
    saved.extension_attributes.stock_item.is_in_stock = false;
    await assert.rejects(prepare, /inStock/);
    saved.extension_attributes.stock_item.is_in_stock = true;
    assert.deepEqual(await prepare(), jacket);
    assert.equal(creates, 1);
});

test('a returning shopper starts with a verified empty wish list, including after an interruption', async t => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wishlist-'));
    const previous = process.env.MAGENTO_ROOT;
    t.after(() => {
        if (previous === undefined) delete process.env.MAGENTO_ROOT;
        else process.env.MAGENTO_ROOT = previous;
        fs.rmSync(root, { recursive: true, force: true });
    });
    fs.mkdirSync(path.join(root, 'var'));
    process.env.MAGENTO_ROOT = root;
    let account;
    let reset = true;
    let items = [];
    let revoked = 0;
    async function api (path, body) {
        if (path.startsWith('customers/search?')) return { items: account ? [account] : [] };
        if (body) account = { ...body.customer, id: 17 };
        return account;
    }
    const client = {
        base: new URL('https://shop.test/'),
        send (url, method, headers, body) {
            assert.equal(url.pathname, '/graphql');
            const { query, variables } = JSON.parse(body);
            const ok = data => ({ status: 200, content: JSON.stringify({ data }) });
            if (query.includes('generateCustomerToken')) return ok({ generateCustomerToken: { token: 'test' } });
            assert.equal(headers.Authorization, 'Bearer test');
            if (query.includes('removeProductsFromWishlist')) {
                assert.deepEqual(variables, { id: '7', items: ['12'] });
                if (reset) items = [];
                return ok({ removeProductsFromWishlist: { user_errors: [] } });
            }
            if (query.includes('revokeCustomerToken')) {
                revoked++;
                return ok({ revokeCustomerToken: { result: true } });
            }
            return ok({ customer: { wishlists: [{ id: '7', items_count: items.length, items_v2: { items } }] } });
        }
    };
    const prepare = () => prepareShopper(api, client, 1);
    const shopper = await prepare();
    items = [{ id: '12' }];
    reset = false;
    await assert.rejects(prepare, /empty wish list/);
    reset = true;
    assert.deepEqual(await prepare(), shopper);
    assert.deepEqual(items, []);
    assert.equal(revoked, 3);
});
