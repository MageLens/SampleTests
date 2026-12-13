// Copyright (c)  MageLens

const assert = require('node:assert/strict');
const { publishedPost, unrelatedPost, draftPost } = require('./posts');

async function taggedPost (records) {
    const published = await publishedPost(records);
    const title = 'Hiking essentials (MageLens demo)';
    const id = await records.findOrCreate('tag', {
        identifier: 'magelens-demo-hiking-essentials', title, store_ids: [0], is_active: 1
    });
    await records.addLink(published.id, 'tags', id);
    return { published, tag: records.view('tag', id, { id, title }) };
}

async function tagListing (records) {
    const { published, tag } = await taggedPost(records);
    const unrelated = await unrelatedPost(records);
    const draft = await draftPost(records);
    const title = 'How to pack a first-aid kit (MageLens demo)';
    const body = 'Bring bandages and blister pads for the trail.';
    const id = await records.findOrCreate('post', {
        identifier: 'magelens-demo-first-aid-kit', title, store_ids: [0],
        categories: [], is_active: 1, content: '<p>' + body + '</p>'
    });
    const tags = await records.links(unrelated.id, 'tags');
    assert.ok(!tags.includes(tag.id), 'Expected the unrelated article to exclude the hiking tag.');
    for (const post of [draft.id, id]) await records.addLink(post, 'tags', tag.id);
    const taggedArticle = records.view('post', id, { title, body });
    return { published, tag, unrelated, draft, taggedArticle };
}

module.exports = { taggedPost, tagListing };
