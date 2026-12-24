// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const setting = 'mageos_blog/general/show_author';

function receiptPath (root) {
    return path.join(root, 'var', 'sample-tests-show-author.json');
}

function hasBylineReceipt (root) {
    return !!fs.statSync(receiptPath(root), { throwIfNoEntry: false });
}

// The two page visits can run in different processes from fixture setup and cleanup.
// Keep only the identity of the row we created, never a copy of the shop configuration.
function bylineSettings ({ root, prefix, readValue, query, php }) {
    const receipt = receiptPath(root);
    const config = prefix + 'core_config_data';
    const clean = () => php('bin/magento', ['cache:clean', 'config', 'full_page']);

    function defaultView () {
        const [view] = readValue(
            "(SELECT COALESCE(JSON_ARRAYAGG(JSON_OBJECT('id', s.store_id, 'code', s.code, 'website', w.website_id)), JSON_ARRAY()) " +
            'FROM ' + prefix + 'store_website w JOIN ' + prefix + 'store_group g ON g.group_id = w.default_group_id ' +
            'JOIN ' + prefix + 'store s ON s.store_id = g.default_store_id WHERE w.is_default = 1 AND s.is_active = 1)'
        );
        assert.ok(view && Number.isSafeInteger(view.id) && view.id > 0 && Number.isSafeInteger(view.website),
            'Expected an active default store view.');
        return view;
    }

    function inheritedView () {
        const view = defaultView();
        const count = readValue("(SELECT COUNT(*) FROM " + config + " WHERE path = '" + setting + "' AND " +
            "(scope = 'default' OR (scope = 'websites' AND scope_id = " + view.website + ") OR " +
            "(scope = 'stores' AND scope_id = " + view.id + ')))');
        assert.ok(count === 0, 'Show Author must inherit the Blog default. Use a disposable store without overrides.');
        return view;
    }

    function disabledRow (store) {
        return "scope = 'stores' AND scope_id = " + store + " AND path = '" + setting + "' AND value = '0'";
    }

    function hide () {
        const view = inheritedView();
        // config:set may commit even if the command or the following lookup fails.
        // On this disposable shop the view inherits, so only a new row can be ours.
        const before = readValue('(SELECT COALESCE(MAX(config_id), 0) FROM ' + config + ')');
        assert.ok(Number.isSafeInteger(before) && before >= 0, 'Invalid configuration row ID.');
        const options = { flag: 'wx', mode: 0o600 };
        fs.writeFileSync(receipt, JSON.stringify({ store: view.id, before }), options);
        php('bin/magento', ['config:set', '--scope=stores', '--scope-code=' + view.code, setting, '0']);
        const id = readValue('(SELECT COALESCE(MAX(config_id), 0) FROM ' + config + ' WHERE ' + disabledRow(view.id) + ')');
        assert.ok(Number.isSafeInteger(id) && id > before, 'Show Author was not disabled for the default store view.');
        // Replace the pending receipt atomically so an interruption always leaves recovery data.
        const next = receipt + '.next';
        fs.writeFileSync(next, JSON.stringify({ store: view.id, id }), options);
        fs.renameSync(next, receipt);
        clean();
        return true;
    }

    function restore () {
        if (!hasBylineReceipt(root)) return false;
        const { store, id, before } = JSON.parse(fs.readFileSync(receipt, 'utf8'));
        const pending = id === undefined;
        const valid = pending ? Number.isSafeInteger(before) && before >= 0 : Number.isSafeInteger(id) && id > 0;
        assert.ok(store === defaultView().id && valid, 'Invalid Show Author fixture receipt.');
        const match = pending ? '> ' + before : '= ' + id;
        query('DELETE FROM ' + config + ' WHERE config_id ' + match + ' AND ' + disabledRow(store));
        inheritedView();
        clean();
        fs.rmSync(receipt + '.next', { force: true });
        fs.unlinkSync(receipt);
        return true;
    }

    return { inheritedView, hide, restore };
}

module.exports = { bylineSettings, hasBylineReceipt };
