<!-- Copyright (c)  MageLens -->

# MageLens Sample Tests

`./install.sh --demo` in [MageLens](https://github.com/MageLens/MageLens) installs [Magefan Blog](https://github.com/magefan/module-blog) and these tests.

Both Cypress and Playwright run 11 journeys by default on Luma and Hyvä CSP. Nine exercise the storefront and two exercise Blog Admin.

1. A reader opens a published article from the blog and sees its heading and body.
2. A reader opens a category and sees its published article. The category excludes an unrelated article and a draft. Direct links to the draft and an unpublished category return the reader to the blog.
3. A reader searches for a phrase in an article's body. The results link to the matching article and exclude an unrelated published article.
4. A reader searches for a phrase that appears only in a draft and sees the empty results message.
5. A reader follows an article's tag to discover a second published article. The tag listing excludes an untagged article and a draft with the same tag.
6. A reader opens a monthly archive and reads an article published that month. The listing excludes a draft from the same month and a published article from a different month.
7. The animated tag cloud draws on the blog sidebar and includes the seeded topic's link.
8. The RSS feed linked from the blog sidebar includes the published article's storefront URL and excludes the draft.
9. A reader opens the HTML validation example. The article deliberately contains a duplicate `class` attribute for the MageLens audit.

The specs describe the journeys. Each runner keeps locators and assertions in its own `helpers/blog/` directory, with modules for the home page, article listings, articles, categories, search, tags, archives, and the RSS feed.

The Blog Admin spec follows an editor through Content → Blog → Posts. The editor filters by the seeded draft's title and opens it. The journey checks that the grid shows **Disabled**, the editor's **Enable Post** switch is off, and the draft's direct storefront URL redirects readers to the blog.

A second Admin journey publishes a separate seeded draft and opens the published article from the storefront blog. The editor takes it offline again and verifies that the direct storefront URL redirects to the blog.

## Run with native runners

Use a disposable Magento or Mage-OS shop with Magefan Blog enabled, the default English monthly archive widget, PHP, n98-magerun2 and Chrome for Testing. The Admin journeys require password-based sign-in. They create or reuse an editor account with fixed demo credentials. Use these tests only on a disposable shop.

Each test prepares and verifies its own data before navigating. For example, selecting the first test creates just the day-hike article. The category and tag tests add their links when needed. Only the tag cloud and RSS tests configure their respective widgets. No fixture file or separate setup command is required.

Set the connection details for the local installation. The database host must match Magento’s configured host.

```sh
export MAGENTO_BASE_URL=https://shop.test
export MAGENTO_ROOT=/path/to/magento
export MAGENTO_DB_HOST=localhost
export CHROME_FOR_TESTING=/path/to/chrome
```

From the repository root, choose one runner. Run the suites sequentially if they share a shop.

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
| `MAGENTO_ADMIN_USER` | The Admin account for Blog API setup differs from `application`. |
| `MAGENTO_MAGERUN` | The PHAR is outside `bin/n98-magerun2.phar` in the Magento installation. |
| `MAGENTO_PHP` | PHP needs a specific executable. |
| `MAGENTO_CA_FILE` | Setup requests need a local CA certificate. |
| `MAGENTO_HTTP_HOST` | Setup requests need a local address override for the storefront hostname. |
| `SAMPLE_IGNORE_HTTPS_ERRORS=1` | Playwright needs to visit a self-signed local storefront. |

### Reruns and recovery

Rerun the same command after an interruption. The publication test restores its own draft before signing in, even if the previous run stopped while the post was public. To recover just that draft, run the publication test again. Other journeys leave it alone.

Matching records are reused. If setup reports a duplicate identifier or a conflicting record, inspect that record on the disposable shop. Move the conflicting record to another identifier or restore the expected sample content before retrying. The HTML audit checks the original duplicate attribute in the storefront response and fails setup if an editor removed it.

### Check isolation

From the repository root, run `node scripts/verify-isolation.cjs Playwright` or `node scripts/verify-isolation.cjs Cypress` after installing the chosen runner’s dependencies. Use a fresh disposable shop for each check. The check runs the published article test twice in a temporary project and verifies that the same article is reused and no other sample records appear. It leaves the article in the shop.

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

The installed tests prepare the same records as the native tests. They use the disposable demo’s default `application` account for setup and the editor journeys. The demo browser container has no PHP CLI, so the tests use the Magefan Blog REST API, the Blog Admin grid to find drafts and the Admin configuration form for sidebar settings. Use this mode only on a disposable MageLens demo with its default Admin path and credentials.

Playwright makes setup requests in separate API contexts. Cypress clears the coverage cookies for setup, then restores the current test’s coverage session before navigation. Both runners pass the verified records directly to the journey. There is no sample data file to provide or refresh.

### HTML validation

The day-hike and HTML example tests run in both native runners. With MageLens they also request the original page source using the browser session. Open **Reports → HTML validation** in `coverage/index.html` to see the `no-dup-attr` finding for `#magelens-demo-invalid-html`. The report covers the whole page, so theme and extension markup can produce additional findings. Findings are also available in `coverage/html-validation/results.json` and do not fail either browser suite. [MageLens HTML validation](https://github.com/MageLens/MageLens/blob/HEAD/compose/docs/coverage.md#html-validation)

Follow the [contributor instructions](AGENTS.md) when changing fixture setup.
