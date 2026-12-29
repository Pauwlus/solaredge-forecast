const I18N = {
  en: {
    defaultTitle: 'SolarEdge Charge Forecast',
    chargingNow: 'Charging now',
    plannedHours: 'Planned: {hours}h',
    noChargeNeeded: 'No grid charge',
    batterySoc: 'Battery SoC',
    needed: 'Required',
    effMarkup: 'Eff. / Markup',
    hourlyPrice: 'Hourly price',
    expectedCharge: 'Expected SolarEdge charge',
    fetching: 'Fetching hourly price data...',
    noData: 'No price data available',
    batteryFull: 'Battery is full (100%)',
    profitable: 'Profitable: net gain € {net}/kWh (min € {min})',
    notProfitable: 'Spread too small (€ {net}/kWh < € {min})',
    tooltipCharge: '(Expected charge)',
    secGeneral: 'General & Entities',
    lblTitle: 'Card Title',
    lblLanguage: 'Language',
    langAuto: 'Auto (Home Assistant)',
    lblSoc: 'Battery SoC Entity (%)',
    lblPower: 'Battery Power Entity (W)',
    lblPrice: 'Hourly Price Entity',
    secBattery: 'Battery Specifications',
    lblCap: 'Usable Capacity (kWh)',
    lblMaxKw: 'Max Charge Power (kW)',
    lblEff: 'Round-trip Efficiency (%)',
    secTariff: 'SolarEdge Tariff Settings (€/kWh)',
    lblImportMarkup: 'Supplier Import Markup (€)',
    lblImportTax: 'Import Energy Tax (€)',
    lblExportMarkup: 'Export Fee / Deduction (€)',
    lblMinProfit: 'Min. Net Profit per kWh (€)',
    lblVat: 'Fetch prices including VAT'
  },
  nl: {
    defaultTitle: 'SolarEdge Laadvoorspelling',
    chargingNow: 'Laadt nu',
    plannedHours: 'Gepland: {hours}u',
    noChargeNeeded: 'Geen netlading',
    batterySoc: 'Batterij SoC',
    needed: 'Benodigd',
    effMarkup: 'Rend. / Opslag',
    hourlyPrice: 'Uurprijs',
    expectedCharge: 'Verwacht SolarEdge laden',
    fetching: 'Uurprijzen ophalen...',
    noData: 'Geen prijsdata beschikbaar',
    batteryFull: 'Batterij is vol (100%)',
    profitable: 'Rendabel: netto voordeel € {net}/kWh (min € {min})',
    notProfitable: 'Verschil te klein (€ {net}/kWh < € {min})',
    tooltipCharge: '(Verwacht laden)',
    secGeneral: 'Algemeen & Entiteiten',
    lblTitle: 'Kaarttitel',
    lblLanguage: 'Taal',
    langAuto: 'Automatisch (Home Assistant)',
    lblSoc: 'Batterij SoC Entiteit (%)',
    lblPower: 'Batterij Vermogen Entiteit (W)',
    lblPrice: 'Uurprijs Entiteit',
    secBattery: 'Batterij Specificaties',
    lblCap: 'Bruikbare Capaciteit (kWh)',
    lblMaxKw: 'Max. Laadvermogen (kW)',
    lblEff: 'Round-trip Efficiëntie (%)',
    secTariff: 'SolarEdge Tarief-instellingen (€/kWh)',
    lblImportMarkup: 'Inkoopopslag leverancier (€)',
    lblImportTax: 'Energiebelasting inkoop (€)',
    lblExportMarkup: 'Terugleveropslag / kosten (€)',
    lblMinProfit: 'Min. nettowinst per kWh (€)',
    lblVat: 'Prijzen inclusief BTW ophalen'
  }
};

function resolveLang(configLang, hass) {
  if (configLang && configLang !== 'auto' && I18N[configLang]) {
    return configLang;
  }
  const haLang = (hass?.language || navigator.language || 'en').slice(0, 2).toLowerCase();
  return I18N[haLang] ? haLang : 'en';
}

class SolarEdgeForecastCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._prices = [];
    this._lastFetch = 0;
    this._fetching = false;
  }

  static getConfigElement() {
    return document.createElement('solaredge-forecast-card-editor');
  }

  static getStubConfig() {
    return {
      title: '',
      language: 'auto',
      battery_soc_entity: 'sensor.14_schuur_solaredge_battery_state_of_energy',
      battery_power_entity: 'sensor.14_schuur_solaredge_battery_dc_power',
      price_entity: 'sensor.energyzero_today_energy_current_hour_price',
      battery_capacity_kwh: 14.55,
      max_charge_kw: 5.0,
      round_trip_efficiency: 88,
      import_markup: 0.024,
      import_tax: 0.0,
      export_markup: 0.0,
      include_vat: true,
      min_net_profit_per_kwh: 0.03
    };
  }

  setConfig(config) {
    if (!config.battery_soc_entity) {
      throw new Error('Please define battery_soc_entity');
    }
    this._config = {
      title: '',
      language: 'auto',
      battery_capacity_kwh: 14.55,
      max_charge_kw: 5.0,
      round_trip_efficiency: 88,
      import_markup: 0.024,
      import_tax: 0.0,
      export_markup: 0.0,
      include_vat: true,
      min_net_profit_per_kwh: 0.03,
      ...config
    };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const now = Date.now();
    if (!this._fetching && (now - this._lastFetch > 15 * 60 * 1000 || this._prices.length === 0)) {
      this._fetchPrices();
    } else {
      this._render();
    }
  }

  _t(key, vars = {}) {
    const lang = resolveLang(this._config?.language, this._hass);
    let str = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
    Object.entries(vars).forEach(([k, v]) => {
      str = str.replace(`{${k}}`, v);
    });
    return str;
  }

  async _fetchPrices() {
    if (!this._hass || this._fetching) return;
    this._fetching = true;

    try {
      const priceState = this._config.price_entity ? this._hass.states[this._config.price_entity] : null;
      if (priceState && priceState.attributes) {
        if (Array.isArray(priceState.attributes.prices) && priceState.attributes.prices.length > 0) {
          this._prices = priceState.attributes.prices.map(p => ({
            time: new Date(p.timestamp || p.time || p.start),
            price: Number(p.price ?? p.value)
          }));
          this._lastFetch = Date.now();
          this._fetching = false;
          this._render();
          return;
        }
        if (Array.isArray(priceState.attributes.raw_today)) {
          const today = priceState.attributes.raw_today || [];
          const tomorrow = priceState.attributes.raw_tomorrow || [];
          this._prices = [...today, ...tomorrow].map(p => ({
            time: new Date(p.start || p.time),
            price: Number(p.value ?? p.price)
          }));
          this._lastFetch = Date.now();
          this._fetching = false;
          this._render();
          return;
        }
      }

      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date(start.getTime() + 48 * 60 * 60 * 1000);

      const resp = await this._hass.callWS({
        type: 'call_service',
        domain: 'energyzero',
        service: 'get_energy_prices',
        service_data: {
          incl_vat: Boolean(this._config.include_vat),
          start: start.toISOString(),
          end: end.toISOString()
        },
        return_response: true
      });

      const list = resp?.response?.prices || [];
      if (list.length > 0) {
        this._prices = list.map(p => ({
          time: new Date(p.timestamp),
          price: Number(p.price)
        }));
        this._lastFetch = Date.now();
      }
    } catch (err) {
      const priceState = this._config.price_entity ? this._hass.states[this._config.price_entity] : null;
      if (priceState && !isNaN(Number(priceState.state))) {
        const nowHour = new Date();
        nowHour.setMinutes(0, 0, 0);
        this._prices = [{ time: nowHour, price: Number(priceState.state) }];
      }
    } finally {
      this._fetching = false;
      this._render();
    }
  }

  _calculateSchedule() {
    if (!this._hass || this._prices.length === 0) {
      return {
        hours: [],
        chargeTimestamps: new Set(),
        neededHours: 0,
        neededKwh: 0,
        willCharge: false,
        reason: this._t('noData')
      };
    }

    const socState = this._hass.states[this._config.battery_soc_entity];
    const soc = socState ? Math.max(0, Math.min(100, Number(socState.state) || 0)) : 20;
    const cap = Number(this._config.battery_capacity_kwh) || 14.55;
    const maxKw = Math.max(0.5, Number(this._config.max_charge_kw) || 5.0);
    const eff = Math.max(50, Math.min(100, Number(this._config.round_trip_efficiency) || 88)) / 100;

    const importMarkup = Number(this._config.import_markup) || 0;
    const importTax = Number(this._config.import_tax) || 0;
    const exportMarkup = Number(this._config.export_markup) || 0;
    const minProfit = Number(this._config.min_net_profit_per_kwh) || 0.03;

    const neededKwh = ((100 - soc) / 100) * cap;
    const neededHours = Math.ceil(neededKwh / maxKw);

    const now = new Date();
    now.setMinutes(0, 0, 0);

    const upcoming = this._prices
      .filter(p => p.time.getTime() >= now.getTime())
      .slice(0, 24)
      .map(p => {
        const effectiveBuy = p.price + importMarkup + importTax;
        const effectiveValue = p.price + importMarkup + importTax - exportMarkup;
        return { ...p, effectiveBuy, effectiveValue };
      });

    if (upcoming.length === 0 || neededHours <= 0) {
      return {
        hours: upcoming,
        chargeTimestamps: new Set(),
        neededHours: 0,
        neededKwh: 0,
        willCharge: false,
        reason: this._t('batteryFull'),
        soc
      };
    }

    const sortedByBuy = [...upcoming].sort((a, b) => a.effectiveBuy - b.effectiveBuy);
    const cheapestHours = sortedByBuy.slice(0, neededHours);
    const avgCheapBuy = cheapestHours.reduce((sum, h) => sum + h.effectiveBuy, 0) / cheapestHours.length;
    const maxPeakValue = Math.max(...upcoming.map(h => h.effectiveValue));

    const netBenefit = (maxPeakValue * eff) - avgCheapBuy;
    const willCharge = netBenefit >= minProfit;

    const chargeTimestamps = new Set();
    if (willCharge) {
      cheapestHours.forEach(h => chargeTimestamps.add(h.time.getTime()));
    }

    const reason = willCharge
      ? this._t('profitable', { net: netBenefit.toFixed(3), min: minProfit.toFixed(3) })
      : this._t('notProfitable', { net: netBenefit.toFixed(3), min: minProfit.toFixed(3) });

    return {
      hours: upcoming,
      chargeTimestamps,
      neededHours,
      neededKwh,
      willCharge,
      reason,
      soc
    };
  }

  _render() {
    if (!this._config || !this.shadowRoot) return;

    const { hours, chargeTimestamps, neededHours, neededKwh, willCharge, reason, soc } = this._calculateSchedule();
    const cardTitle = this._config.title && this._config.title.trim() !== ''
      ? this._config.title
      : this._t('defaultTitle');

    const batPowerState = this._config.battery_power_entity ? this._hass?.states[this._config.battery_power_entity] : null;
    const batPower = batPowerState ? Number(batPowerState.state) || 0 : 0;
    const isCurrentlyCharging = batPower > 500;

    let chartHtml = '';
    if (hours.length > 0) {
      const prices = hours.map(h => h.effectiveBuy);
      const minVal = Math.min(0, ...prices);
      const maxVal = Math.max(0.05, ...prices);
      const range = maxVal - minVal || 0.1;

      const bars = hours.map((h, idx) => {
        const ts = h.time.getTime();
        const isCharge = chargeTimestamps.has(ts);
        const isNow = idx === 0;
        const heightPct = Math.max(6, Math.round(((h.effectiveBuy - minVal) / range) * 100));
        const hourLabel = String(h.time.getHours()).padStart(2, '0');
        const barColor = isCharge ? '#10b981' : (isNow ? '#60a5fa' : '#3b82f6');
        const opacity = isCharge ? '1' : '0.65';
        const priceFormatted = h.effectiveBuy.toFixed(2);

        return `
          <div class="bar-col" title="${hourLabel}:00 — € ${h.effectiveBuy.toFixed(3)}/kWh ${isCharge ? this._t('tooltipCharge') : ''}">
            <div class="bar-price">${idx % 3 === 0 || isCharge ? priceFormatted : ''}</div>
            <div class="bar-track">
              <div class="bar-fill" style="height: ${heightPct}%; background: ${barColor}; opacity: ${opacity};"></div>
            </div>
            <div class="bar-label ${isNow ? 'now-label' : ''}">${hourLabel}</div>
          </div>
        `;
      }).join('');

      chartHtml = `<div class="chart">${bars}</div>`;
    } else {
      chartHtml = `<div class="empty">${this._t('fetching')}</div>`;
    }

    const badgeText = isCurrentlyCharging
      ? `⚡ ${this._t('chargingNow')} (${Math.round(batPower)} W)`
      : (willCharge ? this._t('plannedHours', { hours: neededHours }) : this._t('noChargeNeeded'));

    this.shadowRoot.innerHTML = `
      <style>
        ha-card {
          padding: 16px;
          color: var(--primary-text-color);
          background: var(--ha-card-background, var(--card-background-color, #1c1c1c));
          border-radius: var(--ha-card-border-radius, 12px);
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .title {
          font-size: 1.15rem;
          font-weight: 500;
        }
        .badge {
          padding: 4px 10px;
          border-radius: 12px;
          font-size: 0.78rem;
          font-weight: 600;
          background: ${isCurrentlyCharging ? 'rgba(16, 185, 129, 0.2)' : (willCharge ? 'rgba(59, 130, 246, 0.2)' : 'rgba(156, 163, 175, 0.2)')};
          color: ${isCurrentlyCharging ? '#10b981' : (willCharge ? '#60a5fa' : '#9ca3af')};
        }
        .summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 14px;
          background: rgba(255, 255, 255, 0.04);
          padding: 10px;
          border-radius: 8px;
          font-size: 0.85rem;
        }
        .stat-label {
          color: var(--secondary-text-color);
          font-size: 0.75rem;
        }
        .stat-val {
          font-weight: 600;
          font-size: 0.95rem;
          margin-top: 2px;
        }
        .chart {
          display: flex;
          align-items: flex-end;
          height: 150px;
          gap: 3px;
          padding-top: 16px;
          border-bottom: 1px solid var(--divider-color, rgba(255,255,255,0.12));
        }
        .bar-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          height: 100%;
          justify-content: flex-end;
          min-width: 0;
        }
        .bar-price {
          font-size: 0.62rem;
          color: var(--secondary-text-color);
          margin-bottom: 3px;
          white-space: nowrap;
        }
        .bar-track {
          width: 100%;
          flex: 1;
          display: flex;
          align-items: flex-end;
        }
        .bar-fill {
          width: 100%;
          border-radius: 3px 3px 0 0;
          transition: height 0.3s ease;
        }
        .bar-label {
          font-size: 0.68rem;
          color: var(--secondary-text-color);
          margin-top: 4px;
        }
        .now-label {
          color: #60a5fa;
          font-weight: 700;
        }
        .footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 10px;
          font-size: 0.76rem;
          color: var(--secondary-text-color);
        }
        .legend {
          display: flex;
          gap: 12px;
        }
        .dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-right: 4px;
        }
        .empty {
          padding: 32px;
          text-align: center;
          color: var(--secondary-text-color);
        }
      </style>
      <ha-card>
        <div class="header">
          <div class="title">${cardTitle}</div>
          <div class="badge">${badgeText}</div>
        </div>

        <div class="summary">
          <div>
            <div class="stat-label">${this._t('batterySoc')}</div>
            <div class="stat-val">${soc !== undefined ? soc + '%' : '-'}</div>
          </div>
          <div>
            <div class="stat-label">${this._t('needed')}</div>
            <div class="stat-val">${neededKwh.toFixed(1)} kWh (${neededHours}h)</div>
          </div>
          <div>
            <div class="stat-label">${this._t('effMarkup')}</div>
            <div class="stat-val">${this._config.round_trip_efficiency}% / +€${Number(this._config.import_markup).toFixed(3)}</div>
          </div>
        </div>

        ${chartHtml}

        <div class="footer">
          <div class="legend">
            <span><span class="dot" style="background:#3b82f6"></span>${this._t('hourlyPrice')}</span>
            <span><span class="dot" style="background:#10b981"></span>${this._t('expectedCharge')}</span>
          </div>
          <div>${reason}</div>
        </div>
      </ha-card>
    `;
  }

  getCardSize() {
    return 4;
  }
}

class SolarEdgeForecastCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
  }

  _t(key) {
    const lang = resolveLang(this._config?.language, this._hass);
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  _valueChanged(ev) {
    if (!this._config || !this._hass) return;
    const target = ev.target;
    const key = target.dataset.key;
    let value = target.type === 'checkbox' ? target.checked : target.value;
    if (target.type === 'number') {
      value = value === '' ? 0 : Number(value);
    }
    this._config = { ...this._config, [key]: value };
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: this._config },
      bubbles: true,
      composed: true
    }));
    if (key === 'language') {
      this._render();
    }
  }

  _render() {
    if (!this._config) return;
    const langVal = this._config.language || 'auto';
    this.innerHTML = `
      <style>
        .editor-grid { display: grid; gap: 10px; padding: 8px 0; font-family: var(--paper-font-body1_-_font-family); }
        .row { display: flex; flex-direction: column; gap: 4px; }
        .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        label { font-size: 0.85rem; font-weight: 500; color: var(--primary-text-color); }
        input[type="text"], input[type="number"], select {
          padding: 8px; border-radius: 6px; border: 1px solid var(--divider-color, #444);
          background: var(--card-background-color, #222); color: var(--primary-text-color);
        }
        .section { font-weight: 600; margin-top: 8px; border-bottom: 1px solid var(--divider-color, #444); padding-bottom: 4px; }
      </style>
      <div class="editor-grid">
        <div class="section">${this._t('secGeneral')}</div>
        <div class="row-2">
          <div class="row">
            <label>${this._t('lblTitle')}</label>
            <input type="text" data-key="title" value="${this._config.title || ''}" placeholder="${this._t('defaultTitle')}">
          </div>
          <div class="row">
            <label>${this._t('lblLanguage')}</label>
            <select data-key="language">
              <option value="auto" ${langVal === 'auto' ? 'selected' : ''}>${this._t('langAuto')}</option>
              <option value="en" ${langVal === 'en' ? 'selected' : ''}>English (en)</option>
              <option value="nl" ${langVal === 'nl' ? 'selected' : ''}>Nederlands (nl)</option>
            </select>
          </div>
        </div>
        <div class="row">
          <label>${this._t('lblSoc')}</label>
          <input type="text" data-key="battery_soc_entity" value="${this._config.battery_soc_entity || ''}">
        </div>
        <div class="row">
          <label>${this._t('lblPower')}</label>
          <input type="text" data-key="battery_power_entity" value="${this._config.battery_power_entity || ''}">
        </div>
        <div class="row">
          <label>${this._t('lblPrice')}</label>
          <input type="text" data-key="price_entity" value="${this._config.price_entity || ''}">
        </div>

        <div class="section">${this._t('secBattery')}</div>
        <div class="row-2">
          <div class="row">
            <label>${this._t('lblCap')}</label>
            <input type="number" step="0.05" data-key="battery_capacity_kwh" value="${this._config.battery_capacity_kwh ?? 14.55}">
          </div>
          <div class="row">
            <label>${this._t('lblMaxKw')}</label>
            <input type="number" step="0.1" data-key="max_charge_kw" value="${this._config.max_charge_kw ?? 5.0}">
          </div>
        </div>
        <div class="row">
          <label>${this._t('lblEff')}</label>
          <input type="number" step="1" data-key="round_trip_efficiency" value="${this._config.round_trip_efficiency ?? 88}">
        </div>

        <div class="section">${this._t('secTariff')}</div>
        <div class="row-2">
          <div class="row">
            <label>${this._t('lblImportMarkup')}</label>
            <input type="number" step="0.001" data-key="import_markup" value="${this._config.import_markup ?? 0.024}">
          </div>
          <div class="row">
            <label>${this._t('lblImportTax')}</label>
            <input type="number" step="0.001" data-key="import_tax" value="${this._config.import_tax ?? 0.0}">
          </div>
        </div>
        <div class="row-2">
          <div class="row">
            <label>${this._t('lblExportMarkup')}</label>
            <input type="number" step="0.001" data-key="export_markup" value="${this._config.export_markup ?? 0.0}">
          </div>
          <div class="row">
            <label>${this._t('lblMinProfit')}</label>
            <input type="number" step="0.005" data-key="min_net_profit_per_kwh" value="${this._config.min_net_profit_per_kwh ?? 0.03}">
          </div>
        </div>
        <div class="row">
          <label><input type="checkbox" data-key="include_vat" ${this._config.include_vat !== false ? 'checked' : ''}> ${this._t('lblVat')}</label>
        </div>
      </div>
    `;

    this.querySelectorAll('input, select').forEach(el => {
      el.addEventListener('change', (e) => this._valueChanged(e));
    });
  }
}

customElements.define('solaredge-forecast-card', SolarEdgeForecastCard);
customElements.define('solaredge-forecast-card-editor', SolarEdgeForecastCardEditor);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'solaredge-forecast-card',
  name: 'SolarEdge Forecast Card',
  description: 'Forecasts SolarEdge ToU charging windows based on dynamic hourly prices and tariff settings.'
});
