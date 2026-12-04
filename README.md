<!-- Copyright (c)  MageLens -->

# MageLens Sample Tests

`./install.sh --demo` in [MageLens](https://github.com/MageLens/MageLens) installs [Magefan Blog](https://github.com/magefan/module-blog) and these tests. Run `./bin/run-coverage` from the installed project to run the selected suite.

Both Cypress and Playwright run the same two journeys on Luma and Hyvä CSP.

1. A reader opens a published article from the blog and sees its heading and body.
2. A reader opens a category and sees its published article. The category excludes an unrelated article and a draft. Direct links to the draft and an unpublished category return the reader to the blog.

The specs describe the journeys. Runner-specific support files own locators and assertions. The installer prepares the demo articles and categories before coverage starts. Both suites reuse them by their reserved URL keys. Run `./bin/prepare-demo-fixtures` to verify or restore missing fixtures before a later run. Set `MAGELENS_DEMO_ADMIN` to your local Admin username if it differs from `application`.

Follow the [contributor instructions](AGENTS.md) when changing fixture setup.
