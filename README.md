# SolarEdge Forecast for Home Assistant

**English** | [Nederlands](README.nl.md)

![Card example](docs/images/card-example.svg)

A Lovelace card that uses dynamic electricity prices and the same tariff fields as mySolarEdge to estimate **when charging the home battery from the grid pays off**.

> This is an independent estimate. The card does not read the SolarEdge ONE schedule and does not control the battery.

## Installation

1. HACS → ⋮ → Custom repositories → `https://github.com/Pauwlus/solaredge-forecast` (Integration), or copy `custom_components/solaredge_forecast` manually.
2. Restart Home Assistant.
3. Settings → Devices & services → Add integration → **SolarEdge Forecast**.
4. Refresh the browser (Ctrl+F5) and add the **SolarEdge Forecast Card**.

Required: a battery SoC sensor and the EnergyZero integration (or a sensor with a `prices` or `raw_today` attribute).

The card language follows Home Assistant; set `language` to `en` or `nl` to override.

## Tapping the card

- **Battery SoC**, **status badge** (battery power sensor) and the **price line** (price sensor) open the history dialog.
- A **bar** shows time, prices and planned energy; use ‹ › to step through.

## Tariffs (as in mySolarEdge)

Formula: **(spot price excl. VAT + additional costs) × (1 + VAT)**, for example (0.185 + 0.107) × 1.21 = €0.353/kWh.

| mySolarEdge | Option | Default |
| :--- | :--- | :--- |
| Import → Tariff type | `import_type` (`dynamic_15`, `dynamic_60`, `flat`) | `dynamic_60` |
| Import → Additional costs | `import_costs` | 0.107 |
| Import → VAT | `import_vat` | 21 |
| Export → Tariff type | `export_type` | `dynamic_60` |
| Export → Use import costs | `export_use_import_costs` | false |
| Export → Additional costs | `export_costs` | 0 |
| Export → VAT | `export_vat` | 0 |
| Negative tariff optimisation | `negative_optimisation` | false |
| Effective from | `contract_start` | empty |

With `flat`, set `import_flat_price` / `export_flat_price` as all-in prices. Enter feed-in fees as a negative `export_costs`. `negative_optimisation` marks moments with a negative export price as "do not export".

## Battery and planning

| Option | Meaning | Default |
| :--- | :--- | :--- |
| `battery_soc_entity` | battery state of charge (%) | none |
| `battery_power_entity` | only used for "Charging now"; positive = charging, negative = discharging | none |
| `discharge_mode` | `self` (self-consumption) or `export` | `self` |
| `battery_capacity_kwh` | usable capacity | 14.55 |
| `max_charge_kw` / `max_discharge_kw` | power limits | 5 / 5 |
| `round_trip_efficiency` | % | 88 |
| `min_soc` / `target_soc` | reserve and charge target, % | 10 / 100 |
| `min_net_profit_per_kwh` | minimum gain per charged kWh | 0.03 |

Charging is only planned when a **later** moment gains at least the minimum. With a negative import price the battery is always charged if there is room.

## Limitations

- Plans a single fill of the battery within the known prices.
- Does not forecast solar production or household consumption.
- Tomorrow's prices are published in the afternoon.

## Releases

Raise `version` in `manifest.json` and add a `## <version>` section to `CHANGELOG.md`. The release workflow publishes `v<version>` with that section as release notes.

## License

MIT, see [LICENSE](LICENSE).
