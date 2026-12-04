<!-- Copyright (c)  MageLens -->

# MageLens Sample Tests

`./install.sh --demo` in [MageLens](https://github.com/MageLens/MageLens) installs [Magefan Blog](https://github.com/magefan/module-blog) and these tests. Run `./bin/run-coverage` from the installed project to run the selected suite.

Both Cypress and Playwright run the same two journeys on Luma and Hyvä CSP.

1. A reader opens a published article from the blog and sees its heading and body.
2. A reader opens a category and sees its published article. The category excludes an unrelated article and a draft. Direct links to the draft and an unpublished category return the reader to the blog.

The specs describe the journeys. Runner-specific support files own locators and assertions. The MageLens fixture hook finds demo articles and categories by their reserved URL keys and uses the Magefan Blog API to create missing records. The same records are reused on subsequent runs.
