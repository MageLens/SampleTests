<!-- Copyright (c)  MageLens -->

# MageLens Sample Tests

`./install.sh --demo` in [MageLens](https://github.com/MageLens/MageLens) installs [Magefan Blog](https://github.com/magefan/module-blog) and these tests.

Both Cypress and Playwright run the same five journeys on Luma and Hyvä CSP.

1. A reader opens a published article from the blog and sees its heading and body.
2. A reader opens a category and sees its published article. The category excludes an unrelated article and a draft. Direct links to the draft and an unpublished category return the reader to the blog.
3. A reader searches for a phrase in an article's body. The results link to the matching article and exclude an unrelated published article.
4. A reader searches for a phrase that appears only in a draft and sees the empty results message.
5. A reader follows an article's tag to discover a second published article. The tag listing excludes an untagged article and a draft with the same tag.

The specs describe the journeys. Runner-specific support files own locators and assertions.

## Run with native runners

Use a disposable Magento or Mage-OS installation with Magefan Blog enabled, PHP and n98-magerun2. Set the connection details and the path to Chrome for Testing.

```sh
export MAGENTO_BASE_URL=https://shop.test
export MAGENTO_ROOT=/path/to/magento
export MAGENTO_DB_HOST=localhost
export MAGENTO_ADMIN_USER=application
export CHROME_FOR_TESTING=/path/to/chrome
```

Run Playwright from its project:

```sh
cd Test/Playwright
npm ci
npm run fixtures
npm test
```

Or run Cypress from its project:

```sh
cd Test/Cypress
npm ci
npm run fixtures
npm test -- --browser "$CHROME_FOR_TESTING"
```

Use the database host configured in the disposable shop and an Admin account authorized to read and save blog posts, save categories, and create tags. Set `MAGENTO_MAGERUN` if the PHAR is outside `bin/n98-magerun2.phar`. Set `MAGENTO_PHP` to select a PHP executable and `MAGENTO_CA_FILE` to trust a local CA for the setup requests. Set `MAGENTO_HTTP_HOST` if the seeder needs a local address override for the storefront hostname. `SAMPLE_IGNORE_HTTPS_ERRORS=1` allows Playwright to visit a self-signed local storefront. Both suites read `coverage/project-fixtures.json` by default. Override the location with `SAMPLE_FIXTURES_FILE`.

## Collect coverage with MageLens

MageLens installs the selected variant and attaches its collectors. See its [browser fixture setup instructions](https://github.com/MageLens/MageLens/blob/main/compose/docs/coverage.md#prepare-browser-fixtures) for running that variant’s seeder against a MageLens shop before coverage.

Follow the [contributor instructions](AGENTS.md) when changing fixture setup.
