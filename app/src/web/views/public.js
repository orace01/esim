import { escapeHtml, noticeFromQuery, safeJson } from '../html.js';
import { translate, fill } from '../../lib/i18n.js';
import { formatMoneyFromEur, formatMoneyMinor } from '../../lib/currencies.js';

export { destinationPage } from './destination.js';

const DEFAULT_UI = { lang: 'fr', currency: 'EUR', fxRates: null, t: (key) => translate('fr', key) };

function alerts({ notice, error }) {
  return `${notice ? `<div class="alert alert-success" role="status">${escapeHtml(notice)}</div>` : ''}
  ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}`;
}

const ICONS = {
  search: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.2-3.2"></path></svg>',
  check: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg>',
  globe: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"></path></svg>',
  arrow: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>',
};

export function localizedName(dest, lang = 'fr') {
  if (!dest) return '';
  return lang === 'en' ? (dest.name_en || dest.name_fr || '') : (dest.name_fr || dest.name_en || '');
}

function destinationCard(dest, ui = DEFAULT_UI) {
  const name = localizedName(dest, ui.lang);
  const from = dest.from_price_cents != null ? `${ui.t('from_word')} ${formatMoneyFromEur(dest.from_price_cents, ui)}` : ui.t('soon_available');
  return `<article class="card destination-card">
    <div class="destination-head">
      <span class="flag-code" aria-hidden="true">${escapeHtml(dest.country_code || '')}</span>
      <span class="muted small">${escapeHtml(dest.region || '')}</span>
    </div>
    <h3><a href="/esim/${escapeHtml(dest.slug)}">eSIM ${escapeHtml(name)}</a></h3>
    <div class="destination-foot">
      <p class="price-line"><strong>${escapeHtml(from)}</strong> <span class="muted small">· ${Number(dest.package_count || 0)} ${escapeHtml(ui.t('offers_word'))}</span></p>
      <a class="card-arrow" href="/esim/${escapeHtml(dest.slug)}" aria-label="${escapeHtml(ui.t('see_plans'))} eSIM ${escapeHtml(name)}" data-destination-arrow>${ICONS.arrow}</a>
    </div>
  </article>`;
}

function destinationsUrl({ q = '', region = '', tri = '' } = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (region) params.set('region', region);
  if (tri) params.set('tri', tri);
  const search = params.toString();
  return `/destinations${search ? `?${search}` : ''}`;
}

export function homePage({ destinations, regions = [], searchParams, user, ui = DEFAULT_UI }) {
  const { notice, error } = noticeFromQuery(searchParams, ui.lang);
  const popular = destinations.slice(0, 12);
  const quick = destinations.slice(0, 5);
  const total = regions.reduce((sum, r) => sum + Number(r.count || 0), 0) || destinations.length;
  const searchIndex = destinations.map((d) => ({
    slug: d.slug,
    name: localizedName(d, ui.lang),
    nameEn: d.name_en || '',
    code: d.country_code || '',
    region: d.region || '',
    from: d.from_price_cents != null ? formatMoneyFromEur(d.from_price_cents, ui) : '',
    packages: Number(d.package_count || 0),
  }));
  return `
  <section class="hero">
    <div class="container hero-inner">
      <div class="hero-badge-row">
        <span class="pill-badge">${ICONS.globe}<span>${escapeHtml(ui.t('badge_esim'))}</span></span>
      </div>
      <h1 class="hero-title">${ui.lang === 'en' ? 'Your data eSIM,<br class="hide-sm"> ready before you leave.' : 'Votre eSIM data,<br class="hide-sm"> prête avant le départ.'}</h1>
      <p class="lead hero-lead">${escapeHtml(ui.t('hero_lead'))}</p>
      <form class="search-form search-pill" method="get" action="/destinations" role="search" data-destination-search data-destinations="${escapeHtml(safeJson(searchIndex))}">
        <label class="sr-only" for="destination-search">${escapeHtml(ui.t('search_where'))}</label>
        <span class="search-icon" aria-hidden="true">${ICONS.search}</span>
        <input id="destination-search" name="q" type="search" placeholder="${escapeHtml(ui.t('search_where'))}" maxlength="80" autocomplete="off" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="destination-suggestions" aria-autocomplete="list" aria-haspopup="listbox">
        <button class="btn btn-accent search-submit" type="submit">${escapeHtml(ui.t('search_button'))}</button>
        <div class="search-suggestions" id="destination-suggestions" role="listbox" aria-label="${escapeHtml(ui.t('suggested_destinations'))}" data-search-suggestions hidden></div>
      </form>
      <div class="quick-destinations">
        <span class="small muted">${escapeHtml(ui.t('popular_word'))}</span>
        ${quick.map((d) => `<a class="chip" href="/esim/${escapeHtml(d.slug)}">${escapeHtml(localizedName(d, ui.lang))}</a>`).join('')}
      </div>
      <p class="hero-guarantee">${ICONS.check}<span>${escapeHtml(ui.t('guarantee_refund'))}</span></p>
    </div>
  </section>

  <section class="section section-alt" id="comment-ca-marche" aria-labelledby="titre-comment">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="eyebrow">${escapeHtml(ui.t('steps_eyebrow'))}</p>
          <h2 id="titre-comment">${escapeHtml(ui.t('steps_title'))}</h2>
        </div>
      </div>
      <div class="grid-3">
        <article class="card step-card">
          <span class="step-num">1</span>
          <h3>${escapeHtml(ui.t('step1_title'))}</h3>
          <p>${escapeHtml(ui.t('step1_text'))}</p>
        </article>
        <article class="card step-card">
          <span class="step-num">2</span>
          <h3>${escapeHtml(ui.t('step2_title'))}</h3>
          <p>${escapeHtml(ui.t('step2_text'))}</p>
        </article>
        <article class="card step-card">
          <span class="step-num">3</span>
          <h3>${escapeHtml(ui.t('step3_title'))}</h3>
          <p>${escapeHtml(ui.t('step3_text'))}</p>
        </article>
      </div>
    </div>
  </section>

  <section class="sheet-section" aria-labelledby="titres-populaires">
    <div class="container">
      <div class="sheet">
        ${alerts({ notice, error })}
        <div class="section-head">
          <div>
            <h2 id="titres-populaires">${escapeHtml(ui.t('popular_destinations_title'))}</h2>
          </div>
          <a class="btn btn-ghost" href="/destinations">${escapeHtml(ui.t('all_destinations'))} (${total}) ${ICONS.arrow}</a>
        </div>
        ${regions.length ? `<nav class="filter-chips" aria-label="${escapeHtml(ui.t('browse_region'))}">
          <a class="filter-chip" href="/destinations">${escapeHtml(ui.t('all_word'))} <span>${total}</span></a>
          ${regions.map((r) => `<a class="filter-chip" href="${escapeHtml(destinationsUrl({ region: r.region }))}">${escapeHtml(r.region)} <span>${Number(r.count)}</span></a>`).join('')}
        </nav>` : ''}
        <div class="grid-4">
          ${popular.map((d) => destinationCard(d, ui)).join('')}
        </div>
        <p class="small muted sheet-note">${escapeHtml(ui.t('phone_note'))}</p>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="titre-questions">
    <div class="container faq-layout">
      <div class="faq-intro">
        <p class="eyebrow">${escapeHtml(ui.t('faq_eyebrow'))}</p>
        <h2 id="titre-questions">${escapeHtml(ui.t('faq_title'))}</h2>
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
        <div class="cta-band">
          <div>
            <h2>${escapeHtml(ui.t('help_title'))}</h2>
          </div>
          <a class="btn btn-accent" href="/contact">${escapeHtml(ui.t('help_cta'))}</a>
        </div>
      </div>
    </div>
  </section>`;
}

export function destinationsPage({ destinations, total = destinations.length, regions = [], region = '', query, sort = '', user, searchParams, ui = DEFAULT_UI }) {
  const { notice, error } = noticeFromQuery(searchParams, ui.lang);
  const count = destinations.length;
  const summaryParts = [];
  if (query) summaryParts.push(fill(ui.t('results_for'), { query: escapeHtml(query) }));
  if (region) summaryParts.push(fill(ui.t('results_in_region'), { region: escapeHtml(region) }));
  const activeFilters = Boolean(query || region || sort);
  return `
  <section class="page-head">
    <div class="container">
      <h1>${escapeHtml(ui.t('destinations_title'))}</h1>
      <p class="lead">${escapeHtml(fill(ui.t('destinations_available'), { count: Number(total) }))}</p>
      <div class="filter-panel">
        <form class="destination-filters" method="get" action="/destinations" role="search">
          ${region ? `<input type="hidden" name="region" value="${escapeHtml(region)}">` : ''}
          <div class="filter-search">
            <span class="search-icon" aria-hidden="true">${ICONS.search}</span>
            <label class="sr-only" for="q">${escapeHtml(ui.t('search_destination_label'))}</label>
            <input id="q" name="q" type="search" value="${escapeHtml(query || '')}" placeholder="${escapeHtml(ui.t('search_country_placeholder'))}" maxlength="80">
          </div>
          <label class="sr-only" for="tri">${escapeHtml(ui.t('sort_label'))}</label>
          <select id="tri" name="tri" class="filter-select">
            <option value=""${sort === '' ? ' selected' : ''}>${escapeHtml(ui.t('sort_popular'))}</option>
            <option value="az"${sort === 'az' ? ' selected' : ''}>${escapeHtml(ui.t('sort_name'))}</option>
            <option value="prix"${sort === 'prix' ? ' selected' : ''}>${escapeHtml(ui.t('sort_price'))}</option>
          </select>
          <button class="btn btn-primary filter-submit" type="submit">${escapeHtml(ui.t('search_button'))}</button>
        </form>
        <nav class="filter-chips" aria-label="${escapeHtml(ui.t('filter_region_label'))}">
          <a class="filter-chip${region ? '' : ' is-active'}" href="${escapeHtml(destinationsUrl({ q: query, tri: sort }))}">${escapeHtml(ui.t('all_word'))} <span>${Number(total)}</span></a>
          ${regions.map((r) => `<a class="filter-chip${region === r.region ? ' is-active' : ''}" href="${escapeHtml(destinationsUrl({ q: query, region: r.region, tri: sort }))}"${region === r.region ? ' aria-current="true"' : ''}>${escapeHtml(r.region)} <span>${Number(r.count)}</span></a>`).join('')}
        </nav>
      </div>
      ${alerts({ notice, error })}
    </div>
  </section>
  <section class="section section-tight">
    <div class="container">
      <div class="results-bar">
        <p class="small muted">${count} ${escapeHtml(count > 1 ? ui.t('destinations_word') : ui.t('destination_word'))}${summaryParts.length ? ` ${summaryParts.join(' ')}` : ''}</p>
        ${activeFilters ? `<a class="small" href="/destinations">${escapeHtml(ui.t('reset_filters'))}</a>` : ''}
      </div>
      ${count === 0
        ? `<div class="empty-state"><h2>${escapeHtml(ui.t('no_results_title'))}</h2><p>${escapeHtml(ui.t('no_results_text'))}</p><p><a class="btn btn-ghost" href="/destinations">${escapeHtml(ui.t('no_results_btn'))}</a></p></div>`
        : `<div class="grid-4">${destinations.map((d) => destinationCard(d, ui)).join('')}</div>`}
    </div>
  </section>`;
}

export function checkoutPage({ pkg, email, user, notice, error, csrfToken = '', ui = DEFAULT_UI }) {
  const destination = { slug: pkg.destination_slug, name_fr: pkg.destination_name };
  const amount = formatMoneyFromEur(pkg.sale_price_cents, ui);
  return `
  <section class="page-head">
    <div class="container narrow">
      <p class="eyebrow">${escapeHtml(ui.t('order_eyebrow'))}</p>
      <h1>${escapeHtml(ui.t('checkout_title'))}</h1>
      <p class="lead">${escapeHtml(ui.t('offer_word'))} <strong>${escapeHtml(pkg.label)}</strong> — <strong>${escapeHtml(destination.name_fr)}</strong>.</p>
      ${alerts({ notice, error })}
    </div>
  </section>
  <section class="section section-tight">
    <div class="container checkout-grid">
      <form class="card form-card" method="post" action="/commande" novalidate>
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
        <input type="hidden" name="offre" value="${escapeHtml(pkg.sku)}">
        <h2>${escapeHtml(ui.t('your_info'))}</h2>
        <div class="field">
          <label for="email">${escapeHtml(ui.t('email_label'))}</label>
          <input id="email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(email || user?.email || '')}" aria-describedby="email-help">
          <p id="email-help" class="hint">${escapeHtml(ui.t('email_help'))}</p>
        </div>
        <div class="field checkbox-field">
          <input id="terms" name="terms" type="checkbox" value="1" required>
          <label for="terms">${ui.t('terms_html')}</label>
        </div>
        <p class="small muted">${escapeHtml(ui.t('secure_note'))}</p>
        <button class="btn btn-primary btn-block btn-lg" type="submit">${escapeHtml(fill(ui.t('pay_with'), { amount }))}</button>
        ${!user ? `<p class="small muted center">${escapeHtml(ui.t('no_account_pre'))}<a href="/connexion?next=/commande%3Foffre%3D${encodeURIComponent(pkg.sku)}">${escapeHtml(ui.t('login_link_word'))}</a>${escapeHtml(ui.t('no_account_post'))}</p>` : `<p class="small muted center">${escapeHtml(ui.t('account_linked'))}</p>`}
      </form>
      <aside class="card summary-card" aria-labelledby="recap-titre">
        <h2 id="recap-titre">${escapeHtml(ui.t('summary_title'))}</h2>
        <div class="summary-row"><span>${escapeHtml(ui.t('destination_label'))}</span><strong>${escapeHtml(destination.name_fr)}</strong></div>
        <div class="summary-row"><span>${escapeHtml(ui.t('plan_label'))}</span><strong>${escapeHtml(pkg.label)}</strong></div>
        <div class="summary-row"><span>${escapeHtml(ui.t('validity_label'))}</span><strong>${Number(pkg.validity_days)} ${escapeHtml(ui.t('days_word'))}</strong></div>
        <div class="summary-row"><span>${escapeHtml(ui.t('delivery_label'))}</span><strong>${escapeHtml(ui.t('qr_after_payment'))}</strong></div>
        <hr>
        <div class="summary-total"><span>${escapeHtml(ui.t('total_word'))}</span><strong>${escapeHtml(amount)}</strong></div>
        <p class="small muted">${escapeHtml(fill(ui.t('prices_tax'), { currency: ui.currency }))} ${pkg.is_demo ? escapeHtml(ui.t('demo_no_debit')) : ''}</p>
      </aside>
    </div>
  </section>`;
}

export function contactPage({ user, successRef, error, values = {}, csrfToken = '', ui = DEFAULT_UI }) {
  return `
  <section class="page-head">
    <div class="container narrow">
      <p class="eyebrow">${escapeHtml(ui.t('support_eyebrow'))}</p>
      <h1>${escapeHtml(ui.t('contact_title'))}</h1>
      <p class="lead">${escapeHtml(ui.t('contact_lead'))}</p>
    </div>
  </section>
  <section class="section section-tight">
    <div class="container narrow">
      ${successRef ? `<div class="alert alert-success" role="status">${escapeHtml(ui.t('success_prefix'))} <strong>${escapeHtml(successRef)}</strong>.</div>` : ''}
      ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}
      <form class="card form-card" method="post" action="/contact">
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
        <div class="field">
          <label for="contact-email">${escapeHtml(ui.t('email_label'))}</label>
          <input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(values.email || user?.email || '')}">
        </div>
        <div class="field">
          <label for="order-reference">${escapeHtml(ui.t('order_ref_optional'))} <span class="muted">${escapeHtml(ui.t('optional_word'))}</span></label>
          <input id="order-reference" name="order_reference" type="text" maxlength="40" value="${escapeHtml(values.order_reference || '')}" placeholder="TRK-…">
        </div>
        <div class="field">
          <label for="category">${escapeHtml(ui.t('category_label'))}</label>
          <select id="category" name="category">
            <option value="general">${escapeHtml(ui.t('cat_general'))}</option>
            <option value="commande">${escapeHtml(ui.t('cat_order'))}</option>
            <option value="installation">${escapeHtml(ui.t('cat_install'))}</option>
            <option value="remboursement">${escapeHtml(ui.t('cat_refund'))}</option>
            <option value="autre">${escapeHtml(ui.t('cat_other'))}</option>
          </select>
        </div>
        <div class="field">
          <label for="subject">${escapeHtml(ui.t('subject_label'))}</label>
          <input id="subject" name="subject" type="text" required maxlength="150" value="${escapeHtml(values.subject || '')}">
        </div>
        <div class="field">
          <label for="message">${escapeHtml(ui.t('message_label'))}</label>
          <textarea id="message" name="message" rows="6" required maxlength="4000">${escapeHtml(values.message || '')}</textarea>
        </div>
        <button class="btn btn-primary" type="submit">${escapeHtml(ui.t('send_request'))}</button>
        <p class="small muted">${escapeHtml(ui.t('contact_security_note'))}</p>
      </form>
    </div>
  </section>`;
}

export function legalPage({ title, html, ui = DEFAULT_UI }) {
  return `
  <section class="page-head">
    <div class="container narrow">
      <p class="eyebrow">${escapeHtml(ui.t('legal_eyebrow'))}</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="small muted">${escapeHtml(ui.t('legal_draft_note'))}</p>
    </div>
  </section>
  <section class="section section-tight">
    <div class="container narrow legal-content">${html}</div>
  </section>`;
}

export function demoPaymentPage({ payment, order, token, csrfToken = '', ui = DEFAULT_UI }) {
  return `
  <section class="page-head">
    <div class="container narrow">
      <p class="eyebrow">${escapeHtml(ui.t('demo_eyebrow'))}</p>
      <h1>${escapeHtml(ui.t('demo_title'))}</h1>
      <div class="alert alert-info" role="status">${escapeHtml(ui.t('demo_alert'))}</div>
    </div>
  </section>
  <section class="section section-tight">
    <div class="container narrow">
      <div class="card summary-card">
        <h2>${escapeHtml(ui.t('order_word'))} ${escapeHtml(order.reference)}</h2>
        <div class="summary-row"><span>${escapeHtml(ui.t('offer_word'))}</span><strong>${escapeHtml(order.package_label)} — ${escapeHtml(order.destination_name)}</strong></div>
        <div class="summary-row"><span>${escapeHtml(ui.t('email_label'))}</span><strong>${escapeHtml(order.email)}</strong></div>
        <div class="summary-total"><span>${escapeHtml(ui.t('simulated_amount'))}</span><strong>${escapeHtml(formatMoneyMinor(order.total_cents, order.currency || 'EUR', ui.lang))}</strong></div>
        <p class="small muted">${escapeHtml(ui.t('status_word'))} : ${escapeHtml(payment.status)}.</p>
        ${payment.status === 'pending' ? `
        <form method="post" action="/demo-paiement/${encodeURIComponent(payment.provider_ref)}" class="button-row">
          <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
          <input type="hidden" name="t" value="${escapeHtml(token)}">
          <button class="btn btn-primary" type="submit" name="action" value="confirm">${escapeHtml(ui.t('simulate_success'))}</button>
          <button class="btn btn-ghost" type="submit" name="action" value="cancel">${escapeHtml(ui.t('simulate_failure'))}</button>
        </form>` : `<p><a class="btn btn-primary" href="/order/${encodeURIComponent(token)}">${escapeHtml(ui.t('view_order'))}</a></p>`}
      </div>
    </div>
  </section>`;
}
