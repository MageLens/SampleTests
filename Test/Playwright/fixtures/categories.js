// Copyright (c)  MageLens

const { publishedPost, unrelatedPost, draftPost } = require('./posts');

async function categories (records) {
    const published = await publishedPost(records);
    const unrelated = await unrelatedPost(records);
    const draft = await draftPost(records);
    const title = 'Trail guides (MageLens demo)';
    const id = await records.findOrCreate('category', {
        url_key: 'magelens-demo-trail-guides', title, store_ids: [0],
        is_active: 1
    });
    for (const post of [published, draft]) await records.addLink(post.id, 'category_ids', id);
    const category = records.view('category', id, { title });

    const privateId = await records.findOrCreate('category', {
        url_key: 'magelens-demo-editorial-planning', title: 'Editorial planning (MageLens demo)',
        store_ids: [0], is_active: 0
    });
    const privateCategory = { path: records.path('blog/category/view/id/' + privateId) };
    return { published, unrelated, draft, category, privateCategory };
}

module.exports = { categories };
