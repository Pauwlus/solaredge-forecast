/* SolarEdge Forecast Card 1.3.0 */
const DEFAULTS = {
  title: '', language: 'auto',
  battery_soc_entity: '', battery_power_entity: '', price_entity: '', energyzero_config_entry: '',
  price_source_incl_vat: false,
  import_type: 'dynamic_60', import_costs: 0.107, import_vat: 21, import_flat_price: 0.30,
  export_type: 'dynamic_60', export_use_import_costs: false, export_costs: 0, export_vat: 0, export_flat_price: 0.08,
  negative_optimisation: false, contract_start: '',
  discharge_mode: 'self',
  battery_capacity_kwh: 14.55, max_charge_kw: 5, max_discharge_kw: 5,
  round_trip_efficiency: 88, min_soc: 10, target_soc: 100, min_net_profit_per_kwh: 0.03
};

const I18N = {
  nl: {
    title: 'SolarEdge Laadvoorspelling', charging: 'Laadt nu', planned: 'Gepland: {h} u', none: 'Geen netlading',
    soc: 'Batterij SoC', gridKwh: 'Van het net', profit: 'Verwacht voordeel', now: 'Nu: inkoop € {i} · teruglevering € {e}',
    charge: 'Laden', discharge: 'Ontladen', noExport: 'Niet terugleveren', buyL: 'Inkoop', sellL: 'Teruglevering', idle: 'Geen actie gepland', windows: 'Laadmomenten', today: 'vandaag', tomorrow: 'morgen',
    noSoc: 'SoC-sensor niet beschikbaar: geen planning.', noData: 'Geen prijsdata.', loading: 'Prijzen ophalen…',
    fetchErr: 'Prijzen ophalen mislukt: {m}', noEz: 'Geen EnergyZero-integratie gevonden.',
    noTomorrow: 'Prijzen van morgen zijn nog niet bekend.', contract: 'Let op: je contract gaat pas in op {d}.',
    notProfitable: 'Geen moment waarop laden minstens € {min}/kWh oplevert.', full: 'Geen ruimte in de batterij.', example: 'Voorbeeld met fictieve gegevens. Kies je batterij-SoC-sensor.'
  },
  en: {
    title: 'SolarEdge Charge Forecast', charging: 'Charging now', planned: 'Planned: {h} h', none: 'No grid charge',
    soc: 'Battery SoC', gridKwh: 'From grid', profit: 'Expected gain', now: 'Now: import € {i} · export € {e}',
    charge: 'Charge', discharge: 'Discharge', noExport: 'Do not export', buyL: 'Import', sellL: 'Export', idle: 'Nothing planned', windows: 'Charge windows', today: 'today', tomorrow: 'tomorrow',
    noSoc: 'SoC sensor unavailable: no plan.', noData: 'No price data.', loading: 'Fetching prices…',
    fetchErr: 'Price fetch failed: {m}', noEz: 'No EnergyZero integration found.',
    noTomorrow: 'Tomorrow’s prices are not published yet.', contract: 'Note: your contract only starts on {d}.',
    notProfitable: 'No moment where charging gains at least € {min}/kWh.', full: 'No room in the battery.', example: 'Example with made-up data. Select your battery SoC sensor.'
  }
};

const LABELS = {
  title: ['Kaarttitel', 'Card title'], language: ['Taal', 'Language'],
  battery_soc_entity: ['Batterij SoC (%)', 'Battery SoC (%)'],
  battery_power_entity: ['Batterijvermogen (W of kW, + = laden)', 'Battery power (W or kW, + = charging)'],
  price_entity: ['Prijssensor met prijslijst (leeg = EnergyZero)', 'Price sensor with price list (empty = EnergyZero)'],
  energyzero_config_entry: ['EnergyZero-integratie (leeg = automatisch)', 'EnergyZero entry (empty = auto)'],
  price_source_incl_vat: ['Prijssensor is inclusief btw', 'Price sensor includes VAT'],
  import_type: ['Importeren: tarieftype', 'Import: tariff type'],
  import_costs: ['Importeren: aanvullende kosten (€/kWh, excl. btw)', 'Import: additional costs (€/kWh, excl. VAT)'],
  import_vat: ['Importeren: btw (%)', 'Import: VAT (%)'],
  import_flat_price: ['Importeren: vlak tarief, totaal (€/kWh)', 'Import: flat all-in price (€/kWh)'],
  export_type: ['Export: tarieftype', 'Export: tariff type'],
  export_use_import_costs: ['Export: gebruik kosten en btw van import', 'Export: use import costs and VAT'],
  export_costs: ['Export: aanvullende kosten (€/kWh)', 'Export: additional costs (€/kWh)'],
  export_vat: ['Export: btw (%)', 'Export: VAT (%)'],
  export_flat_price: ['Export: vlak tarief, totaal (€/kWh)', 'Export: flat all-in price (€/kWh)'],
  negative_optimisation: ['Negatieve tariefoptimalisatie', 'Negative tariff optimisation'],
  contract_start: ['Contract gaat in op', 'Contract start date'],
  discharge_mode: ['Batterijstroom gebruik je voor', 'Battery energy is used for'],
  battery_capacity_kwh: ['Bruikbare capaciteit (kWh)', 'Usable capacity (kWh)'],
  max_charge_kw: ['Max. laadvermogen (kW)', 'Max charge power (kW)'],
  max_discharge_kw: ['Max. ontlaadvermogen (kW)', 'Max discharge power (kW)'],
  round_trip_efficiency: ['Rendement laden + ontladen (%)', 'Round-trip efficiency (%)'],
  min_soc: ['Reserve (min. SoC %)', 'Reserve (min SoC %)'], target_soc: ['Laden tot (SoC %)', 'Charge up to (SoC %)'],
  min_net_profit_per_kwh: ['Min. voordeel per geladen kWh (€)', 'Min gain per charged kWh (€)']
};

const HOUR = 36e5;
const langOf = (cfg, hass) => (I18N[cfg?.language] ? cfg.language : String(hass?.language || 'en').startsWith('nl') ? 'nl' : 'en');
const num = (v, d) => (v === '' || v === null || v === undefined || isNaN(Number(v)) ? d : Number(v));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const parseTime = v => new Date(typeof v === 'string' ? v.replace(' ', 'T') : v).getTime();
const dayStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const hhmm = t => new Date(t).toTimeString().slice(0, 5);

/* Raw list -> sorted [{start, end, spot}] */
function toSlots(list, divide = 1) {
  const map = new Map();
  for (const p of list || []) {
    const start = parseTime(p.timestamp ?? p.time ?? p.start ?? p.from);
    const raw = p.price ?? p.value;
    if (!isNaN(start) && raw !== null && raw !== undefined && !isNaN(Number(raw))) map.set(start, Number(raw) / divide);
  }
  const s = [...map.entries()].sort((a, b) => a[0] - b[0]).map(([start, spot]) => ({ start, spot }));
  s.forEach((x, i) => {
    const gap = i + 1 < s.length ? s[i + 1].start - x.start : i ? x.start - s[i - 1].start : HOUR;
    x.end = x.start + Math.min(gap, HOUR);
  });
  return s;
}

function hourly(slots) {
  const g = new Map();
  for (const s of slots) {
    const h = Math.floor(s.start / HOUR) * HOUR;
    if (!g.has(h)) g.set(h, []);
    g.get(h).push(s.spot);
  }
  return [...g.entries()].map(([start, v]) => ({ start, end: start + HOUR, spot: v.reduce((a, b) => a + b, 0) / v.length }));
}

/* Same formula as mySolarEdge: (spot + costs) * (1 + VAT) */
function priceSlots(raw, c) {
  const hours = hourly(raw);
  const byHour = new Map(hours.map(h => [h.start, h.spot]));
  const grid = c.import_type === 'dynamic_15' ? raw : hours;
  const same = c.export_use_import_costs;
  const ic = num(c.import_costs, 0), iv = num(c.import_vat, 0) / 100;
  const ec = same ? ic : num(c.export_costs, 0), ev = same ? iv : num(c.export_vat, 0) / 100;
  return grid.map(s => {
    const expSpot = c.export_type === 'dynamic_15' ? s.spot : byHour.get(Math.floor(s.start / HOUR) * HOUR);
    return {
      ...s,
      buy: c.import_type === 'flat' ? num(c.import_flat_price, 0) : (s.spot + ic) * (1 + iv),
      sell: c.export_type === 'flat' ? num(c.export_flat_price, 0) : (expSpot + ec) * (1 + ev)
    };
  });
}

/* Single fill of the battery: each charge moment must precede the discharge moment it pays off in. */
function planSchedule(slots, c, soc, now) {
  const eff = clamp(num(c.round_trip_efficiency, 88), 50, 100) / 100;
  const one = Math.sqrt(eff);
  const cap = Math.max(0, num(c.battery_capacity_kwh, 14.55));
  const min = num(c.min_net_profit_per_kwh, 0.03);
  const hrs = s => (s.end - Math.max(s.start, now)) / HOUR;
  const up = slots.filter(s => s.end > now).map(s => ({
    ...s,
    value: c.discharge_mode === 'export' ? s.sell : s.buy,
    inCap: Math.max(0.1, num(c.max_charge_kw, 5)) * hrs(s),
    outCap: Math.max(0.1, num(c.max_discharge_kw, 5)) * hrs(s),
    chargeKwh: 0, dischargeKwh: 0,
    noExport: Boolean(c.negative_optimisation) && s.sell < 0
  }));
  let room = cap * Math.max(0, clamp(num(c.target_soc, 100), 0, 100) - soc) / 100;
  const hadRoom = room > 0.05;

  // Energy already stored claims the most valuable moments first
  let stored = cap * Math.max(0, soc - num(c.min_soc, 10)) / 100 * one;
  for (const s of [...up].sort((a, b) => b.value - a.value)) {
    if (stored <= 0 || s.value <= 0) break;
    const x = Math.min(stored, s.outCap);
    s.outCap -= x;
    stored -= x;
  }

  let profit = 0;
  const charge = (s, x) => { s.chargeKwh += x; s.inCap -= x; room -= x * one; };
  // Negative import price: you are paid to charge
  for (const s of up.filter(s => s.buy < 0).sort((a, b) => a.buy - b.buy)) {
    const x = Math.min(s.inCap, room / one);
    if (x > 0.01) { charge(s, x); profit += -s.buy * x; }
  }

  const pairs = [];
  up.forEach((a, i) => up.slice(i + 1).forEach(b => {
    const margin = b.value * eff - a.buy;
    if (margin >= min && margin > 0) pairs.push({ a, b, margin });
  }));
  pairs.sort((p, q) => q.margin - p.margin || p.a.buy - q.a.buy);
  for (const { a, b, margin } of pairs) {
    if (room <= 0.01) break;
    if (a.dischargeKwh || b.chargeKwh) continue;
    const x = Math.min(a.inCap, room / one, b.outCap / eff);
    if (x <= 0.01) continue;
    charge(a, x);
    b.outCap -= x * eff;
    b.dischargeKwh += x * eff;
    profit += margin * x;
  }
  const chargeSlots = up.filter(s => s.chargeKwh > 0);
  return {
    slots: up, chargeSlots, profit, hadRoom,
    gridKwh: chargeSlots.reduce((t, s) => t + s.chargeKwh, 0),
    hours: chargeSlots.reduce((t, s) => t + hrs(s), 0)
  };
}

/* Made-up day-ahead curve for the card picker, used while no SoC sensor is set */
function exampleSlots(now) {
  const curve = [6,5,4,3,3,5,11,16,14,9,5,3,2,2,3,6,11,19,26,24,18,13,10,8];
  const first = Math.floor(now / HOUR) * HOUR;
  return Array.from({ length: 30 }, (_, i) => {
    const start = first + i * HOUR;
    return { start, end: start + HOUR, spot: curve[new Date(start).getHours()] / 100 };
  });
}

class SolarEdgeForecastCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._selected = null;
    this.shadowRoot.addEventListener?.('click', ev => this._onClick(ev));
    this.shadowRoot.addEventListener?.('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this._onClick(ev); }
    });
    this._reset();
  }

  _onClick(ev) {
    const el = ev.target.closest?.('[data-entity],[data-slot],[data-step]');
    if (!el) return;
    const { entity, slot, step } = el.dataset;
    if (entity) {
      this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: entity }, bubbles: true, composed: true }));
      return;
    }
    if (slot) {
      this._selected = this._selected === Number(slot) ? null : Number(slot);
    } else {
      const i = this._starts.indexOf(this._selected) + Number(step);
      this._selected = this._starts[clamp(i, 0, this._starts.length - 1)];
    }
    this._render();
  }

  static getConfigElement() { return document.createElement('solaredge-forecast-card-editor'); }

  static getStubConfig(hass) {
    const soc = Object.keys(hass?.states || {}).find(e => /solaredge.*(state_of_energy|state_of_charge)/.test(e));
    return { battery_soc_entity: soc || '' };
  }

  _reset() { this._raw = []; this._attempt = 0; this._error = ''; this._day = ''; this._sig = ''; this._busy = false; this._gen = (this._gen || 0) + 1; }

  setConfig(config) {
    this._config = { ...DEFAULTS, ...config };
    this._reset();
    if (this._hass) this.hass = this._hass; else this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const c = this._config;
    if (!c) return;
    const now = Date.now();
    if (!c.battery_soc_entity) {
      const demoSig = `demo|${hass.language}|${Math.floor(now / HOUR)}`;
      if (demoSig !== this._sig) { this._sig = demoSig; this._render(); }
      return;
    }
    const wait = (this._error || !this._raw.length ? 5 : 15) * 60000;
    if (!this._busy && (now - this._attempt > wait || this._day !== dayStr(new Date()))) this._fetch();
    // Only redraw when something relevant changed
    const st = id => hass.states[id]?.state;
    const sig = [st(c.battery_soc_entity), st(c.battery_power_entity), hass.language, Math.floor(now / 300000)].join('|');
    if (sig !== this._sig) { this._sig = sig; this._render(); }
  }

  _t(key, vars = {}) {
    let s = I18N[langOf(this._config, this._hass)][key] || key;
    for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  }

  async _fetch() {
    const c = this._config, hass = this._hass, gen = this._gen;
    if (c.import_type === 'flat' && c.export_type === 'flat') {
      const t = new Date(); t.setMinutes(0, 0, 0);
      this._raw = Array.from({ length: 24 }, (_, i) => ({ start: +t + i * HOUR, end: +t + (i + 1) * HOUR, spot: 0 }));
      this._attempt = Date.now(); this._day = dayStr(t);
      return;
    }
    this._busy = true;
    this._attempt = Date.now();
    this._day = dayStr(new Date());
    try {
      const a = (c.price_entity && hass.states[c.price_entity]?.attributes) || {};
      const list = a.prices?.length ? a.prices : a.raw_today?.length ? [...a.raw_today, ...(a.raw_tomorrow || [])] : null;
      let raw;
      if (list) {
        raw = toSlots(list, c.price_source_incl_vat ? 1 + num(c.import_vat, 21) / 100 : 1);
      } else {
        if (c.price_entity) throw new Error(`${c.price_entity}: no prices / raw_today attribute`);
        raw = toSlots(await this._energyZero());
      }
      if (gen !== this._gen) return;
      this._raw = raw;
      this._error = '';
    } catch (err) {
      if (gen !== this._gen) return;
      this._error = err?.message || String(err);
    }
    this._busy = false;
    this._render();
  }

  async _energyZero() {
    const c = this._config, hass = this._hass;
    let entry = c.energyzero_config_entry;
    if (!entry) {
      const entries = await hass.callWS({ type: 'config_entries/get', domain: 'energyzero' });
      entry = entries?.[0]?.entry_id;
      if (!entry) throw new Error(this._t('noEz'));
    }
    const quarter = c.import_type === 'dynamic_15' || c.export_type === 'dynamic_15';
    const day = async offset => {
      const d = new Date(); d.setDate(d.getDate() + offset);
      const data = { config_entry: entry, incl_vat: false, start: `${dayStr(d)} 00:00:00`, end: `${dayStr(d)} 23:59:59` };
      if (quarter) data.interval = 'quarter'; // only sent when needed: older HA versions reject it
      const r = await hass.callWS({ type: 'call_service', domain: 'energyzero', service: 'get_energy_prices', service_data: data, return_response: true });
      return r?.response?.prices || [];
    };
    const today = await day(0);
    const tomorrow = await day(1).catch(() => []); // not published until the afternoon
    return [...today, ...tomorrow];
  }

  _render() {
    if (!this._config || !this.shadowRoot) return;
    const c = this._config, states = this._hass?.states || {}, now = Date.now();
    const socRaw = states[c.battery_soc_entity]?.state;
    const demo = !c.battery_soc_entity;
    const soc = demo ? 35 : socRaw === undefined || socRaw === '' || isNaN(Number(socRaw)) ? null : clamp(Number(socRaw), 0, 100);
    const all = priceSlots(demo ? exampleSlots(now) : this._raw, c);
    const plan = planSchedule(all, c, soc ?? 100, now);
    const p = states[c.battery_power_entity];
    const watt = p ? num(p.state, 0) * (p.attributes?.unit_of_measurement === 'kW' ? 1000 : 1) : 0;
    const badge = watt > 100 ? `⚡ ${this._t('charging')} (${Math.round(watt)} W)`
      : plan.gridKwh ? this._t('planned', { h: Math.round(plan.hours * 100) / 100 }) : this._t('none');

    const notes = [];
    if (demo) notes.push(this._t('example'));
    else if (this._error) notes.push(this._t('fetchErr', { m: this._error }));
    if (soc === null) notes.push(this._t('noSoc'));
    else if (plan.slots.length && !plan.hadRoom) notes.push(this._t('full'));
    else if (plan.slots.length && !plan.gridKwh) notes.push(this._t('notProfitable', { min: num(c.min_net_profit_per_kwh, 0.03).toFixed(3) }));
    const midnight = new Date().setHours(24, 0, 0, 0);
    if (plan.slots.length && !plan.slots.some(s => s.start >= midnight) && c.import_type !== 'flat') notes.push(this._t('noTomorrow'));
    if (c.contract_start && c.contract_start > dayStr(new Date())) notes.push(this._t('contract', { d: c.contract_start }));

    // Merge adjacent charge slots into windows
    const windows = [];
    for (const s of plan.chargeSlots) {
      const last = windows[windows.length - 1];
      const from = Math.max(s.start, now);
      if (last && last.end === s.start) last.end = s.end; else windows.push({ from, end: s.end });
    }
    const winText = windows.map(w => `${this._t(w.from < midnight ? 'today' : 'tomorrow')} ${hhmm(w.from)}–${hhmm(w.end)}`).join(', ');

    const max = Math.max(0.05, ...plan.slots.map(s => s.buy)), min = Math.min(0, ...plan.slots.map(s => s.buy));
    this._starts = plan.slots.map(s => s.start);
    const sel = plan.slots.find(s => s.start === this._selected);
    const link = id => (id && states[id] ? ` data-entity="${esc(id)}" role="button" tabindex="0"` : '');
    const detail = sel ? `<div class="detail small">
        <button data-step="-1" aria-label="previous">‹</button>
        <div><b>${this._t(sel.start < midnight ? 'today' : 'tomorrow')} ${hhmm(sel.start)}–${hhmm(sel.end)}</b><br>
        ${this._t('buyL')} € ${sel.buy.toFixed(3)} · ${this._t('sellL')} € ${sel.sell.toFixed(3)}<br>
        ${sel.chargeKwh ? `${this._t('charge')} ${sel.chargeKwh.toFixed(1)} kWh · € ${(sel.chargeKwh * sel.buy).toFixed(2)}`
          : sel.dischargeKwh ? `${this._t('discharge')} ${sel.dischargeKwh.toFixed(1)} kWh` : this._t('idle')}${sel.noExport ? ` · ${this._t('noExport')}` : ''}</div>
        <button data-step="1" aria-label="next">›</button>
      </div>` : '';
    const bars = plan.slots.map(s => {
      const d = new Date(s.start);
      const cls = s.chargeKwh ? 'ch' : s.dischargeKwh ? 'dis' : '';
      const tip = `${hhmm(s.start)} — € ${s.buy.toFixed(3)} / € ${s.sell.toFixed(3)}${s.chargeKwh ? ` · ${this._t('charge')} ${s.chargeKwh.toFixed(1)} kWh` : ''}${s.noExport ? ` · ${this._t('noExport')}` : ''}`;
      const label = d.getMinutes() === 0 && d.getHours() % 6 === 0 ? String(d.getHours()).padStart(2, '0') : '';
      return `<div class="col${s === sel ? ' sel' : ''}" data-slot="${s.start}" title="${esc(tip)}"><div class="track"><div class="bar ${cls}${s.noExport ? ' nx' : ''}" style="height:${Math.max(4, (s.buy - min) / (max - min) * 100)}%"></div></div><div class="lbl">${label}</div></div>`;
    }).join('');

    const cur = plan.slots[0];
    this.shadowRoot.innerHTML = `<style>
      ha-card{padding:16px;color:var(--primary-text-color)}
      .head,.legend{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
      .title{font-size:1.15rem;font-weight:500}.badge{padding:4px 10px;border-radius:12px;font-size:.78rem;font-weight:600;background:var(--secondary-background-color)}
      .sum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0;padding:10px;border-radius:8px;background:var(--secondary-background-color)}
      .k,.small,.lbl{font-size:.75rem;color:var(--secondary-text-color)}.v{font-weight:600}
      .chart{display:flex;height:140px;gap:1px}.col{flex:1;min-width:0;display:flex;flex-direction:column}
      .track{flex:1;display:flex;align-items:flex-end}.bar{width:100%;background:#3b82f6;opacity:.6;border-radius:2px 2px 0 0}
      .bar.ch,.dot.ch{background:#10b981;opacity:1}.bar.dis,.dot.dis{background:#f59e0b;opacity:1}.bar.nx,.dot.nx{background:#ef4444}
      .lbl{height:1.1em;white-space:nowrap;overflow:visible}.legend{justify-content:flex-start;margin:6px 0}
      [data-entity],.col{cursor:pointer}.col.sel{background:var(--divider-color)}
      .detail{display:flex;gap:10px;align-items:center;justify-content:space-between;text-align:center;margin:6px 0;padding:8px;border-radius:8px;background:var(--secondary-background-color)}
      .detail button{font-size:1.4rem;min-width:40px;min-height:40px;border:0;background:none;color:inherit;cursor:pointer}
      .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px}
    </style><ha-card>
      <div class="head"><div class="title">${esc(c.title || this._t('title'))}</div><div class="badge"${link(c.battery_power_entity)}>${badge}</div></div>
      <div class="sum">
        <div${link(c.battery_soc_entity)}><div class="k">${this._t('soc')}</div><div class="v">${soc === null ? '–' : Math.round(soc) + ' %'}</div></div>
        <div><div class="k">${this._t('gridKwh')}</div><div class="v">${plan.gridKwh.toFixed(1)} kWh</div></div>
        <div><div class="k">${this._t('profit')}</div><div class="v">€ ${plan.profit.toFixed(2)}</div></div>
      </div>
      ${plan.slots.length ? `<div class="chart">${bars}</div>` : `<div class="small">${this._t(this._busy ? 'loading' : 'noData')}</div>`}
      ${detail}
      <div class="legend small"><span><i class="dot ch"></i>${this._t('charge')}</span><span><i class="dot dis"></i>${this._t('discharge')}</span>${c.negative_optimisation ? `<span><i class="dot nx"></i>${this._t('noExport')}</span>` : ''}</div>
      ${winText ? `<div class="small"><b>${this._t('windows')}:</b> ${winText}</div>` : ''}
      ${cur ? `<div class="small"${link(c.price_entity)}>${this._t('now', { i: cur.buy.toFixed(3), e: cur.sell.toFixed(3) })}</div>` : ''}
      ${notes.map(n => `<div class="small">${esc(n)}</div>`).join('')}
    </ha-card>`;
  }

  getCardSize() { return 5; }
}

class SolarEdgeForecastCardEditor extends HTMLElement {
  setConfig(config) { this._config = { ...config }; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }

  _schema(c, nl) {
    const opts = list => ({ select: { mode: 'dropdown', options: list.map(([value, a, b]) => ({ value, label: nl ? a : b })) } });
    const types = opts([['dynamic_15', 'Dynamisch 15 minuten', 'Dynamic 15 minutes'], ['dynamic_60', 'Dynamisch 60 minuten', 'Dynamic 60 minutes'], ['flat', 'Vlak', 'Flat']]);
    const f = (name, selector) => ({ name, selector });
    const n = (name, step) => f(name, { number: { mode: 'box', step } });
    const b = name => f(name, { boolean: {} });
    const sensor = name => f(name, { entity: { domain: 'sensor' } });
    return [
      f('title', { text: {} }), f('language', opts([['auto', 'Automatisch', 'Auto'], ['nl', 'Nederlands', 'Dutch'], ['en', 'Engels', 'English']])),
      sensor('battery_soc_entity'), sensor('battery_power_entity'), sensor('price_entity'),
      ...(c.price_entity ? [b('price_source_incl_vat')] : [f('energyzero_config_entry', { config_entry: { integration: 'energyzero' } })]),
      f('import_type', types),
      ...(c.import_type === 'flat' ? [n('import_flat_price', 0.001)] : [n('import_costs', 0.001), n('import_vat', 1)]),
      f('export_type', types),
      ...(c.export_type === 'flat' ? [n('export_flat_price', 0.001)]
        : [b('export_use_import_costs'), ...(c.export_use_import_costs ? [] : [n('export_costs', 0.001), n('export_vat', 1)])]),
      b('negative_optimisation'), f('contract_start', { date: {} }),
      f('discharge_mode', opts([['self', 'Eigen verbruik', 'Self-consumption'], ['export', 'Terugleveren aan het net', 'Export to grid']])),
      n('battery_capacity_kwh', 0.05), n('max_charge_kw', 0.1), n('max_discharge_kw', 0.1),
      n('round_trip_efficiency', 1), n('min_soc', 1), n('target_soc', 1), n('min_net_profit_per_kwh', 0.005)
    ];
  }

  _render() {
    if (!this._config || !this._hass) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.addEventListener('value-changed', ev => {
        ev.stopPropagation();
        this._config = { ...this._config, ...ev.detail.value };
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config }, bubbles: true, composed: true }));
        this._render();
      });
      this.appendChild(this._form);
    }
    const data = { ...DEFAULTS, ...this._config };
    const nl = langOf(data, this._hass) === 'nl';
    this._form.hass = this._hass;
    this._form.data = data;
    this._form.schema = this._schema(data, nl);
    this._form.computeLabel = s => LABELS[s.name]?.[nl ? 0 : 1] || s.name;
  }
}

if (!customElements.get('solaredge-forecast-card')) {
  customElements.define('solaredge-forecast-card', SolarEdgeForecastCard);
  customElements.define('solaredge-forecast-card-editor', SolarEdgeForecastCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'solaredge-forecast-card', name: 'SolarEdge Forecast Card', preview: true, documentationURL: 'https://github.com/Pauwlus/solaredge-forecast', description: 'Forecasts battery grid-charging moments from dynamic prices and tariff settings.' });
}
if (typeof module !== 'undefined') module.exports = { exampleSlots, toSlots, priceSlots, planSchedule, DEFAULTS };
