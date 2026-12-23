// Copyright (c)  MageLens

const { blogRecords } = require('./records');
const { articleWithAuthor, authorArticles } = require('./authors');
const { categories } = require('./categories');
const { tagListing } = require('./tags');
const {
    search, publishedPost, unrelatedPost, draftPost, publicationDraft, invalidMarkupPost, verifyInvalidMarkup
} = require('./posts');

const journeys = {
    article: async records => ({ published: await publishedPost(records) }),
    htmlAudit: async records => ({ invalidMarkup: await invalidMarkupPost(records) }),
    category: categories,
    search: async records => ({
        published: await publishedPost(records), unrelated: await unrelatedPost(records), search
    }),
    emptySearch: async records => ({ draft: await draftPost(records), search }),
    tag: tagListing,
    author: authorArticles,
    byline: articleWithAuthor,
    feed: async records => ({ published: await publishedPost(records), draft: await draftPost(records) }),
    editor: async (records, client) => ({ admin: await client.editor(), draft: await draftPost(records) }),
    publication: async (records, client) => ({ admin: await client.editor(), publication: await publicationDraft(records) })
};

async function prepareJourney (journey, client) {
    if (!Object.hasOwn(journeys, journey)) throw new Error('Unknown Blog journey: ' + journey);
    const records = blogRecords(client);
    const blog = await journeys[journey](records, client);
    blog.path = await records.resolvePaths();
    if (blog.invalidMarkup) await verifyInvalidMarkup(client, blog.invalidMarkup);
    return blog;
}

module.exports = { prepareJourney };
