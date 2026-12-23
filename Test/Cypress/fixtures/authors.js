// Copyright (c)  MageLens

const { unrelatedPost } = require('./posts');

async function articleWithAuthor (records) {
    const name = 'Trail Writer (MageLens demo)';
    const authorId = await records.findOrCreate('author', {
        slug: 'magelens-demo-trail-writer', name, is_active: true
    });
    const author = records.view('author', authorId, { name });
    const title = 'How to read a trail map (MageLens demo)';
    const body = 'Match the contour lines to the hills ahead.';
    const id = await records.findOrCreate('post', {
        url_key: 'magelens-demo-read-a-trail-map', title, store_ids: [0],
        category_ids: [], status: 2, author_id: authorId, content: '<p>' + body + '</p>'
    });
    const published = records.view('post', id, { id, title, body });
    return { author, published };
}

async function authorArticles (records) {
    return { ...await articleWithAuthor(records), unrelated: await unrelatedPost(records) };
}

module.exports = { articleWithAuthor, authorArticles };
