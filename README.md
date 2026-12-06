<!-- Copyright (c)  MageLens -->

# MageLens Sample Tests

`./install.sh --demo` in [MageLens](https://github.com/MageLens/MageLens) installs [Magefan Blog](https://github.com/magefan/module-blog) and these tests.

Both Cypress and Playwright run the same eight storefront journeys on Luma and Hyvä CSP.

1. A reader opens a published article from the blog and sees its heading and body.
2. A reader opens a category and sees its published article. The category excludes an unrelated article and a draft. Direct links to the draft and an unpublished category return the reader to the blog.
3. A reader searches for a phrase in an article's body. The results link to the matching article and exclude an unrelated published article.
4. A reader searches for a phrase that appears only in a draft and sees the empty results message.
5. A reader follows an article's tag to discover a second published article. The tag listing excludes an untagged article and a draft with the same tag.
6. A reader opens a monthly archive and reads an article published that month. The listing excludes a draft from the same month and a published article from a different month.
7. The animated tag cloud draws on the blog sidebar and includes the seeded topic's link.
8. The RSS feed linked from the blog sidebar includes the published article's storefront URL and excludes the draft.

The specs describe the journeys. Each runner keeps locators and assertions in its own `helpers/blog/` directory, with modules for the home page, article listings, articles, categories, search, tags, archives, and the RSS feed.

The optional Blog Admin spec follows an editor through Content → Blog → Posts. The editor filters by the seeded draft's title and opens it. The journey checks that the grid shows **Disabled**, the editor's **Enable Post** switch is off, and the draft's direct storefront URL redirects readers to the blog.

## Run with native runners

Use a disposable Magento or Mage-OS installation with Magefan Blog enabled, PHP and n98-magerun2. Set the connection details and the path to Chrome for Testing.

The fixture seeder enables tag cloud animation and the RSS feed sidebar widget on the disposable shop.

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

Use the database host configured in the disposable shop and an Admin account authorized to read and save blog posts, save categories, and create tags. The archive journey uses Magefan Blog's default English monthly archive widget. Set `MAGENTO_MAGERUN` if the PHAR is outside `bin/n98-magerun2.phar`. Set `MAGENTO_PHP` to select a PHP executable and `MAGENTO_CA_FILE` to trust a local CA for the setup requests. Set `MAGENTO_HTTP_HOST` if the seeder needs a local address override for the storefront hostname. `SAMPLE_IGNORE_HTTPS_ERRORS=1` allows Playwright to visit a self-signed local storefront. Both suites read `coverage/project-fixtures.json` by default. Override the location with `SAMPLE_FIXTURES_FILE`.

To include the Admin spec, supply `MAGENTO_ADMIN_PASSWORD` to the native runner from your environment or secret store. The runner also reads `MAGENTO_ADMIN_USER`, which defaults to `application`. Use a disposable shop where this account can sign in with a password and open Blog Posts and the post editor. The seeder records the effective Admin path, including Magento's Custom Admin Path when enabled. Rerun `npm run fixtures` after changing the path. The Admin spec is skipped when the password is absent.

## Collect coverage with MageLens

MageLens installs the selected variant and attaches its collectors. See its [browser fixture setup instructions](https://github.com/MageLens/MageLens/blob/HEAD/compose/docs/coverage.md#prepare-browser-fixtures) for running that variant’s seeder against a MageLens shop before coverage.

For the Admin spec in MageLens, pass `MAGENTO_ADMIN_USER` and `MAGENTO_ADMIN_PASSWORD` through Compose `runner.environment` and recreate the runner. MageLens's Cypress config copies these variables directly into `config.env` so Cypress preserves the password as a string. In older MageLens installations, add that mapping in `setupNodeEvents` in the coverage project's `cypress.config.cjs`.

Follow the [contributor instructions](AGENTS.md) when changing fixture setup.
