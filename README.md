<!-- Copyright (c)  MageLens -->

# MageLens Sample Tests

The [Cypress](Test/Cypress) and [Playwright](Test/Playwright) projects exercise the [Mage-OS Blog](https://github.com/mage-os-lab/module-blog) storefront and Admin on Luma and, with [module-blog-hyva](https://github.com/mage-os-lab/module-blog-hyva), on Hyvä. Each test prepares and verifies its own data before navigating. Selecting the published article test creates just that article. No fixture file or separate setup command is required.

## Run with native runners

Use a disposable Magento or Mage-OS shop with `mage-os/module-blog` 2.0 installed (and `mage-os/module-blog-hyva` 1.0 on a Hyvä storefront), English storefront and Admin labels, PHP, n98-magerun2 and Chrome for Testing. Run the suites sequentially if they share a shop.

Set the connection details for the local installation. The storefront URL and database host must match Magento’s configuration. `MAGENTO_ADMIN_USER` identifies an existing administrator that can access the Blog API.

```sh
export MAGENTO_BASE_URL=https://shop.test
export MAGENTO_ROOT=/path/to/magento
export MAGENTO_DB_HOST=localhost
export MAGENTO_ADMIN_USER=shop_admin
export CHROME_FOR_TESTING=/path/to/chrome
```

For Admin journeys, set `MAGENTO_EDITOR_PASSWORD` to a test-only password accepted by the shop. These tests require password-based sign-in. They create a dedicated editor if absent and verify the account before the journey. Reuse the same password on subsequent runs. Storefront tests do not need it.

From the repository root, choose one runner.

```sh
cd Test/Playwright
npm ci
npx playwright test
```

The equivalent npm command is `npm test`. To run just the published article journey, use `npx playwright test --grep 'open a published article from the blog'`.

```sh
cd Test/Cypress
npm ci
npx cypress run --browser "$CHROME_FOR_TESTING"
```

The equivalent npm command is `npm test -- --browser "$CHROME_FOR_TESTING"`. Add `--spec blog.cy.js` to run only the storefront spec. To focus on one test, temporarily change that test’s `it` to `it.only` and select its spec.

| Optional setting | When to set it |
| --- | --- |
| `SAMPLE_LUMA_READING_LIST=1` | Include the two Luma journeys below on a shop with the reading list installed. |
| `MAGENTO_MAGERUN` | The PHAR is outside `bin/n98-magerun2.phar` in the Magento installation. |
| `MAGENTO_PHP` | PHP needs a specific executable. |
| `MAGENTO_CA_FILE` | Set a local CA certificate path, or use `-` to read it from stdin once on the first `prepare()` call. `configureStore()` leaves stdin untouched. |
| `MAGENTO_HTTP_HOST` | Setup requests need a local address override for the storefront hostname. |
| `SAMPLE_IGNORE_HTTPS_ERRORS=1` | Playwright needs to visit a self-signed local storefront. |

### Stable storefront configuration

Both suites export `configureStore()` from `fixtures.cjs` for callers that take a configuration snapshot before a full run. With the connection settings above, call it before taking the snapshot. It verifies the target shop, restores any Show Author override left by the sample, enables the blog and returns `true` if any setting changed. It creates no sample records or accounts.

Native Cypress and Playwright runs need no extra command. Each journey still prepares and verifies its own prerequisites.

### Test the Show Author setting

The `store/appStateMutation` spec opens a published post, checks its author link, disables **Show Author** for the default store view and reloads the same post. It checks that the heading and body remain and the author name and link disappear. Run this spec after the Blog author archive journey when collecting results for the full suite. That journey needs the byline enabled and restores inheritance during setup.

To run the mutation on its own, use `npx playwright test store/appStateMutation.spec.js` from `Test/Playwright` or `npx cypress run --browser "$CHROME_FOR_TESTING" --spec store/appStateMutation.cy.js` from `Test/Cypress`.

Use a disposable shop whose base URL opens its active default store view. That view must inherit the enabled Blog XML default with no database override at the default, website or store view scope. The test leaves the new store view override in place so callers can inspect the changed shop after the suite finishes.

Discard the shop or run the following command from the runner directory after collecting results, with the same connection settings.

```sh
node -e "require('./fixtures.cjs').restoreShowAuthor()"
```

Use the disposable shop exclusively during this test. The fixture writes `var/sample-tests-show-author.json` under the Magento root before disabling the byline so cleanup can recover even if setup fails. Cleanup checks the shop only when a receipt exists, removes the matching disabled override, verifies inheritance and cleans the configuration and full-page caches. Calling `configureStore()` or preparing either author journey also recovers the previous run. If the row has changed or the receipt is missing, inspect **Show Author** in Admin before restoring inheritance on the disposable shop.

### Reruns and recovery

Rerun the same command after an interruption. The publication test restores its own draft before signing in, even if the previous run stopped while the post was public. To recover just that draft, run the publication test again. Other journeys leave it alone.

Matching records are reused. If setup reports a duplicate identifier or a conflicting record, inspect that record on the disposable shop. Move the conflicting record to another identifier or restore the expected sample content before retrying. The HTML example requires two `class` attributes on the same element. Setup fails if the storefront response no longer contains both.

### Luma storefront journeys

With `SAMPLE_LUMA_READING_LIST=1`, each journey can run on its own.

| Journey | Cypress spec | Playwright spec |
| --- | --- | --- |
| A shopper reveals a mistyped password, corrects it and hides it again before submitting the form. No account is needed. | [Customer sign-in](Test/Cypress/customer/sign-in.cy.js) | [Customer sign-in](Test/Playwright/customer/sign-in.spec.js) |
| A reader saves a post, opens it from the blog’s reading list and removes it after reading. | [Reading list](Test/Cypress/blog/reading-list.cy.js) | [Reading list](Test/Playwright/blog/reading-list.spec.js) |

## Release SampleTests

Run the suites with their native runners and merge the reviewed changes into SampleTests `main`. From a clone with `origin` pointing to `MageLens/SampleTests`, use Git and the GitHub CLI with write access to SampleTests. Choose a new version and replace `REVIEWED_COMMIT_SHA` with the full SHA of the reviewed commit on `main`.

```bash
version=v1.0.0
revision=REVIEWED_COMMIT_SHA
git fetch origin main &&
  git merge-base --is-ancestor "$revision" FETCH_HEAD &&
  git push origin "$revision:refs/tags/$version" &&
  gh release create "$version" --repo MageLens/SampleTests --verify-tag \
    --title "SampleTests $version" --notes "SampleTests at $revision."
```

If the tag push succeeded but release creation was interrupted, use `gh release view "$version" --repo MageLens/SampleTests --json isDraft,publishedAt` to check the release status. If the release is missing, repeat the publishing command with the same version and commit. Keep published tags fixed and use a new version for sample changes. [GitHub CLI release documentation](https://cli.github.com/manual/gh_release_create)

Follow the [contributor instructions](AGENTS.md) when changing fixture setup.
