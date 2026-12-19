import { escapeHtml, formatDate, noticeFromQuery, statusBadge } from '../html.js';
import { orderStatusLabel } from '../../services/orders.js';
import { translate } from '../../lib/i18n.js';
import { formatMoneyMinor } from '../../lib/currencies.js';

const DEFAULT_UI = { lang: 'fr', currency: 'EUR', fxRates: null, t: (key) => translate('fr', key) };

function safeHttps(url) {
  return typeof url === 'string' && /^https:\/\/[^\s]+$/i.test(url);
}

function alerts({ notice, error }) {
  return `${notice ? `<div class="alert alert-success" role="status">${escapeHtml(notice)}</div>` : ''}
  ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}`;
}

export function orderDetailContent({ order, delivery = null, qrDataUrl = null, publicToken = null, payment = null, accountView = false, searchParams = null, ui = DEFAULT_UI }) {
  const messages = searchParams ? noticeFromQuery(searchParams, ui.lang) : { notice: null, error: null };
  const lang = ui.lang;
  let body = '';
  if (order.status === 'pending_payment') {
    const demoPayUrl = publicToken && payment?.provider === 'fixture' && payment?.provider_ref && payment?.status === 'pending'
      ? `/demo-paiement/${encodeURIComponent(payment.provider_ref)}?t=${encodeURIComponent(publicToken)}`
      : null;
    body = `<div class="status-panel">
      <h2>${escapeHtml(ui.t('pending_title'))}</h2>
      <p>${escapeHtml(ui.t('pending_text'))}</p>
      ${demoPayUrl ? `<p><a class="btn btn-primary" href="${demoPayUrl}">${escapeHtml(ui.t('demo_finalize'))}</a></p>` : `<p class="muted">${escapeHtml(ui.t('already_paid_refresh'))}</p>`}
    </div>`;
  } else if (order.status === 'paid' || order.status === 'provisioning') {
    body = `<div class="status-panel" data-order-poll="${publicToken ? escapeHtml(publicToken) : ''}" data-order-status="${escapeHtml(order.status)}">
      <h2>${escapeHtml(ui.t('paid_title'))}</h2>
      <p>${escapeHtml(ui.t('preparing_text'))}</p>
      <p><a class="btn btn-ghost" href="${accountView ? `/compte/commandes/${encodeURIComponent(order.id)}` : `/order/${encodeURIComponent(publicToken || '')}`}">${escapeHtml(ui.t('refresh_word'))}</a></p>
    </div>`;
  } else if (order.status === 'provisioned' && delivery) {
    body = `<div class="status-panel">
      <h2>${escapeHtml(ui.t('ready_title'))}</h2>
      ${delivery.demo ? `<div class="alert alert-warning" role="alert"><strong>${escapeHtml(ui.lang === 'en' ? ui.t('demo_badge') : 'Démonstration')} :</strong> ${escapeHtml(ui.t('demo_alert_order').replace(/^[^:]+:\s*/, ''))}</div>` : ''}
      <div class="esim-grid">
        ${qrDataUrl ? `<figure class="qr-figure">
          <img src="${qrDataUrl}" width="264" height="264" alt="${escapeHtml(ui.t('qr_alt_prefix'))} ${escapeHtml(order.reference)}">
          <figcaption class="small muted">${escapeHtml(ui.t('qr_caption'))}</figcaption>
        </figure>` : `<p class="muted">${escapeHtml(ui.t('qr_unavailable'))}</p>`}
        <div>
          <h3>${escapeHtml(ui.t('line_info'))}</h3>
          <dl class="kv">
            <div><dt>ICCID</dt><dd><code>${escapeHtml(delivery.iccid || '—')}</code></dd></div>
            <div><dt>${escapeHtml(ui.t('smdp_label'))}</dt><dd><code>${escapeHtml(delivery.smdpAddress || '—')}</code></dd></div>
            <div><dt>${escapeHtml(ui.t('activation_label'))}</dt><dd><code>${escapeHtml(delivery.activationCode || delivery.matchingId || '—')}</code></dd></div>
          </dl>
          ${delivery.lpa ? `<div class="copy-block">
            <label for="lpa-value">${escapeHtml(ui.t('lpa_label'))}</label>
            <div class="copy-row"><code id="lpa-value">${escapeHtml(delivery.lpa)}</code><button class="btn btn-ghost btn-sm" type="button" data-copy-target="lpa-value">${escapeHtml(ui.t('copy_word'))}</button></div>
          </div>` : ''}
          <div class="button-row">
            ${safeHttps(delivery.installUrl) ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(delivery.installUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.t('install_esim'))}</a>` : ''}
            ${safeHttps(delivery.directAppleUrl) ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(delivery.directAppleUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.t('install_iphone'))}</a>` : ''}
            ${safeHttps(delivery.directAndroidUrl) ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(delivery.directAndroidUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ui.t('install_android'))}</a>` : ''}
          </div>
          <p class="small muted">${escapeHtml(delivery.note || ui.t('default_delivery_note'))}</p>
        </div>
      </div>
      ${delivery.manualInstructions ? `<details class="faq" open><summary>${escapeHtml(ui.t('instructions_title'))}</summary><pre class="instructions">${escapeHtml(delivery.manualInstructions)}</pre></details>` : ''}
      <p class="small muted">${escapeHtml(ui.t('install_hint'))}</p>
    </div>`;
  } else if (order.status === 'provision_failed') {
    body = `<div class="status-panel">
      <h2>${escapeHtml(ui.t('failed_title'))}</h2>
      <p>${escapeHtml(ui.t('failed_text'))}</p>
      <p>${escapeHtml(ui.t('failed_support_prefix'))} <strong>${escapeHtml(order.reference)}</strong>${escapeHtml(ui.t('failed_support_suffix'))}</p>
      <p><a class="btn btn-primary" href="/contact?commande=${encodeURIComponent(order.reference)}">${escapeHtml(ui.t('contact_support_btn'))}</a></p>
    </div>`;
  } else if (order.status === 'refund_pending') {
    body = `<div class="status-panel"><h2>${escapeHtml(ui.t('refund_pending_title'))}</h2><p>${escapeHtml(ui.t('refund_pending_text'))}</p></div>`;
  } else if (order.status === 'refunded') {
    body = `<div class="status-panel"><h2>${escapeHtml(ui.t('refunded_title'))}</h2><p>${escapeHtml(ui.t('refunded_prefix'))} ${escapeHtml(formatDate(order.refunded_at, true, lang))}${escapeHtml(ui.t('refunded_suffix'))}</p></div>`;
  } else if (order.status === 'cancelled') {
    body = `<div class="status-panel"><h2>${escapeHtml(ui.t('cancelled_title'))}</h2><p>${escapeHtml(ui.t('cancelled_text'))}</p></div>`;
  } else {
    body = `<div class="status-panel"><h2>${escapeHtml(ui.t('status_prefix'))} ${escapeHtml(orderStatusLabel(order.status))}</h2></div>`;
  }

  return `
  ${alerts(messages)}
  <div class="order-head">
    <div>
      <p class="eyebrow">${escapeHtml(ui.t('order_word'))}</p>
      <h1>${escapeHtml(order.reference)}</h1>
      <p class="muted">${escapeHtml(ui.t('created_on'))} ${escapeHtml(formatDate(order.created_at, true, lang))} · ${escapeHtml(order.email)}</p>
    </div>
    <div>${statusBadge(order.status, lang)}</div>
  </div>
  <div class="checkout-grid">
    <div>${body}</div>
    <aside class="card summary-card">
      <h2>${escapeHtml(ui.t('detail_title'))}</h2>
      <div class="summary-row"><span>${escapeHtml(ui.t('destination_label'))}</span><strong>${escapeHtml(order.destination_name)}</strong></div>
      <div class="summary-row"><span>${escapeHtml(ui.t('plan_label'))}</span><strong>${escapeHtml(order.package_label)}</strong></div>
      <div class="summary-row"><span>${escapeHtml(ui.t('data_validity_label'))}</span><strong>${escapeHtml(order.data_label)} · ${Number(order.validity_days)} ${escapeHtml(ui.t('days_word'))}</strong></div>
      <div class="summary-row"><span>${escapeHtml(ui.t('paid_on'))}</span><strong>${escapeHtml(formatDate(order.paid_at, true, lang))}</strong></div>
      <hr>
      <div class="summary-total"><span>${escapeHtml(ui.t('total_word'))}</span><strong>${escapeHtml(formatMoneyMinor(order.total_cents, order.currency || 'EUR', lang))}</strong></div>
      ${order.is_demo ? `<p class="small muted">${escapeHtml(ui.t('demo_order_note'))}</p>` : ''}
      <p class="small"><a href="/contact?commande=${encodeURIComponent(order.reference)}">${escapeHtml(ui.t('support_link_prefix'))}${escapeHtml(ui.t('contact_support_btn'))}</a></p>
    </aside>
  </div>`;
}

export function publicOrderPage({ order, delivery, qrDataUrl, payment, publicToken, searchParams, ui = DEFAULT_UI }) {
  return `<section class="page-head"><div class="container"><p class="eyebrow">${escapeHtml(ui.t('tracking_eyebrow'))}</p></div></section>
  <section class="section section-tight"><div class="container">
    ${orderDetailContent({ order, delivery, qrDataUrl, payment, publicToken, searchParams, ui })}
  </div></section>`;
}

export function accountOrderPage({ order, delivery, qrDataUrl, searchParams, ui = DEFAULT_UI }) {
  return `<section class="page-head"><div class="container"><p class="eyebrow"><a href="/compte">${escapeHtml(ui.t('my_account'))}</a> / ${escapeHtml(ui.t('order_word'))}</p></div></section>
  <section class="section section-tight"><div class="container">
    ${orderDetailContent({ order, delivery, qrDataUrl, accountView: true, searchParams, ui })}
  </div></section>`;
}

export function loginPage({ next = '/compte', error = null, notice = null, values = {}, csrfToken = '', ui = DEFAULT_UI }) {
  return `<section class="page-head"><div class="container narrow">
    <p class="eyebrow">${escapeHtml(ui.t('login_eyebrow'))}</p><h1>${escapeHtml(ui.t('login_title'))}</h1><p class="lead">${escapeHtml(ui.t('login_lead'))}</p>
  </div></section>
  <section class="section section-tight"><div class="container narrow">
    ${alerts({ notice, error })}
    <form class="card form-card" method="post" action="/connexion">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
      <input type="hidden" name="next" value="${escapeHtml(next)}">
      <div class="field"><label for="login-email">${escapeHtml(ui.t('email_label'))}</label><input id="login-email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(values.email || '')}"></div>
      <div class="field"><label for="login-password">${escapeHtml(ui.t('password_label'))}</label><input id="login-password" name="password" type="password" autocomplete="current-password" required maxlength="128"></div>
      <button class="btn btn-primary btn-block" type="submit">${escapeHtml(ui.t('login_button'))}</button>
      <p class="small muted center">${escapeHtml(ui.t('no_account_yet'))} <a href="/inscription">${escapeHtml(ui.t('create_account'))}</a></p>
      <p class="small muted center">${escapeHtml(ui.t('forgot_password'))} <a href="/contact">${escapeHtml(ui.t('contact_support_btn'))}</a>.</p>
    </form>
  </div></section>`;
}

export function registerPage({ error = null, notice = null, values = {}, csrfToken = '', ui = DEFAULT_UI }) {
  return `<section class="page-head"><div class="container narrow">
    <p class="eyebrow">${escapeHtml(ui.t('login_eyebrow'))}</p><h1>${escapeHtml(ui.t('create_account'))}</h1><p class="lead">${escapeHtml(ui.t('register_lead'))}</p>
  </div></section>
  <section class="section section-tight"><div class="container narrow">
    ${alerts({ notice, error })}
    <form class="card form-card" method="post" action="/inscription">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
      <div class="field"><label for="register-email">${escapeHtml(ui.t('email_label'))}</label><input id="register-email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(values.email || '')}"></div>
      <div class="field"><label for="register-password">${escapeHtml(ui.t('password_label'))}</label><input id="register-password" name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="128" aria-describedby="password-help"><p id="password-help" class="hint">${escapeHtml(ui.t('password_hint'))}</p></div>
      <div class="field"><label for="register-confirm">${escapeHtml(ui.t('confirm_password'))}</label><input id="register-confirm" name="password_confirm" type="password" autocomplete="new-password" required minlength="10" maxlength="128"></div>
      <button class="btn btn-primary btn-block" type="submit">${escapeHtml(ui.t('create_account_button'))}</button>
      <p class="small muted center">${escapeHtml(ui.t('already_account'))} <a href="/connexion">${escapeHtml(ui.t('login_word'))}</a></p>
    </form>
  </div></section>`;
}

export function accountPage({ user, orders, searchParams, ui = DEFAULT_UI }) {
  const { notice, error } = noticeFromQuery(searchParams, ui.lang);
  const rows = orders.map((order) => `<tr>
    <td><a href="/compte/commandes/${encodeURIComponent(order.id)}">${escapeHtml(order.reference)}</a></td>
    <td>${escapeHtml(order.destination_name)}<br><span class="small muted">${escapeHtml(order.package_label)}</span></td>
    <td>${escapeHtml(formatMoneyMinor(order.total_cents, order.currency || 'EUR', ui.lang))}</td>
    <td>${statusBadge(order.status, ui.lang)}</td>
    <td class="small muted">${escapeHtml(formatDate(order.created_at, true, ui.lang))}</td>
  </tr>`).join('');
  return `<section class="page-head"><div class="container">
    <p class="eyebrow">${escapeHtml(ui.t('account_eyebrow'))}</p><h1>${escapeHtml(ui.t('hello_word'))} ${escapeHtml(user.email)}</h1>
    ${alerts({ notice, error })}
  </div></section>
  <section class="section section-tight"><div class="container">
    ${orders.length === 0
      ? `<div class="empty-state"><h2>${escapeHtml(ui.t('no_orders_title'))}</h2><p>${escapeHtml(ui.t('no_orders_text'))}</p><p><a class="btn btn-primary" href="/destinations">${escapeHtml(ui.t('see_destinations'))}</a></p></div>`
      : `<div class="table-wrap"><table><thead><tr><th>${escapeHtml(ui.t('th_reference'))}</th><th>${escapeHtml(ui.t('th_offer'))}</th><th>${escapeHtml(ui.t('th_total'))}</th><th>${escapeHtml(ui.t('th_status'))}</th><th>${escapeHtml(ui.t('th_date'))}</th></tr></thead><tbody>${rows}</tbody></table></div>`}
  </div></section>`;
}
