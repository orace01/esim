import { escapeHtml, formatDate, formatEuro, noticeFromQuery, statusBadge } from '../html.js';
import { orderStatusLabel } from '../../services/orders.js';

function safeHttps(url) {
  return typeof url === 'string' && /^https:\/\/[^\s]+$/i.test(url);
}

function alerts({ notice, error }) {
  return `${notice ? `<div class="alert alert-success" role="status">${escapeHtml(notice)}</div>` : ''}
  ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}`;
}

export function orderDetailContent({ order, delivery = null, qrDataUrl = null, publicToken = null, payment = null, accountView = false, searchParams = null }) {
  const messages = searchParams ? noticeFromQuery(searchParams) : { notice: null, error: null };
  let body = '';
  if (order.status === 'pending_payment') {
    const demoPayUrl = publicToken && payment?.provider === 'fixture' && payment?.provider_ref && payment?.status === 'pending'
      ? `/demo-paiement/${encodeURIComponent(payment.provider_ref)}?t=${encodeURIComponent(publicToken)}`
      : null;
    body = `<div class="status-panel">
      <h2>Paiement en attente</h2>
      <p>Aucune eSIM n’est préparée avant la confirmation du paiement.</p>
      ${demoPayUrl ? `<p><a class="btn btn-primary" href="${demoPayUrl}">Finaliser le paiement de démonstration</a></p>` : '<p class="muted">Paiement déjà effectué ? Actualisez dans un instant.</p>'}
    </div>`;
  } else if (order.status === 'paid' || order.status === 'provisioning') {
    body = `<div class="status-panel" data-order-poll="${publicToken ? escapeHtml(publicToken) : ''}" data-order-status="${escapeHtml(order.status)}">
      <h2>Paiement confirmé</h2>
      <p>Préparation de votre eSIM en cours. La page se met à jour automatiquement.</p>
      <p><a class="btn btn-ghost" href="${accountView ? `/compte/commandes/${encodeURIComponent(order.id)}` : `/order/${encodeURIComponent(publicToken || '')}`}">Actualiser</a></p>
    </div>`;
  } else if (order.status === 'provisioned' && delivery) {
    body = `<div class="status-panel">
      <h2>Votre eSIM est prête</h2>
      ${delivery.demo ? '<div class="alert alert-warning" role="alert"><strong>Démonstration :</strong> eSIM simulée, sans connexion réseau réelle.</div>' : ''}
      <div class="esim-grid">
        ${qrDataUrl ? `<figure class="qr-figure">
          <img src="${qrDataUrl}" width="264" height="264" alt="QR code d’installation de l’eSIM ${escapeHtml(order.reference)}">
          <figcaption class="small muted">Scannez depuis les réglages cellulaires de votre téléphone.</figcaption>
        </figure>` : '<p class="muted">QR code indisponible : utilisez l’installation manuelle ci-dessous.</p>'}
        <div>
          <h3>Informations de la ligne</h3>
          <dl class="kv">
            <div><dt>ICCID</dt><dd><code>${escapeHtml(delivery.iccid || '—')}</code></dd></div>
            <div><dt>Adresse SM-DP+</dt><dd><code>${escapeHtml(delivery.smdpAddress || '—')}</code></dd></div>
            <div><dt>Code d’activation</dt><dd><code>${escapeHtml(delivery.activationCode || delivery.matchingId || '—')}</code></dd></div>
          </dl>
          ${delivery.lpa ? `<div class="copy-block">
            <label for="lpa-value">Données d’installation (LPA)</label>
            <div class="copy-row"><code id="lpa-value">${escapeHtml(delivery.lpa)}</code><button class="btn btn-ghost btn-sm" type="button" data-copy-target="lpa-value">Copier</button></div>
          </div>` : ''}
          <div class="button-row">
            ${safeHttps(delivery.installUrl) ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(delivery.installUrl)}" target="_blank" rel="noopener noreferrer">Installer l’eSIM</a>` : ''}
            ${safeHttps(delivery.directAppleUrl) ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(delivery.directAppleUrl)}" target="_blank" rel="noopener noreferrer">Installer sur iPhone</a>` : ''}
            ${safeHttps(delivery.directAndroidUrl) ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(delivery.directAndroidUrl)}" target="_blank" rel="noopener noreferrer">Installer sur Android</a>` : ''}
          </div>
          <p class="small muted">${escapeHtml(delivery.note || 'À conserver : l’eSIM s’installe sur un seul appareil.')}</p>
        </div>
      </div>
      ${delivery.manualInstructions ? `<details class="faq" open><summary>Instructions d’installation</summary><pre class="instructions">${escapeHtml(delivery.manualInstructions)}</pre></details>` : ''}
      <p class="small muted">Installez l’eSIM avec le Wi-Fi, puis activez-la à l’arrivée.</p>
    </div>`;
  } else if (order.status === 'provision_failed') {
    body = `<div class="status-panel">
      <h2>Paiement confirmé, eSIM en attente</h2>
      <p>La livraison a échoué temporairement. Aucun nouveau paiement n’est demandé.</p>
      <p>Contactez le support avec la référence <strong>${escapeHtml(order.reference)}</strong> : nous relancerons la livraison ou vous rembourserons.</p>
      <p><a class="btn btn-primary" href="/contact?commande=${encodeURIComponent(order.reference)}">Contacter le support</a></p>
    </div>`;
  } else if (order.status === 'refund_pending') {
    body = `<div class="status-panel"><h2>Remboursement en cours</h2><p>Le remboursement est en cours de traitement.</p></div>`;
  } else if (order.status === 'refunded') {
    body = `<div class="status-panel"><h2>Commande remboursée</h2><p>Remboursement effectué le ${escapeHtml(formatDate(order.refunded_at))}. Le délai dépend de votre banque.</p></div>`;
  } else if (order.status === 'cancelled') {
    body = `<div class="status-panel"><h2>Commande annulée</h2><p>Cette commande a été annulée. Aucune eSIM n’a été préparée.</p></div>`;
  } else {
    body = `<div class="status-panel"><h2>Statut : ${escapeHtml(orderStatusLabel(order.status))}</h2></div>`;
  }

  return `
  ${alerts(messages)}
  <div class="order-head">
    <div>
      <p class="eyebrow">Commande</p>
      <h1>${escapeHtml(order.reference)}</h1>
      <p class="muted">Créée le ${escapeHtml(formatDate(order.created_at))} · ${escapeHtml(order.email)}</p>
    </div>
    <div>${statusBadge(order.status)}</div>
  </div>
  <div class="checkout-grid">
    <div>${body}</div>
    <aside class="card summary-card">
      <h2>Détail</h2>
      <div class="summary-row"><span>Destination</span><strong>${escapeHtml(order.destination_name)}</strong></div>
      <div class="summary-row"><span>Forfait</span><strong>${escapeHtml(order.package_label)}</strong></div>
      <div class="summary-row"><span>Data / validité</span><strong>${escapeHtml(order.data_label)} · ${Number(order.validity_days)} jours</strong></div>
      <div class="summary-row"><span>Payé le</span><strong>${escapeHtml(formatDate(order.paid_at))}</strong></div>
      <hr>
      <div class="summary-total"><span>Total</span><strong>${formatEuro(order.total_cents)}</strong></div>
      ${order.is_demo ? '<p class="small muted">Commande de démonstration : paiement simulé.</p>' : ''}
      <p class="small"><a href="/contact?commande=${encodeURIComponent(order.reference)}">Un problème ? Contacter le support</a></p>
    </aside>
  </div>`;
}

export function publicOrderPage({ order, delivery, qrDataUrl, payment, publicToken, searchParams }) {
  return `<section class="page-head"><div class="container"><p class="eyebrow">Suivi de commande</p></div></section>
  <section class="section section-tight"><div class="container">
    ${orderDetailContent({ order, delivery, qrDataUrl, payment, publicToken, searchParams })}
  </div></section>`;
}

export function accountOrderPage({ order, delivery, qrDataUrl, searchParams }) {
  return `<section class="page-head"><div class="container"><p class="eyebrow"><a href="/compte">Mon compte</a> / Commande</p></div></section>
  <section class="section section-tight"><div class="container">
    ${orderDetailContent({ order, delivery, qrDataUrl, accountView: true, searchParams })}
  </div></section>`;
}

export function loginPage({ next = '/compte', error = null, notice = null, values = {}, csrfToken = '' }) {
  return `<section class="page-head"><div class="container narrow">
    <p class="eyebrow">Espace client</p><h1>Connexion</h1><p class="lead">Retrouvez vos commandes.</p>
  </div></section>
  <section class="section section-tight"><div class="container narrow">
    ${alerts({ notice, error })}
    <form class="card form-card" method="post" action="/connexion">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
      <input type="hidden" name="next" value="${escapeHtml(next)}">
      <div class="field"><label for="login-email">E-mail</label><input id="login-email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(values.email || '')}"></div>
      <div class="field"><label for="login-password">Mot de passe</label><input id="login-password" name="password" type="password" autocomplete="current-password" required maxlength="128"></div>
      <button class="btn btn-primary btn-block" type="submit">Se connecter</button>
      <p class="small muted center">Pas encore de compte ? <a href="/inscription">Créer un compte</a></p>
      <p class="small muted center">Mot de passe oublié ? <a href="/contact">Contacter le support</a>.</p>
    </form>
  </div></section>`;
}

export function registerPage({ error = null, notice = null, values = {}, csrfToken = '' }) {
  return `<section class="page-head"><div class="container narrow">
    <p class="eyebrow">Espace client</p><h1>Créer un compte</h1><p class="lead">Optionnel : vous pouvez aussi commander sans compte.</p>
  </div></section>
  <section class="section section-tight"><div class="container narrow">
    ${alerts({ notice, error })}
    <form class="card form-card" method="post" action="/inscription">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
      <div class="field"><label for="register-email">E-mail</label><input id="register-email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(values.email || '')}"></div>
      <div class="field"><label for="register-password">Mot de passe</label><input id="register-password" name="password" type="password" autocomplete="new-password" required minlength="10" maxlength="128" aria-describedby="password-help"><p id="password-help" class="hint">10 caractères minimum.</p></div>
      <div class="field"><label for="register-confirm">Confirmer le mot de passe</label><input id="register-confirm" name="password_confirm" type="password" autocomplete="new-password" required minlength="10" maxlength="128"></div>
      <button class="btn btn-primary btn-block" type="submit">Créer mon compte</button>
      <p class="small muted center">Déjà un compte ? <a href="/connexion">Se connecter</a></p>
    </form>
  </div></section>`;
}

export function accountPage({ user, orders, searchParams }) {
  const { notice, error } = noticeFromQuery(searchParams);
  const rows = orders.map((order) => `<tr>
    <td><a href="/compte/commandes/${encodeURIComponent(order.id)}">${escapeHtml(order.reference)}</a></td>
    <td>${escapeHtml(order.destination_name)}<br><span class="small muted">${escapeHtml(order.package_label)}</span></td>
    <td>${formatEuro(order.total_cents)}</td>
    <td>${statusBadge(order.status)}</td>
    <td class="small muted">${escapeHtml(formatDate(order.created_at))}</td>
  </tr>`).join('');
  return `<section class="page-head"><div class="container">
    <p class="eyebrow">Mon compte</p><h1>Bonjour, ${escapeHtml(user.email)}</h1>
    ${alerts({ notice, error })}
  </div></section>
  <section class="section section-tight"><div class="container">
    ${orders.length === 0
      ? '<div class="empty-state"><h2>Aucune commande pour le moment</h2><p><a class="btn btn-primary" href="/destinations">Voir les destinations</a></p></div>'
      : `<div class="table-wrap"><table><thead><tr><th>Référence</th><th>Offre</th><th>Total</th><th>Statut</th><th>Date</th></tr></thead><tbody>${rows}</tbody></table></div>`}
  </div></section>`;
}
