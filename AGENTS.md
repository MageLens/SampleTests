<!-- Copyright (c)  MageLens -->

# Write MageLens sample tests

- The test suite owns its data. Run fixture setup as an explicit step before starting a native runner or MageLens coverage. MageLens collects coverage from prepared data. It does not create sample records.

- Keep Cypress and Playwright specs, support files, and fixture setup in JavaScript. Do not add or use `Test/MageLens/hooks.php` or invoke custom PHP scripts from the browser suites. Migrate the existing Blog hook when changing its fixture setup.
- Share fixture definitions and find-or-create logic across runners. Use Magento or extension Web APIs for fixture operations they support. Use an existing JavaScript database helper or `n98-magerun2` against the local test database when the API cannot provide the required access.
- Seed and verify fixtures before `./bin/run-coverage` starts. Keep setup requests and commands outside the measured journey so their execution cannot inflate coverage. Specs should exercise and verify the storefront using the prepared data.
