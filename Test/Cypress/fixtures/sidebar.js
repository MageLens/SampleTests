// Copyright (c)  MageLens

const assert = require('node:assert/strict');

function sidebarSettings (journey) {
    switch (journey) {
    case 'search':
    case 'emptySearch':
        return { 'mfblog/sidebar/search/enabled': '1' };
    case 'category':
        return { 'mfblog/sidebar/categories/enabled': '1' };
    case 'archive':
        return {
            'mfblog/sidebar/archive/enabled': '1',
            'mfblog/sidebar/archive/group_by': 'month_year',
            'mfblog/sidebar/archive/format_date': 'F Y'
        };
    case 'tagCloud':
        return {
            'mfblog/sidebar/tag_claud/enabled': '1',
            'mfblog/sidebar/tag_claud/animated': '1',
            'mfblog/sidebar/tag_claud/cloud_height': '180'
        };
    case 'feed':
        return { 'mfblog/sidebar/rss_feed/enabled': '1' };
    default:
        return {};
    }
}

function configureSidebar (settings, php) {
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

module.exports = { sidebarSettings, configureSidebar };
