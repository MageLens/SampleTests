// Copyright (c)  MageLens

const assert = require('node:assert/strict');

const search = { published: 'pack water', draft: 'Unreleased trail guide' };

async function publishedPost (records) {
    const title = 'How to plan a day hike (MageLens demo)';
    const body = 'Check the route and ' + search.published + ' before leaving home.';
    const id = await records.findOrCreate('post', {
        identifier: 'magelens-demo-day-hike', title, store_ids: [0],
        is_active: 1, content: '<p>' + body + '</p>'
    });
    return records.view('post', id, { id, title, body });
}

async function unrelatedPost (records) {
    const title = 'How to store a bicycle (MageLens demo)';
    const id = await records.findOrCreate('post', {
        identifier: 'magelens-demo-store-a-bicycle', title, store_ids: [0],
        categories: [], is_active: 1, content: '<p>Keep it dry.</p>'
    });
    return { id, title };
}

async function draftPost (records) {
    const title = search.draft + ' (MageLens demo)';
    const id = await records.findOrCreate('post', {
        identifier: 'magelens-demo-unreleased-trail-guide', title, store_ids: [0],
        is_active: 0, content: '<p>This draft is private.</p>'
    });
    return { id, title, path: records.path('blog/post/view/id/' + id) };
}

async function publicationDraft (records) {
    const title = 'How to pack a rain jacket (MageLens demo)';
    const body = 'Keep a waterproof layer within easy reach.';
    // The editor can normalize the body and publish time on save.
    const id = await records.restorePost({
        identifier: 'magelens-demo-pack-a-rain-jacket', title, store_ids: [0], categories: []
    }, {
        is_active: 0, publish_time: '2020-01-15 12:00:00', content: '<p>' + body + '</p>'
    });
    return { title, body, path: records.path('blog/post/view/id/' + id) };
}

const invalidMarkupBody = 'Check the fit before heading out.';
const invalidMarkupContent = '<p id="magelens-demo-invalid-html" class="example" class="duplicate">' +
    invalidMarkupBody + '</p>';

async function invalidMarkupPost (records) {
    const title = 'HTML validation example (MageLens demo)';
    const id = await records.restorePost({
        identifier: 'magelens-demo-invalid-html', title, store_ids: [0], categories: [], content: invalidMarkupContent
    }, { is_active: 1 });
    return records.view('post', id, { title, body: invalidMarkupBody });
}

async function verifyInvalidMarkup (client, article) {
    const response = await client.send(new URL(article.path, client.base), 'GET');
    assert.equal(response.status, 200, 'Could not open the invalid markup article.');
    assert.ok(response.content.includes(invalidMarkupContent),
        'The invalid markup example did not reach the storefront HTML source.');
}

module.exports = {
    search, publishedPost, unrelatedPost, draftPost, publicationDraft, invalidMarkupPost, verifyInvalidMarkup
};
