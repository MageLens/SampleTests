<!-- Copyright (c)  MageLens -->

# MageLens Sample Tests

`./install.sh --demo` in [MageLens](https://github.com/MageLens/MageLens) installs [Magefan Blog](https://github.com/magefan/module-blog) and these tests.

The [Cypress](Test/Cypress) and [Playwright](Test/Playwright) specs cover the storefront and Blog Admin on Luma and Hyvä CSP. Each test prepares and verifies its own data before navigating. Selecting the published article test creates just that article. No fixture file or separate setup command is required.

## Run with native runners

Use a disposable Magento or Mage-OS shop with Magefan Blog enabled, the default English monthly archive widget, PHP, n98-magerun2 and Chrome for Testing. The Admin journeys require password-based sign-in. They create or reuse an editor account with fixed demo credentials. Use these tests only on a disposable shop.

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

In a disposable MageLens installation, tests use the shop's default Admin account and path for HTTP setup. Both runners reject imported shops before automatic sign-in. Setup requests run separately from the browser journey.

### HTML validation

The day-hike and HTML example tests run in both native runners. With MageLens they also request the original page source using the browser session. Open **Reports → HTML validation** in `coverage/index.html` to see the `no-dup-attr` finding for `#magelens-demo-invalid-html`. The report covers the whole page, so theme and extension markup can produce additional findings. Findings are also available in `coverage/html-validation/results.json` and do not fail either browser suite. [MageLens HTML validation](https://github.com/MageLens/MageLens/blob/HEAD/compose/docs/coverage.md#html-validation)

Follow the [contributor instructions](AGENTS.md) when changing fixture setup.
