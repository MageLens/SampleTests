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

The Blog Admin spec follows an editor through Content → Blog → Posts. The editor filters by the seeded draft's title and opens it. The journey checks that the grid shows **Disabled**, the editor's **Enable Post** switch is off, and the draft's direct storefront URL redirects readers to the blog.

A second Admin journey publishes a separate seeded draft and opens the published article from the storefront blog. The editor takes it offline again and verifies that the direct storefront URL redirects to the blog. Run the browser suites sequentially when they share a shop. Rerun the seeder after an interrupted run to restore the publication draft.

## Run with native runners

Use a disposable Magento or Mage-OS installation with Magefan Blog enabled, PHP and n98-magerun2. Set the connection details and the path to Chrome for Testing.

The fixture seeder creates or reuses the demo Admin account and verifies its sign-in. It also enables tag cloud animation and the RSS feed sidebar widget. Use these fixed demo credentials only on a disposable shop that supports password-based Admin sign-in.

```sh
export MAGENTO_BASE_URL=https://shop.test
export MAGENTO_ROOT=/path/to/magento
export MAGENTO_DB_HOST=localhost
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

Use the database host configured in the disposable shop. The seeder uses the `application` Admin account for Magefan Blog API requests. Set `MAGENTO_ADMIN_USER` if that setup account has a different name. The archive journey uses Magefan Blog's default English monthly archive widget. Set `MAGENTO_MAGERUN` if the PHAR is outside `bin/n98-magerun2.phar`. Set `MAGENTO_PHP` to select a PHP executable and `MAGENTO_CA_FILE` to trust a local CA for the setup requests. Set `MAGENTO_HTTP_HOST` if the seeder needs a local address override for the storefront hostname. `SAMPLE_IGNORE_HTTPS_ERRORS=1` allows Playwright to visit a self-signed local storefront. Both suites read `coverage/project-fixtures.json` by default. Override the location with `SAMPLE_FIXTURES_FILE`.

The Admin spec requires the prepared credentials in the fixture file. Rerun `npm run fixtures` if credentials are missing or after changing Magento's Admin path.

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

Once the release is published, MageLens can pin the tag and its exact commit in `compose/docker/demo.lock.json`. MageLens qualifies the demo across Cypress and Playwright on Luma and Hyvä CSP and stores the reports and `demo-combination.json` in MageLens Actions. [Downstream pin and qualification](https://github.com/MageLens/MageLens/pull/169)

## Collect coverage with MageLens

MageLens installs the selected variant and attaches its collectors. See its [browser fixture setup instructions](https://github.com/MageLens/MageLens/blob/HEAD/compose/docs/coverage.md#prepare-browser-fixtures) for running that variant’s seeder against a MageLens shop before coverage.

### Audit a published blog post

In a MageLens coverage run, the first storefront journey opens the seeded day-hike article from the blog listing and audits the detail page. MageLens requests the page again with the browser session and validates the response source before the browser can repair the markup. The native runner commands above still run the browser assertions. MageLens generates the HTML validation report. [MageLens HTML validation](https://github.com/MageLens/MageLens/blob/HEAD/compose/docs/coverage.md#html-validation)

To see a deliberate failure, use a disposable MageLens demo shop with Luma or Hyvä CSP. From the installed MageLens project, prepare the fixtures with `SAMPLE_HTML_VALIDATION=1` in the PHP container, then start coverage. Set `variant=Cypress` for a Cypress installation.

```bash
set -o pipefail
variant=Playwright
MAGELENS_MAGERUN_PREPARE=1 ./bin/n98-magerun2 </dev/null
shop=$(./bin/application-compose exec -T phpfpm bash /application/docker/php/base-url.sh --print)
./bin/application-compose exec -T app cat /etc/nginx/certs/nginx.crt |
  ./bin/application-compose exec -T -e MAGENTO_BASE_URL="$shop" -e MAGENTO_DB_HOST=db \
    -e MAGENTO_CA_FILE=- -e SAMPLE_HTML_VALIDATION=1 \
    -e SAMPLE_FIXTURES_FILE=/coverage/.demo-fixtures.json phpfpm \
    node "/source/app/code/Magefan/Blog/Test/$variant/fixtures.cjs" --write &&
  mv coverage/.demo-fixtures.json .runtime/demo-fixtures.json &&
  ./bin/run-coverage
```

Open **Reports → HTML validation** in `coverage/index.html`, or open `coverage/html-validation/index.html` directly. The day-hike article body has no markup findings. The separate **HTML validation example (MageLens demo)** article shows `no-dup-attr` for the duplicate `class` on `#magelens-demo-invalid-html`, with the response line and column. The audit covers the whole page, so theme and extension markup can produce additional findings. Findings are also available in `coverage/html-validation/results.json` and do not fail either browser suite.

Rerun the same seeder without `-e SAMPLE_HTML_VALIDATION=1` to unpublish the example and skip its journey on the next run. If an editor saved changes to the article body, restore the original markup from the seeder before enabling the example again.

Follow the [contributor instructions](AGENTS.md) when changing fixture setup.
