# MageLens Sample Tests

This repository is for the optional browser tests planned for the [MageLens](https://github.com/MageLens/MageLens) `--demo` installer option.

The suites will exercise [Magefan Blog](https://github.com/magefan/module-blog). The installer will fetch the module from upstream and place it in `app/code/Magefan/Blog` under the Magento application root.

| Installer flags | Runner | Storefront |
| --- | --- | --- |
| `--demo` | Cypress | Luma |
| `--demo --hyva` | Cypress | Hyvä CSP |
| `--demo --playwright` | Playwright | Luma |
| `--demo --hyva --playwright` | Playwright | Hyvä CSP |

The sample suites and installer integration are planned. Suite layout and test scenarios are open for design. Follow [MageLens issue #135](https://github.com/MageLens/MageLens/issues/135) for the installer and CI work.
