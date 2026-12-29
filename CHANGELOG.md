# Changelog

## 1.1.0
### Opgelost
- EnergyZero: `config_entry` wordt meegestuurd, prijzen worden per dag opgehaald.
- Geen eindeloze herhaalde aanroepen meer na een fout; de fout staat op de kaart.
- SoC `unavailable` geldt niet meer als 0%.
- Laden wordt alleen gepland vóór het moment waarop het rendeert; per moment getoetst.
- Kwartierprijzen worden correct als kwartieren verwerkt.
- Minimale winst 0 is mogelijk.
- `frontend` toegevoegd aan de dependencies; release-workflow toegevoegd.

### Nieuw
- Tariefvelden zoals in mySolarEdge (import/export, btw, tarieftype, negatieve tariefoptimalisatie, ingangsdatum).
- Keuze eigen verbruik of terugleveren, reserve-SoC, laaddoel, ontlaadvermogen.
- Editor met entiteitkiezers; leesbaar in licht en donker thema.

### Let op bij upgraden
- `import_markup`, `import_tax`, `export_markup` en `include_vat` vervallen. Stel de tarieven opnieuw in.

## 1.0.0
- Initial release of SolarEdge Forecast integration and Lovelace card.
- Automatic registration of `custom:solaredge-forecast-card` without manual dashboard resources.
- Full support for EnergyZero / dynamic hourly prices, battery specifications, and SolarEdge tariff markups/taxes.
- Built-in visual configuration editor and bilingual support (`en` and `nl`).
