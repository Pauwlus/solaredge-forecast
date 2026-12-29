# SolarEdge Forecast voor Home Assistant

[English](README.md) | **Nederlands**

![Voorbeeld van de kaart](docs/images/card-example.svg)

Lovelace-kaart die op basis van dynamische stroomprijzen en dezelfde tariefvelden als mySolarEdge inschat **wanneer laden van de thuisbatterij uit het net loont**.

> Dit is een eigen schatting. De kaart leest het schema van SolarEdge ONE niet uit en stuurt de batterij niet aan.

## Installatie

1. HACS → ⋮ → Custom repositories → `https://github.com/Pauwlus/solaredge-forecast` (Integration). Of kopieer `custom_components/solaredge_forecast` handmatig.
2. Herstart Home Assistant.
3. Instellingen → Apparaten & diensten → Integratie toevoegen → **SolarEdge Forecast**.
4. Ververs de browser (Ctrl+F5) en voeg de kaart **SolarEdge Forecast Card** toe.

Nodig: een batterij-SoC-sensor en de EnergyZero-integratie (of een sensor met attribuut `prices` of `raw_today`).

## Aantikken

- **Batterij SoC**, de **statusbadge** (vermogenssensor) en de **prijsregel** (prijssensor) openen de geschiedenis.
- Een **balk** toont tijd, prijzen en geplande kWh; blader met ‹ ›.

## Tarieven (zoals in mySolarEdge)

Berekening: **(beursprijs excl. btw + aanvullende kosten) × (1 + btw)**

Voorbeeld: (0,185 + 0,107) × 1,21 = € 0,353/kWh.

| mySolarEdge | Optie | Standaard |
| :--- | :--- | :--- |
| Importeren → Tarieftype | `import_type` (`dynamic_15`, `dynamic_60`, `flat`) | `dynamic_60` |
| Importeren → Aanvullende kosten | `import_costs` | 0.107 |
| Importeren → BTW | `import_vat` | 21 |
| Export → Tarieftype | `export_type` | `dynamic_60` |
| Export → Gebruik kosten uit import | `export_use_import_costs` | false |
| Export → Aanvullende kosten | `export_costs` | 0 |
| Export → BTW | `export_vat` | 0 |
| Negatieve tariefoptimalisatie | `negative_optimisation` | false |
| Gaat in op | `contract_start` (`2026-12-01`) | leeg |

Bij `flat` vul je `import_flat_price` / `export_flat_price` in als totaalprijs. Rekent je leverancier terugleverkosten, vul dan bij `export_costs` een negatief bedrag in.

`contract_start` geeft alleen een melding als de datum nog in de toekomst ligt. `negative_optimisation` markeert momenten met een negatieve exportprijs als "niet terugleveren".

## Batterij en planning

| Optie | Betekenis | Standaard |
| :--- | :--- | :--- |
| `discharge_mode` | `self` (eigen verbruik, telt tegen importprijs) of `export` (terugleveren, telt tegen exportprijs) | `self` |
| `battery_capacity_kwh` | bruikbare capaciteit | 14.55 |
| `max_charge_kw` / `max_discharge_kw` | vermogens | 5 / 5 |
| `round_trip_efficiency` | rendement laden + ontladen, % | 88 |
| `min_soc` / `target_soc` | reserve en laaddoel, % | 10 / 100 |
| `min_net_profit_per_kwh` | minimaal voordeel per geladen kWh (0 mag) | 0.03 |

Laden wordt alleen gepland als er **daarna** een moment is waarop `waarde × rendement − inkoopprijs` minstens het minimum is. Bij een negatieve importprijs wordt altijd geladen (als er ruimte is).

## Beperkingen

- Er wordt één keer vullen van de batterij binnen de bekende prijzen gepland.
- Zonne-opwek en huisverbruik worden niet voorspeld. Bij veel zon kan netladen dus onnodig zijn.
- De prijzen van morgen verschijnen pas in de middag.
- Getest met een nagebootste Home Assistant, nog niet op een echte installatie.

## Licentie

MIT, zie [LICENSE](LICENSE).
