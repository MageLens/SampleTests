// Copyright (c)  MageLens

const { expect } = require('@playwright/test');
const list = page => page.getByRole('region', { name: 'Reading list' });
const savedArticle = (page, article) => list(page).getByRole('link', { name: article.title, exact: true });

async function seeEmptyReadingList (page) {
    const status = list(page).getByRole('status');
    await expect(status).toBeVisible();
    await expect(status).toHaveText('Your reading list is empty.');
    await expect(list(page).getByRole('link')).toHaveCount(0);
}

async function saveArticle (page) {
    await list(page).getByRole('button', { name: 'Save article' }).click();
}

async function seeSavedArticle (page, article) {
    await expect(savedArticle(page, article)).toBeVisible();
}

async function openSavedArticle (page, article) {
    await savedArticle(page, article).click();
}

async function removeSavedArticle (page, article) {
    const entry = list(page).getByRole('listitem').filter({ hasText: article.title });
    await entry.getByRole('button', { name: 'Remove article' }).click();
}

module.exports = { seeEmptyReadingList, saveArticle, seeSavedArticle, openSavedArticle, removeSavedArticle };
