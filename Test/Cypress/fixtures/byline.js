// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const setting = 'mageos_blog/general/show_author';

// The two page visits can run in different processes from fixture setup and cleanup.
// Keep only the identity of the row we created, never a copy of the shop configuration.
function bylineSettings ({ root, prefix, readValue, query, php }) {
    const receipt = path.join(root, 'var', 'sample-tests-show-author.json');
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
        php('bin/magento', ['config:set', '--scope=stores', '--scope-code=' + view.code, setting, '0']);
        const id = readValue('(SELECT COALESCE(MAX(config_id), 0) FROM ' + config + ' WHERE ' + disabledRow(view.id) + ')');
        assert.ok(Number.isSafeInteger(id) && id > 0, 'Show Author was not disabled for the default store view.');
        fs.writeFileSync(receipt, JSON.stringify({ store: view.id, id }), { flag: 'wx', mode: 0o600 });
        clean();
        return true;
    }

    function restore () {
        if (!fs.existsSync(receipt)) return false;
        const { store, id } = JSON.parse(fs.readFileSync(receipt, 'utf8'));
        assert.ok(store === defaultView().id && Number.isSafeInteger(id) && id > 0, 'Invalid Show Author fixture receipt.');
        query('DELETE FROM ' + config + ' WHERE config_id = ' + id + ' AND ' + disabledRow(store));
        inheritedView();
        clean();
        fs.unlinkSync(receipt);
        return true;
    }

    return { inheritedView, hide, restore };
}

module.exports = { bylineSettings };
