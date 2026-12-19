// Devises supportées (8) et conversion depuis la base EUR du catalogue.
// Taux par défaut = unités de devise par 1 EUR, table manuelle modifiable
// via les réglages DB (clés fx_per_eur_<code>, décimal) ; zéro décimale JPY/XOF.

export const CURRENCIES = {
  EUR: { decimals: 2 },
  USD: { decimals: 2 },
  GBP: { decimals: 2 },
  CAD: { decimals: 2 },
  JPY: { decimals: 0 },
  CNY: { decimals: 2 },
  XOF: { decimals: 0 },
  AED: { decimals: 2 },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES);

// Taux initiaux manuels (unités par 1 EUR) — à actualiser dans les réglages.
export const DEFAULT_FX_PER_EUR = {
  EUR: 1,
  USD: 1.08,
  GBP: 0.85,
  CAD: 1.48,
  JPY: 170,
  CNY: 7.9,
  XOF: 655.957,
  AED: 3.97,
};

export function resolveCurrency(value) {
  const code = String(value || '').trim().toUpperCase();
  return CURRENCIES[code] ? code : 'EUR';
}

export function getFxRates(db) {
  const rates = { ...DEFAULT_FX_PER_EUR };
  try {
    const rows = db.prepare("SELECT key, value FROM settings WHERE key LIKE 'fx_per_eur_%'").all();
    for (const row of rows) {
      const code = String(row.key).slice('fx_per_eur_'.length).toUpperCase();
      const value = Number(row.value);
      if (CURRENCIES[code] && Number.isFinite(value) && value > 0) rates[code] = value;
    }
  } catch {
    // Base sans table settings (tests partiels) : défauts du code.
  }
  rates.EUR = 1;
  return rates;
}

export function convertEurCentsToMinor(eurCents, code, fxRates = null) {
  const currency = resolveCurrency(code);
  const rate = Number(fxRates?.[currency] ?? DEFAULT_FX_PER_EUR[currency] ?? 1) || 1;
  const decimals = CURRENCIES[currency].decimals;
  return Math.round(((Number(eurCents) || 0) / 100) * rate * (10 ** decimals));
}

function localeFor(lang) {
  return lang === 'en' ? 'en-US' : 'fr-FR';
}

export function formatMoneyFromEur(eurCents, ui = {}) {
  const code = resolveCurrency(ui.currency);
  const decimals = CURRENCIES[code].decimals;
  const minor = convertEurCentsToMinor(eurCents, code, ui.fxRates);
  return new Intl.NumberFormat(localeFor(ui.lang), { style: 'currency', currency: code })
    .format(minor / (10 ** decimals));
}

export function formatMoneyMinor(minor, code, lang = 'fr') {
  const currency = resolveCurrency(code);
  const decimals = CURRENCIES[currency].decimals;
  return new Intl.NumberFormat(localeFor(lang), { style: 'currency', currency })
    .format((Number(minor) || 0) / (10 ** decimals));
}
