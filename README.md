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

## Reproduce a released demo

Choose a [SampleTests release](https://github.com/MageLens/SampleTests/releases) and download its `demo-combination.json`. The manifest identifies the exact MageLens commit, SampleTests tag and commit, Magefan Blog version and commit, and companion module versions and commits. It also links the four-case qualification through its run ID.

Use the MageLens commit in `magelens.commit` from the manifest. For example, with the manifest in the current directory:

```bash
revision=$(jq -er '.magelens.commit | select(test("^[a-f0-9]{40}$"))' demo-combination.json) &&
  php_series=$(jq -er '.pins.qualificationPhp' demo-combination.json) &&
  git clone https://github.com/MageLens/MageLens.git magelens-demo &&
  git -C magelens-demo checkout --detach "$revision" &&
  cd magelens-demo/compose &&
  ./install.sh --mageos --demo --php "$php_series"
```

Add `--hyva` for Hyvä CSP and `--playwright` for Playwright. Follow **Prepare browser fixtures** in `docs/coverage.md` in that checkout, then run `./bin/run-coverage`. To reproduce the qualification's HTML audit journey, pass `-e SAMPLE_HTML_VALIDATION=1` to the fixture command. The installer and coverage logs print the resolved pins. Install a different combination in a separate project.

## Qualify and publish a new combination

1. Merge the reviewed sample changes into SampleTests `main`. Open a MageLens PR updating `compose/docker/demo.lock.json` with the next SampleTests tag, its exact commit and expected journeys. Review any Blog and companion version changes with their commit SHAs.
2. Push the exact MageLens candidate to a `demo-qualification/*` branch to run **Prepare demo reports**. Its four Mage-OS jobs install with `--demo`, prepare and verify fixtures, run all sample journeys, and attach reports with the installed revisions. Use a fresh run for a changed candidate. When retrying an unchanged candidate, select **Re-run all jobs** so the four reports come from the same attempt. Keep the qualified commit in MageLens history when merging the reviewed pin. [GitHub Actions rerun instructions](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs#re-running-all-the-jobs-in-a-workflow)
3. With the GitHub CLI authenticated to read MageLens Actions artifacts and publish SampleTests releases, run `./scripts/release-demo RUN_ID`. It checks all four reports from the same successful attempt, verifies both commits are in reviewed branch history, and publishes the release with `demo-combination.json`. If publication is interrupted, run the same command with the original run ID to resume its draft. Keep published tags and their manifests fixed.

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
