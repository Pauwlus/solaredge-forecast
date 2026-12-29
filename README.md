# SolarEdge Forecast for Home Assistant

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://github.com/hacs/integration)

A custom Home Assistant integration and Lovelace card that visualizes dynamic hourly electricity prices (such as EnergyZero / ANWB Energie) alongside your SolarEdge Home Battery state and tariff settings to predict **when your SolarEdge battery is likely to charge from the grid**.

The dashboard card is bundled with the integration and registered automatically—no manual Lovelace resource configuration is required.

## Features

- **Automatic card registration**: Installs and serves `/solaredge_forecast_static/solaredge-forecast-card.js` automatically.
- **Dynamic hourly price support**: Fetches today's and tomorrow's hourly prices via `energyzero.get_energy_prices` (or reads `prices` / `raw_today` attributes from any dynamic tariff sensor).
- **SolarEdge tariff modeling**: Configure supplier import markup, energy tax, export markup/fees, VAT inclusion, round-trip efficiency, and minimum net profit threshold just like in `mySolarEdge`.
- **Smart charging window forecast**: Calculates required charging hours from current State of Charge (`%`), usable battery capacity (`kWh`), and max inverter charge power (`kW`).
- **Visual card editor**: Configure every sensor, battery specification, and tariff parameter directly from the Home Assistant UI.
- **Bilingual card UI**: Supports English (`en`) and Dutch (`nl`), automatically following your Home Assistant profile language unless overridden.

## Requirements

- Home Assistant 2024.8 or newer.
- A battery State of Charge (`%`) entity (e.g. from SolarEdge Modbus Multi).
- A dynamic electricity price integration (e.g. EnergyZero, Nordpool, or ENTSO-E).

## Installation

### 1. Download the integration

**Marketplace / HACS (recommended)**

1. Open **Settings → Marketplace** (or **HACS → Integrations → ⋮ → Custom repositories**, category *Integration*).
2. Add `https://github.com/Pauwlus/solaredge-forecast`.
3. Download **SolarEdge Forecast** and restart Home Assistant.

**Manual**

Copy `custom_components/solaredge_forecast` into the `custom_components` folder of your Home Assistant configuration and restart.

### 2. Add the integration

1. Go to **Settings → Devices & services → Add integration**.
2. Search for **SolarEdge Forecast** and click **Submit** to register the dashboard card.

### 3. Add the card to your dashboard

1. Edit a dashboard and click **Add card**.
2. Search for **SolarEdge Forecast Card** (or use `type: custom:solaredge-forecast-card`).
3. Configure your entities and tariff parameters in the visual editor.

## Card options

All options can be configured via the visual editor or in YAML:

```yaml
type: custom:solaredge-forecast-card
title: SolarEdge Charge Forecast
language: auto # auto, en, or nl
battery_soc_entity: sensor.14_schuur_solaredge_battery_state_of_energy
battery_power_entity: sensor.14_schuur_solaredge_battery_dc_power
price_entity: sensor.energyzero_today_energy_current_hour_price
battery_capacity_kwh: 14.55
max_charge_kw: 5.0
round_trip_efficiency: 88
import_markup: 0.024
import_tax: 0.0
export_markup: 0.0
include_vat: true
min_net_profit_per_kwh: 0.03
```

### Tariff parameters

| Option | Unit | Description |
| :--- | :--- | :--- |
| `import_markup` | `€/kWh` | Supplier purchasing fee added to the spot price (e.g. `0.024` for ANWB Energie). |
| `import_tax` | `€/kWh` | Energy tax paid on grid import (set to `0.0` while net metering applies, or enter your net tax rate after net metering ends). |
| `export_markup` | `€/kWh` | Export fee or feed-in deduction (`0.0` if you receive the bare spot price). |
| `round_trip_efficiency` | `%` | Total AC-DC-AC round-trip efficiency of your battery system (default `88`). |
| `min_net_profit_per_kwh` | `€/kWh` | Minimum net arbitrage gain required after efficiency losses before grid charging is triggered (default `0.03`). |

## Releases

`.github/workflows/release.yml` automatically publishes a GitHub release `v<version>` whenever `version` in `custom_components/solaredge_forecast/manifest.json` changes on `main`.

## License

MIT License — see [LICENSE](LICENSE).
