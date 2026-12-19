import { escapeHtml, noticeFromQuery, safeJson } from '../html.js';
import { translate, fill } from '../../lib/i18n.js';
import { formatMoneyFromEur } from '../../lib/currencies.js';

const DEFAULT_UI = { lang: 'fr', currency: 'EUR', fxRates: null, t: (key) => translate('fr', key) };

const ICONS = {
  arrow: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>',
  check: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg>',
  qr: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17 20h3v-3"></path></svg>',
  phone: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12v20H6z"/><path d="M10 5h4M11 18h2"></path></svg>',
  globe: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"></path></svg>',
  sim: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 2h7l5 5v15H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"></path><path d="M14 2v6h5M9 12h6v6H9zM12 12v6M9 15h6"></path></svg>',
};

function countryFlag(countryCode) {
  const code = String(countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return code || '🌐';
  return String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0)));
}

function dataLabel(pkg, ui = DEFAULT_UI) {
  if (pkg.is_unlimited) return ui.t('unlimited_word');
  const mb = Number(pkg.data_mb || 0);
  const gbUnit = ui.lang === 'en' ? 'GB' : 'Go';
  const mbUnit = ui.lang === 'en' ? 'MB' : 'Mo';
  if (mb >= 1024 && mb % 1024 === 0) return `${mb / 1024} ${gbUnit}`;
  if (mb >= 1024) return `${(mb / 1024).toFixed(1).replace('.', ui.lang === 'en' ? '.' : ',')} ${gbUnit}`;
  if (mb > 0) return `${mb} ${mbUnit}`;
  return String(pkg.label || 'Forfait data').split(' — ')[0];
}

function pricePerGo(pkg, ui = DEFAULT_UI) {
  const mb = Number(pkg.data_mb || 0);
  if (pkg.is_unlimited || mb < 1024) return '';
  return `${formatMoneyFromEur(Math.round(Number(pkg.sale_price_cents) / (mb / 1024)), ui)} / ${ui.lang === 'en' ? 'GB' : 'Go'}`;
}

function validityLabel(packages, ui = DEFAULT_UI) {
  const days = packages.map((pkg) => Number(pkg.validity_days)).filter((day) => day > 0);
  if (!days.length) return ui.t('validity_according');
  const min = Math.min(...days);
  const max = Math.max(...days);
  return min === max ? `${min} ${ui.t('days_word')}` : fill(ui.t('validity_range'), { min, max });
}

function alerts({ notice, error }) {
  return `${notice ? `<div class="alert alert-success" role="status">${escapeHtml(notice)}</div>` : ''}
  ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}`;
}

function relatedCountryCard(destination, ui = DEFAULT_UI) {
  const name = ui.lang === 'en' ? (destination.name_en || destination.name_fr) : destination.name_fr;
  const price = destination.from_price_cents != null ? `${ui.t('from_word')} ${formatMoneyFromEur(destination.from_price_cents, ui)}` : ui.t('see_plans_btn');
  return `<a class="related-country-card" href="/esim/${escapeHtml(destination.slug)}">
    <span class="related-country-flag" aria-hidden="true">${escapeHtml(countryFlag(destination.country_code))}</span>
    <span class="related-country-body">
      <strong>${escapeHtml(name)}</strong>
      <span>${escapeHtml(price)}</span>
    </span>
    <span class="related-country-arrow" aria-hidden="true">${ICONS.arrow}</span>
  </a>`;
}

function absoluteUrl(baseUrl, pathname) {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  if (!base) return '';
  return `${base}${String(pathname || '/').startsWith('/') ? pathname : `/${pathname}`}`;
}

export function buildDestinationStructuredData({ destination, packages = [], ui = DEFAULT_UI, baseUrl = '' }) {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  if (!base || !destination?.slug) return null;
  const pageUrl = absoluteUrl(base, `/esim/${encodeURIComponent(destination.slug)}`);
  const displayName = ui.lang === 'en' ? (destination.name_en || destination.name_fr) : destination.name_fr;
  const summary = ui.lang === 'en' ? (destination.summary_en || destination.summary_fr) : destination.summary_fr;

  const offers = packages.map((pkg) => {
    const offer = {
      '@type': 'Offer',
      name: `${dataLabel(pkg, ui)} — ${Number(pkg.validity_days)} ${ui.t('days_word')}`,
      price: (Number(pkg.sale_price_cents || 0) / 100).toFixed(2),
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      url: pageUrl,
    };
    if (pkg.sku) offer.sku = String(pkg.sku);
    return offer;
  });

  const product = {
    '@type': 'Product',
    '@id': `${pageUrl}#product`,
    name: `eSIM ${displayName}`,
    url: pageUrl,
  };
  if (summary) product.description = String(summary);
  if (destination.region) product.category = String(destination.region);
  if (offers.length) product.offers = offers;

  const breadcrumb = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: ui.t('breadcrumb_home'), item: absoluteUrl(base, '/') },
      { '@type': 'ListItem', position: 2, name: ui.t('breadcrumb_destinations'), item: absoluteUrl(base, '/destinations') },
      { '@type': 'ListItem', position: 3, name: displayName, item: pageUrl },
    ],
  };

  const faqAnswer = (questionKey, answerText) => ({
    '@type': 'Question',
    name: ui.t(questionKey),
    acceptedAnswer: { '@type': 'Answer', text: answerText },
  });
  const faq = {
    '@type': 'FAQPage',
    mainEntity: [
      faqAnswer('faq1_q', ui.t('faq1_a')),
      faqAnswer('faq2_q', ui.t('faq2_a')),
      faqAnswer('faq3_q', ui.t('faq3_a')),
      faqAnswer('faq4_q', `${ui.t('faq4_a_pre')}${ui.t('faq4_link')}.`),
    ],
  };

  return { '@context': 'https://schema.org', '@graph': [product, breadcrumb, faq] };
}

function structuredDataScript({ destination, packages, ui, baseUrl }) {
  const data = buildDestinationStructuredData({ destination, packages, ui, baseUrl });
  if (!data) return '';
  return `<script type="application/ld+json">${safeJson(data)}</script>`;
}

export function destinationPage({ destination, packages, relatedDestinations = [], searchParams, ui = DEFAULT_UI, baseUrl = '' }) {
  const { notice, error } = noticeFromQuery(searchParams || new URLSearchParams(), ui.lang);
  const displayName = ui.lang === 'en' ? (destination.name_en || destination.name_fr) : destination.name_fr;
  const countryName = escapeHtml(displayName);
  const flag = escapeHtml(countryFlag(destination.country_code));
  const selected = packages[0] || null;
  const fromPrice = packages.length ? Math.min(...packages.map((pkg) => Number(pkg.sale_price_cents))) : null;
  const validity = validityLabel(packages, ui);
  const summary = ui.lang === 'en' ? (destination.summary_en || destination.summary_fr) : destination.summary_fr;

  const planOptions = packages.map((pkg, index) => {
    const data = dataLabel(pkg, ui);
    const perGo = pricePerGo(pkg, ui);
    const isSelected = index === 0;
    return `<label class="country-plan${isSelected ? ' is-selected' : ''}${pkg.is_demo ? ' demo-offer' : ''}" data-plan-option>
      <input class="country-plan-radio" type="radio" name="offre" value="${escapeHtml(pkg.sku)}"${isSelected ? ' checked' : ''}
        data-plan-input data-data="${escapeHtml(data)}" data-validity="${Number(pkg.validity_days)} ${escapeHtml(ui.t('days_word'))}"
        data-price="${escapeHtml(formatMoneyFromEur(pkg.sale_price_cents, ui))}" data-per-go="${escapeHtml(perGo)}" data-demo="${pkg.is_demo ? '1' : '0'}">
      <span class="plan-check" aria-hidden="true">${ICONS.check}</span>
      <span class="plan-main">
        <span class="plan-data-row">
          <strong>${escapeHtml(data)}</strong>
          ${pkg.is_demo ? `<span class="badge badge-demo">${escapeHtml(ui.t('demo_badge'))}</span>` : ''}
        </span>
        <span class="plan-validity">${Number(pkg.validity_days)} ${escapeHtml(ui.t('days_word'))}</span>
      </span>
      <span class="plan-price">
        <strong>${formatMoneyFromEur(pkg.sale_price_cents, ui)}</strong>
        ${perGo ? `<span>${escapeHtml(perGo)}</span>` : `<span>${escapeHtml(ui.t('price_of_plan'))}</span>`}
      </span>
    </label>`;
  }).join('');

  const purchaseBlock = packages.length ? `
    <div class="country-buy-grid">
      <div class="country-packages-panel">
        <form id="country-package-form" method="get" action="/commande" data-package-form>
          <fieldset class="country-package-fieldset">
            <legend class="sr-only">${escapeHtml(ui.t('choose_legend'))} ${countryName}</legend>
            <div class="plan-list-head">
              <span class="plan-type"><span aria-hidden="true"></span>${escapeHtml(ui.t('prepaid_plans'))}</span>
              <span class="small muted">${packages.length} ${escapeHtml(ui.t('offers_word'))}</span>
            </div>
            <div class="country-plan-list">${planOptions}</div>
          </fieldset>
        </form>
        <div class="compatibility-note" id="compatibilite">
          <span class="compatibility-icon" aria-hidden="true">${ICONS.phone}</span>
          <div>
            <strong>${escapeHtml(ui.t('compat_title'))}</strong>
            <p>${escapeHtml(ui.t('compat_text'))}</p>
          </div>
        </div>
      </div>

      <aside class="country-order-card" aria-labelledby="order-summary-title">
        <p class="order-card-kicker">${escapeHtml(ui.t('your_selection'))}</p>
        <div class="order-country">
          <span class="order-country-flag" aria-hidden="true">${flag}</span>
          <div><strong id="order-summary-title">eSIM ${countryName}</strong><span>${escapeHtml(ui.t('data_mobile_1dest'))}</span></div>
        </div>
        <dl class="order-plan-specs">
          <div><dt>${escapeHtml(ui.t('spec_data'))}</dt><dd data-summary-data>${escapeHtml(dataLabel(selected, ui))}</dd></div>
          <div><dt>${escapeHtml(ui.t('spec_validity'))}</dt><dd data-summary-validity>${Number(selected.validity_days)} ${escapeHtml(ui.t('days_word'))}</dd></div>
          <div><dt>${escapeHtml(ui.t('spec_delivery'))}</dt><dd>${escapeHtml(ui.t('qr_code_word'))}</dd></div>
        </dl>
        <div class="order-total" aria-live="polite"><span>${escapeHtml(ui.t('total_word'))}</span><strong data-summary-price>${formatMoneyFromEur(selected.sale_price_cents, ui)}</strong></div>
        <p class="order-per-go small muted" data-summary-per-go>${escapeHtml(pricePerGo(selected, ui))}</p>
        <button class="btn btn-primary btn-block btn-lg order-submit" type="submit" form="country-package-form" data-plan-submit>${escapeHtml(ui.t('choose_offer'))} ${ICONS.arrow}</button>
        <p class="order-next-step small muted">${escapeHtml(ui.t('next_step'))}</p>
        <ul class="order-reassurance">
          <li>${ICONS.check}<span>${escapeHtml(ui.t('guarantee_refund'))}</span></li>
        </ul>
        ${selected.is_demo ? `<p class="order-demo-note" data-summary-demo>${escapeHtml(ui.t('demo_note'))}</p>` : `<p class="order-demo-note" data-summary-demo hidden>${escapeHtml(ui.t('demo_note'))}</p>`}
      </aside>
    </div>` : `<div class="empty-state"><h2>${escapeHtml(ui.t('no_offer_title'))}</h2><p>${escapeHtml(ui.t('no_offer_text'))}</p><a class="btn btn-primary" href="/contact">${escapeHtml(ui.t('contact_support_btn'))}</a></div>`;

  return `
  ${structuredDataScript({ destination, packages, ui, baseUrl })}
  <section class="country-hero">
    <div class="container">
      <nav class="breadcrumb" aria-label="${escapeHtml(ui.t('breadcrumb_label'))}"><a href="/">${escapeHtml(ui.t('breadcrumb_home'))}</a><span aria-hidden="true">/</span><a href="/destinations">${escapeHtml(ui.t('breadcrumb_destinations'))}</a><span aria-hidden="true">/</span><span aria-current="page">${countryName}</span></nav>
      <div class="country-hero-panel">
        <div class="country-hero-copy">
          <div class="country-hero-badges">
            <span class="country-kicker">${escapeHtml(ui.t('travel_esim_kicker'))}</span>
            ${destination.region ? `<span class="country-region">${escapeHtml(destination.region)}</span>` : ''}
          </div>
          <h1>eSIM ${countryName}</h1>
          <p class="country-hero-lead">${escapeHtml(summary)}</p>
          <ul class="country-hero-facts">
            <li>${ICONS.check}<span>${escapeHtml(ui.t('no_sim_card'))}</span></li>
            <li>${ICONS.check}<span>${escapeHtml(ui.t('qr_to_install'))}</span></li>
            <li>${ICONS.check}<span>${escapeHtml(ui.t('keep_sim'))}</span></li>
          </ul>
          ${fromPrice != null ? `<div class="country-hero-action">
            <p>${escapeHtml(ui.t('from_word'))} <strong>${formatMoneyFromEur(fromPrice, ui)}</strong></p>
            <a class="btn btn-primary" href="#forfaits">${escapeHtml(ui.t('see_plans_btn'))} ${ICONS.arrow}</a>
          </div>` : ''}
        </div>
        <div class="country-visual" aria-hidden="true">
          <span class="country-visual-code">${escapeHtml(destination.country_code || 'eSIM')}</span>
          <span class="country-visual-orbit orbit-one"></span>
          <span class="country-visual-orbit orbit-two"></span>
          <div class="country-flag-disc"><span>${flag}</span></div>
          <div class="country-connection-card">
            <span class="connection-dot"></span>
            <div><strong>eSIM ${countryName}</strong><span>${escapeHtml(ui.t('spec_data'))} mobile</span></div>
            ${ICONS.sim}
          </div>
        </div>
      </div>
      ${alerts({ notice, error })}
      ${searchParams?.get('cancelled') === '1' ? `<div class="alert alert-info" role="status">${escapeHtml(ui.t('cancelled_notice'))}</div>` : ''}
    </div>
  </section>

  <nav class="country-anchor-nav" aria-label="${escapeHtml(ui.t('on_this_page'))}">
    <div class="container country-anchor-inner">
      <a href="#forfaits">${escapeHtml(ui.t('plans_anchor'))}</a>
      <a href="#installation">${escapeHtml(ui.t('installation_anchor'))}</a>
      <a href="#faq">${escapeHtml(ui.t('faq_anchor'))}</a>
    </div>
  </nav>

  <section class="section country-plans-section" id="forfaits" aria-labelledby="plans-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><h2 id="plans-title">${escapeHtml(ui.t('plans_title_prefix'))} ${countryName}</h2></div>
      </div>
      ${purchaseBlock}
    </div>
  </section>

  <section class="section section-alt country-details-section" id="details" aria-labelledby="details-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><h2 id="details-title">${escapeHtml(ui.t('details_title'))}</h2></div>
      </div>
      <div class="country-details-grid">
        <article class="country-info-card">
          <div class="country-info-card-head"><span>${ICONS.sim}</span><h3>${escapeHtml(ui.t('plan_details_title'))}</h3></div>
          <dl class="country-spec-list">
            <div><dt>${escapeHtml(ui.t('spec_destination'))}</dt><dd>${countryName}</dd></div>
            <div><dt>${escapeHtml(ui.t('spec_type'))}</dt><dd>${escapeHtml(ui.t('data_only'))}</dd></div>
            <div><dt>${escapeHtml(ui.t('spec_validity_label'))}</dt><dd>${escapeHtml(validity)}</dd></div>
            <div><dt>${escapeHtml(ui.t('spec_delivery_label'))}</dt><dd>${escapeHtml(ui.t('qr_after_payment'))}</dd></div>
          </dl>
        </article>
        <article class="country-info-card">
          <div class="country-info-card-head"><span>${ICONS.phone}</span><h3>${escapeHtml(ui.t('tech_title'))}</h3></div>
          <dl class="country-spec-list">
            <div><dt>${escapeHtml(ui.t('spec_device'))}</dt><dd>${escapeHtml(ui.t('spec_device_value'))}</dd></div>
            <div><dt>${escapeHtml(ui.t('spec_install'))}</dt><dd>${escapeHtml(ui.t('spec_install_value'))}</dd></div>
            <div><dt>${escapeHtml(ui.t('spec_roaming'))}</dt><dd>${escapeHtml(ui.t('spec_roaming_value'))}</dd></div>
            <div><dt>${escapeHtml(ui.t('spec_network'))}</dt><dd>${escapeHtml(ui.t('spec_network_value'))}</dd></div>
          </dl>
        </article>
      </div>
    </div>
  </section>

  <section class="section" id="installation" aria-labelledby="installation-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><h2 id="installation-title">${escapeHtml(ui.t('install_title'))}</h2></div>
      </div>
      <div class="country-steps-grid">
        <article class="country-step-card">
          <div class="country-step-visual"><span class="step-num">1</span>${ICONS.sim}</div>
          <h3>${escapeHtml(ui.t('step1_title'))}</h3>
          <p>${escapeHtml(ui.t('dest_step1_text'))}</p>
        </article>
        <article class="country-step-card">
          <div class="country-step-visual"><span class="step-num">2</span>${ICONS.qr}</div>
          <h3>${escapeHtml(ui.t('dest_step2_title'))}</h3>
          <p>${escapeHtml(ui.t('dest_step2_text'))}</p>
        </article>
        <article class="country-step-card">
          <div class="country-step-visual"><span class="step-num">3</span>${ICONS.globe}</div>
          <h3>${escapeHtml(ui.t('dest_step3_title'))}</h3>
          <p>${escapeHtml(ui.t('dest_step3_text'))}</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section section-alt" id="faq" aria-labelledby="faq-title">
    <div class="container faq-layout">
      <div class="faq-intro">
        <p class="eyebrow">${escapeHtml(ui.t('faq_eyebrow'))}</p>
        <h2 id="faq-title">${escapeHtml(ui.t('faq_title'))}</h2>
      </div>
      <div class="faq-list">
        <details class="faq">
          <summary>${escapeHtml(ui.t('faq1_q'))}</summary>
          <p>${escapeHtml(ui.t('faq1_a'))}</p>
        </details>
        <details class="faq">
          <summary>${escapeHtml(ui.t('faq2_q'))}</summary>
          <p>${escapeHtml(ui.t('faq2_a'))}</p>
        </details>
        <details class="faq">
          <summary>${escapeHtml(ui.t('faq3_q'))}</summary>
          <p>${escapeHtml(ui.t('faq3_a'))}</p>
        </details>
        <details class="faq">
          <summary>${escapeHtml(ui.t('faq4_q'))}</summary>
          <p>${escapeHtml(ui.t('faq4_a_pre'))}<a href="/legal/remboursement">${escapeHtml(ui.t('faq4_link'))}</a>.</p>
        </details>
        <p class="small">${escapeHtml(ui.t('another_question'))} <a href="/contact">${escapeHtml(ui.t('contact_support_btn'))}</a></p>
      </div>
    </div>
  </section>

  ${relatedDestinations.length ? `<section class="section related-countries-section" aria-labelledby="related-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><h2 id="related-title">${escapeHtml(ui.t('other_destinations'))}</h2></div>
        <a class="btn btn-ghost" href="/destinations">${escapeHtml(ui.t('all_destinations'))} ${ICONS.arrow}</a>
      </div>
      <div class="related-countries-grid">${relatedDestinations.map((d) => relatedCountryCard(d, ui)).join('')}</div>
    </div>
  </section>` : ''}

  ${packages.length ? `<div class="mobile-buy-bar" data-mobile-buy-bar>
    <div class="mobile-buy-summary"><span data-mobile-summary-plan>${escapeHtml(dataLabel(selected, ui))} · ${Number(selected.validity_days)} ${escapeHtml(ui.t('days_word'))}</span><strong data-summary-price>${formatMoneyFromEur(selected.sale_price_cents, ui)}</strong></div>
    <button class="btn btn-primary" type="submit" form="country-package-form" data-mobile-plan-submit>${escapeHtml(ui.t('choose_btn'))} ${ICONS.arrow}</button>
  </div>` : ''}`;
}
