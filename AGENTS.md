<!-- Copyright (c)  MageLens -->

# SampleTests responsibilities

SampleTests owns only two things.

1. **Tests** define browser journeys, actions and assertions.
2. **Test data** covers fixture definitions, creation, verification, reuse and recovery.

Keep tests and fixtures independent of the launcher, execution environment and coverage collection. The caller owns environment provisioning, installation, dependency orchestration, runner integration, coverage collection, reporting and demo-specific behavior.

Keep MageLens-specific execution branches, demo detection, installation marker checks, coverage adapters and coverage session management out of SampleTests. Never assume demo credentials or infrastructure.

- Keep Cypress and Playwright as self-contained JavaScript projects. Each must run directly with its native APIs and configuration, its own dependencies, support files and fixtures.
- Each test must run alone on a fresh test shop. Automatically prepare and verify only its prerequisites before navigation. Keep setup separate from the journey so callers can exclude it from coverage. Use the prepared records in assertions.
- Use explicit, generic connection settings. Verify the target test shop before writing and retain disposable database safeguards.
- Prefer Magento or extension Web APIs. For unsupported operations, use an existing JavaScript database helper or n98-magerun2 against the verified local test database.
