// Copyright (c)  MageLens

const assert = require('node:assert/strict');

function storeSettings () {
    return { 'mageos_blog/general/enabled': '1' };
}

function configureSettings (settings, php) {
    let changed = false;
    for (const [path, value] of Object.entries(settings)) {
        const read = () => php('bin/magento', ['config:show', path]);
        if (read() === value) continue;
        php('bin/magento', ['config:set', path, value]);
        assert.equal(read(), value, 'Could not prepare ' + path + '.');
        changed = true;
    }
    return changed;
}

module.exports = { storeSettings, configureSettings };
