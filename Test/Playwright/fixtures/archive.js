// Copyright (c)  MageLens

async function archiveFixtures (records) {
    const archive = {
        month: 'April 2016',
        published: {
            title: 'How to clean hiking boots (MageLens demo)',
            body: 'Brush off dry mud before rinsing the soles.'
        },
        otherMonth: { title: 'How to store a trail map (MageLens demo)' },
        draft: { title: 'Unreleased boot fitting guide (MageLens demo)' }
    };
    const archivedPost = await records.findOrCreate('post', {
        url_key: 'magelens-demo-clean-hiking-boots', title: archive.published.title,
        store_ids: [0], category_ids: [], status: 2, publish_date: '2016-04-15 12:00:00',
        content: '<p>' + archive.published.body + '</p>'
    });
    await records.findOrCreate('post', {
        url_key: 'magelens-demo-store-a-trail-map', title: archive.otherMonth.title,
        store_ids: [0], category_ids: [], status: 2, publish_date: '2016-05-15 12:00:00',
        content: '<p>Keep it folded in a waterproof pouch.</p>'
    });
    await records.findOrCreate('post', {
        url_key: 'magelens-demo-unreleased-boot-fitting-guide', title: archive.draft.title,
        store_ids: [0], category_ids: [], status: 0, publish_date: '2016-04-16 12:00:00',
        content: '<p>This fitting guide is still being edited.</p>'
    });
    records.view('post', archivedPost, archive.published);
    return { archive };
}

module.exports = { archiveFixtures };
