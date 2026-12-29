# Changelog

Add a section `## <version>` for every new version in `manifest.json`. The release workflow uses it as the release notes.

## 1.2.0
- Card picker shows a preview of the card, with example data while no SoC sensor is set.
- English README with a link to a Dutch version and an example image.
- Release workflow: release notes come from this changelog.

## 1.1.0
- Fixed the EnergyZero price fetch (`config_entry`, one request per day) and the endless retries after an error.
- Fixed planning: peaks before charging no longer count, quarter-hour prices are handled, an unavailable SoC is not treated as 0%.
- Tariff fields as in mySolarEdge, self-consumption or export, reserve and target SoC.
- Visual editor with entity pickers.
- Upgrade note: `import_markup`, `import_tax`, `export_markup` and `include_vat` were removed.

## 1.0.0
- Initial release.
