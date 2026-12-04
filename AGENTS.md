<!-- Copyright (c)  MageLens -->

# Write MageLens sample tests

- Fixture setup belongs to the sample tests. Keep each runner’s seeder and fixture definitions with that variant. MageLens collects coverage from the prepared data.
- Keep Cypress and Playwright specs, support files, and fixture setup in JavaScript. Keep the two runner variants directly runnable with their native configs.
- Keep each variant self-contained, including its config, dependencies and support files. Use Magento or extension Web APIs where supported. Use an existing JavaScript database helper or n98-magerun2 against the local test database for operations the APIs cannot perform.
- Prepare and verify fixtures before the browser journeys. Keep setup requests and commands outside coverage collection, then use the prepared records in the storefront assertions.
