import { escapeHtml, formatDate, formatEuro, formatUsd, statusBadge, noticeFromQuery } from '../html.js';

function alerts({ notice, error }) {
  return `${notice ? `<div class="alert alert-success" role="status">${escapeHtml(notice)}</div>` : ''}
  ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}`;
}

function adminTabs(active) {
  const tabs = [
    ['dashboard', '/admin', 'Tableau de bord'],
    ['orders', '/admin/commandes', 'Commandes'],
    ['catalog', '/admin/catalogue', 'Catalogue'],
    ['users', '/admin/utilisateurs', 'Utilisateurs'],
    ['support', '/admin/support', 'Support'],
    ['audit', '/admin/audit', 'Audit'],
  ];
  return `<nav class="admin-tabs" aria-label="Navigation administration">
    ${tabs.map(([key, href, label]) => `<a href="${href}" class="${active === key ? 'active' : ''}" ${active === key ? 'aria-current="page"' : ''}>${label}</a>`).join('')}
  </nav>`;
}

function adminHeader({ title, lead = '', active, user, searchParams }) {
  const { notice, error } = noticeFromQuery(searchParams);
  return `<section class="page-head admin-head">
    <div class="container">
      <p class="eyebrow">Administration · ${escapeHtml(user.role === 'admin' ? 'Administrateur' : 'Support')}</p>
      <h1>${escapeHtml(title)}</h1>
      ${lead ? `<p class="lead">${escapeHtml(lead)}</p>` : ''}
      ${adminTabs(active)}
      ${alerts({ notice, error })}
    </div>
  </section>`;
}

export function adminDashboardPage({ stats, recentOrders, recentAudit, user, searchParams, csrfToken = '' }) {
  const statusRows = Object.entries(stats.ordersByStatus).map(([status, count]) => `<tr><td>${statusBadge(status)}</td><td>${Number(count)}</td></tr>`).join('');
  return `${adminHeader({ title: 'Tableau de bord', lead: 'Vue d’ensemble de l’activité, du catalogue et du support.', active: 'dashboard', user, searchParams })}
  <section class="section section-tight">
    <div class="container">
      <div class="admin-stats">
        <article class="card stat-card"><p class="muted small">Commandes</p><p class="stat-value">${Number(stats.ordersTotal)}</p></article>
        <article class="card stat-card"><p class="muted small">Encaissé (commandes payées/livrées)</p><p class="stat-value">${formatEuro(stats.revenueCents)}</p></article>
        <article class="card stat-card"><p class="muted small">Livraisons à reprendre</p><p class="stat-value">${Number(stats.provisionFailed)}</p></article>
        <article class="card stat-card"><p class="muted small">Tickets ouverts</p><p class="stat-value">${Number(stats.openTickets)}</p></article>
        <article class="card stat-card"><p class="muted small">Offres actives / total</p><p class="stat-value">${Number(stats.catalog.activePackages)} / ${Number(stats.catalog.packages)}</p></article>
        <article class="card stat-card"><p class="muted small">Source catalogue</p><p class="stat-value stat-small">${escapeHtml(stats.catalog.catalogSource)}</p></article>
      </div>
      <div class="admin-grid admin-grid-dashboard">
        <section class="card">
          <h2>Dernières commandes</h2>
          ${recentOrders.length === 0 ? '<p class="muted">Aucune commande.</p>' : `<div class="table-wrap"><table><thead><tr><th>Référence</th><th>Client</th><th>Offre</th><th>Total</th><th>Statut</th><th>Date</th></tr></thead><tbody>
            ${recentOrders.map((o) => `<tr>
              <td><a href="/admin/commandes/${encodeURIComponent(o.id)}">${escapeHtml(o.reference)}</a></td>
              <td>${escapeHtml(o.email)}</td>
              <td>${escapeHtml(o.destination_name)} — ${escapeHtml(o.package_label)}</td>
              <td>${formatEuro(o.total_cents)}</td>
              <td>${statusBadge(o.status)}</td>
              <td class="small muted">${escapeHtml(formatDate(o.created_at))}</td>
            </tr>`).join('')}
          </tbody></table></div>`}
          <p><a class="btn btn-ghost btn-sm" href="/admin/commandes">Toutes les commandes</a></p>
        </section>
        <section class="card">
          <h2>Répartition des statuts</h2>
          <div class="table-wrap"><table><thead><tr><th>Statut</th><th>Nombre</th></tr></thead><tbody>${statusRows || '<tr><td colspan="2" class="muted">Aucune commande.</td></tr>'}</tbody></table></div>
        </section>
      </div>
      <section class="card">
        <h2>Activité récente</h2>
        ${recentAudit.length === 0 ? '<p class="muted">Aucune activité enregistrée.</p>' : `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Acteur</th><th>Action</th><th>Entité</th></tr></thead><tbody>
          ${recentAudit.map((a) => `<tr><td class="small muted">${escapeHtml(formatDate(a.created_at))}</td><td>${escapeHtml(a.actor_role)}</td><td><code>${escapeHtml(a.action)}</code></td><td class="small">${escapeHtml(a.entity_type)}${a.entity_id ? ` · ${escapeHtml(String(a.entity_id).slice(0, 12))}…` : ''}</td></tr>`).join('')}
        </tbody></table></div>`}
      </section>
    </div>
  </section>`;
}

export function adminOrdersPage({ orders, filters, user, searchParams, csrfToken = '' }) {
  const statuses = ['', 'pending_payment', 'paid', 'provisioning', 'provisioned', 'provision_failed', 'refund_pending', 'refunded', 'cancelled'];
  const options = statuses.map((s) => `<option value="${s}" ${filters.status === s ? 'selected' : ''}>${s === '' ? 'Tous les statuts' : s}</option>`).join('');
  return `${adminHeader({ title: 'Commandes', lead: 'Suivi des paiements, livraisons eSIM et remboursements.', active: 'orders', user, searchParams })}
  <section class="section section-tight"><div class="container">
    <form class="filters-form card" method="get" action="/admin/commandes">
      <div class="field"><label for="f-statut">Statut</label><select id="f-statut" name="statut">${options}</select></div>
      <div class="field"><label for="f-q">Recherche</label><input id="f-q" name="q" type="search" value="${escapeHtml(filters.q || '')}" placeholder="Référence ou e-mail" maxlength="100"></div>
      <button class="btn btn-primary" type="submit">Filtrer</button>
    </form>
    ${orders.length === 0 ? '<div class="empty-state"><h2>Aucune commande</h2><p>Modifiez les filtres ou attendez la première vente.</p></div>' : `<div class="table-wrap"><table><thead><tr><th>Référence</th><th>Client</th><th>Offre</th><th>Total</th><th>Statut</th><th>Créée le</th></tr></thead><tbody>
      ${orders.map((o) => `<tr>
        <td><a href="/admin/commandes/${encodeURIComponent(o.id)}">${escapeHtml(o.reference)}</a></td>
        <td>${escapeHtml(o.email)}</td>
        <td>${escapeHtml(o.destination_name)}<br><span class="small muted">${escapeHtml(o.package_label)}</span></td>
        <td>${formatEuro(o.total_cents)}</td>
        <td>${statusBadge(o.status)}</td>
        <td class="small muted">${escapeHtml(formatDate(o.created_at))}</td>
      </tr>`).join('')}
    </tbody></table></div>`}
  </div></section>`;
}

export function adminOrderDetailPage({ order, payments, job, esim, audit, events, user, searchParams, csrfToken = '' }) {
  const canRefund = user.role === 'admin' && ['paid', 'provision_failed', 'provisioned'].includes(order.status);
  const canRetry = ['paid', 'provision_failed'].includes(order.status);
  const paymentRows = payments.map((p) => `<tr>
    <td><code>${escapeHtml(p.provider)}</code></td><td>${statusBadge(p.status)}</td><td>${formatEuro(p.amount_cents)}</td>
    <td class="small"><code>${escapeHtml(p.provider_ref || '—')}</code></td><td class="small muted">${escapeHtml(formatDate(p.created_at))}</td>
  </tr>`).join('');
  const eventRows = events.map((e) => `<tr><td class="small muted">${escapeHtml(formatDate(e.created_at))}</td><td class="small">${escapeHtml(e.provider)}</td><td class="small"><code>${escapeHtml(e.event_type)}</code></td><td class="small">${e.signature_valid ? 'signature valide' : 'signature invalide'}</td><td class="small">${e.error_code ? escapeHtml(e.error_code) : (e.processed ? 'traité' : 'en attente')}</td></tr>`).join('');
  const auditRows = audit.map((a) => `<tr><td class="small muted">${escapeHtml(formatDate(a.created_at))}</td><td class="small">${escapeHtml(a.actor_role)}</td><td class="small"><code>${escapeHtml(a.action)}</code></td><td class="small"><code>${escapeHtml(a.metadata_json)}</code></td></tr>`).join('');
  return `${adminHeader({ title: `Commande ${order.reference}`, active: 'orders', user, searchParams })}
  <section class="section section-tight"><div class="container">
    <p><a href="/admin/commandes">← Retour aux commandes</a></p>
    <div class="admin-grid">
      <section class="card">
        <h2>Informations</h2>
        <dl class="kv">
          <div><dt>Statut</dt><dd>${statusBadge(order.status)}</dd></div>
          <div><dt>Référence</dt><dd><code>${escapeHtml(order.reference)}</code></dd></div>
          <div><dt>Client</dt><dd>${escapeHtml(order.email)}${order.user_id ? ' <span class="small muted">(compte)</span>' : ' <span class="small muted">(invité)</span>'}</dd></div>
          <div><dt>Destination</dt><dd>${escapeHtml(order.destination_name)}</dd></div>
          <div><dt>Offre</dt><dd>${escapeHtml(order.package_label)} · ${escapeHtml(order.package_sku)}</dd></div>
          <div><dt>Data / validité</dt><dd>${escapeHtml(order.data_label)} · ${Number(order.validity_days)} jours</dd></div>
          <div><dt>Total payé</dt><dd><strong>${formatEuro(order.total_cents)}</strong></dd></div>
          <div><dt>Coût fournisseur</dt><dd>${formatEuro(order.unit_cost_eur_cents)}</dd></div>
          <div><dt>Marge brute</dt><dd>${formatEuro(order.total_cents - order.unit_cost_eur_cents)}</dd></div>
          <div><dt>Paiement</dt><dd><code>${escapeHtml(order.payment_provider)}</code> · ${escapeHtml(order.payment_ref || '—')}</dd></div>
          <div><dt>Créée</dt><dd>${escapeHtml(formatDate(order.created_at))}</dd></div>
          <div><dt>Payée</dt><dd>${escapeHtml(formatDate(order.paid_at))}</dd></div>
          <div><dt>Livrée</dt><dd>${escapeHtml(formatDate(order.provisioned_at))}</dd></div>
          <div><dt>Remboursée</dt><dd>${escapeHtml(formatDate(order.refunded_at))}</dd></div>
          <div><dt>Conditions</dt><dd>${escapeHtml(order.terms_version)}${order.is_demo ? ' · <span class="badge badge-demo">Démo</span>' : ''}</dd></div>
          ${order.failure_code ? `<div><dt>Dernière erreur</dt><dd><code>${escapeHtml(order.failure_code)}</code></dd></div>` : ''}
        </dl>
        <div class="button-row">
          ${canRetry ? `<form method="post" action="/admin/commandes/${encodeURIComponent(order.id)}/relancer">
            <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
            <button class="btn btn-primary" type="submit">Relancer la livraison eSIM</button>
          </form>` : ''}
        </div>
      </section>
      <section class="card">
        <h2>Livraison eSIM</h2>
        ${esim ? `<dl class="kv">
          <div><dt>Fournisseur</dt><dd><code>${escapeHtml(esim.supplier)}</code></dd></div>
          <div><dt>Commande fournisseur</dt><dd><code>${escapeHtml(esim.supplier_order_id)}</code></dd></div>
          <div><dt>SIM fournisseur</dt><dd><code>${escapeHtml(esim.supplier_sim_id || '—')}</code></dd></div>
          <div><dt>Payload chiffré</dt><dd>AES-256-GCM · <code>${escapeHtml(esim.delivery_enc.slice(0, 18))}…</code></dd></div>
          <div><dt>Créée</dt><dd>${escapeHtml(formatDate(esim.created_at))}</dd></div>
        </dl>
        <p class="small muted">Les identifiants d’installation (LPA, QR, ICCID) ne sont pas affichés dans le back-office. Le client les consulte depuis son lien de commande.</p>` : '<p class="muted">Aucune eSIM préparée pour cette commande.</p>'}
        <h3>File de traitement</h3>
        ${job ? `<p>Type : <code>${escapeHtml(job.type)}</code> · ${statusBadge(job.status)} · tentatives : ${Number(job.attempts)}${job.last_error_code ? ` · erreur : <code>${escapeHtml(job.last_error_code)}</code>` : ''}</p>` : '<p class="muted">Aucune tâche.</p>'}
        <h3>Paiements</h3>
        ${paymentRows ? `<div class="table-wrap"><table><thead><tr><th>Fournisseur</th><th>Statut</th><th>Montant</th><th>Référence</th><th>Créé</th></tr></thead><tbody>${paymentRows}</tbody></table></div>` : '<p class="muted">Aucun paiement.</p>'}
        ${canRefund ? `<div class="danger-zone">
          <h3>Remboursement</h3>
          <p class="small">Le remboursement est déclenché auprès de <code>${escapeHtml(order.payment_provider)}</code>. Saisissez exactement la référence <strong>${escapeHtml(order.reference)}</strong> pour confirmer.</p>
          <form method="post" action="/admin/commandes/${encodeURIComponent(order.id)}/rembourser" data-confirm="Confirmer le remboursement de ${escapeHtml(order.reference)} ?">
            <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
            <label for="confirm-ref">Référence de commande</label>
            <input id="confirm-ref" name="confirmation" type="text" required autocomplete="off" placeholder="${escapeHtml(order.reference)}">
            <button class="btn btn-danger" type="submit">Rembourser ${formatEuro(order.total_cents)}</button>
          </form>
        </div>` : ''}
      </section>
    </div>
    <div class="admin-grid">
      <section class="card">
        <h2>Événements de paiement</h2>
        ${eventRows ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Fournisseur</th><th>Événement</th><th>Signature</th><th>État</th></tr></thead><tbody>${eventRows}</tbody></table></div>` : '<p class="muted">Aucun événement.</p>'}
      </section>
      <section class="card">
        <h2>Journal d’audit</h2>
        ${auditRows ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Acteur</th><th>Action</th><th>Détail</th></tr></thead><tbody>${auditRows}</tbody></table></div>` : '<p class="muted">Aucun événement.</p>'}
      </section>
    </div>
  </div></section>`;
}

export function adminCatalogPage({ destinations, packages, selectedDestinationId, stats, user, searchParams, csrfToken = '' }) {
  const selected = destinations.find((d) => d.id === selectedDestinationId) || null;
  const filterForm = `<form class="filters-form card" method="get" action="/admin/catalogue">
    <div class="field"><label for="dest-filter">Destination</label>
      <select id="dest-filter" name="destination">
        <option value="">Toutes les destinations</option>
        ${destinations.map((d) => `<option value="${escapeHtml(d.id)}" ${d.id === selectedDestinationId ? 'selected' : ''}>${escapeHtml(d.name_fr)}${d.is_demo ? ' (démo)' : ''}</option>`).join('')}
      </select>
    </div>
    <button class="btn btn-primary" type="submit">Filtrer</button>
  </form>`;
  const destinationCards = (selected ? [selected] : destinations).map((d) => {
    const list = packages.filter((p) => p.destination_id === d.id);
    return `<section class="card admin-destination">
      <div class="section-head">
        <div>
          <h2>${escapeHtml(d.name_fr)} ${d.is_demo ? '<span class="badge badge-demo">Démo</span>' : ''} ${d.is_active ? '' : '<span class="badge badge-cancelled">Inactive</span>'}</h2>
          <p class="small muted">/${escapeHtml(d.slug)} · ${escapeHtml(d.region || '—')} · ${list.length} offre(s)</p>
        </div>
        ${user.role === 'admin' ? `<form method="post" action="/admin/destinations/${encodeURIComponent(d.id)}/statut" class="inline-form">
          <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
          <input type="hidden" name="active" value="${d.is_active ? '0' : '1'}">
          <button class="btn btn-ghost btn-sm" type="submit">${d.is_active ? 'Désactiver la destination' : 'Activer la destination'}</button>
        </form>` : ''}
      </div>
      ${list.length === 0 ? '<p class="muted">Aucune offre.</p>' : `<div class="table-wrap"><table>
        <thead><tr><th>Offre</th><th>SKU</th><th>Fournisseur</th><th>Coût</th><th>Plancher</th><th>Prix de vente</th><th>Statut</th><th>Action</th></tr></thead>
        <tbody>${list.map((p) => `<tr>
          <td>${escapeHtml(p.label)} ${p.is_demo ? '<span class="badge badge-demo">Démo</span>' : ''}</td>
          <td><code class="small">${escapeHtml(p.sku)}</code><br><span class="small muted">${escapeHtml(p.supplier)}:${escapeHtml(p.supplier_package_id)}</span></td>
          <td>${formatEuro(p.unit_cost_eur_cents)}<br><span class="small muted">${p.supplier_retail_price_cents != null ? `${formatUsd(p.supplier_retail_price_cents)} min.` : '—'}</span></td>
          <td>${formatEuro(Math.max(p.unit_cost_eur_cents, p.min_sale_price_eur_cents))}</td>
          <td>${formatEuro(p.sale_price_cents)}</td>
          <td>${statusBadge(p.is_active ? 'active' : 'inactive')}</td>
          <td>
            ${user.role === 'admin' ? `<form class="price-form" method="post" action="/admin/offres/${encodeURIComponent(p.id)}/prix">
              <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
              <label class="sr-only" for="price-${escapeHtml(p.id)}">Nouveau prix en euros</label>
              <input id="price-${escapeHtml(p.id)}" name="prix" type="text" inputmode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" value="${(p.sale_price_cents / 100).toFixed(2).replace('.', ',')}" required>
              <label class="sr-only" for="reason-${escapeHtml(p.id)}">Motif</label>
              <input id="reason-${escapeHtml(p.id)}" name="motif" type="text" placeholder="Motif du changement" required minlength="5" maxlength="200">
              <button class="btn btn-primary btn-sm" type="submit">Modifier</button>
            </form>
            <form method="post" action="/admin/offres/${encodeURIComponent(p.id)}/statut" class="inline-form">
              <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
              <input type="hidden" name="active" value="${p.is_active ? '0' : '1'}">
              <button class="btn btn-ghost btn-sm" type="submit">${p.is_active ? 'Désactiver' : 'Activer'}</button>
            </form>` : '<span class="small muted">Lecture seule</span>'}
          </td>
        </tr>`).join('')}</tbody>
      </table></div>`}
    </section>`;
  }).join('');
  return `${adminHeader({ title: 'Catalogue', lead: 'Offres, prix de vente et disponibilité. Toute modification de prix est tracée.', active: 'catalog', user, searchParams })}
  <section class="section section-tight"><div class="container">
    <div class="alert alert-info" role="status">Source du catalogue : <strong>${escapeHtml(stats.catalogSource)}</strong> · ${Number(stats.activePackages)} offre(s) active(s) sur ${Number(stats.packages)} · ${Number(stats.demoPackages)} offre(s) de démonstration. Les prix de vente ne peuvent pas descendre sous le coût fournisseur ni sous le prix minimum imposé.</div>
    ${filterForm}
    ${destinationCards || '<div class="empty-state"><h2>Aucune destination</h2><p>Lancez la synchronisation du catalogue fournisseur ou le catalogue de démonstration.</p></div>'}
  </div></section>`;
}

export function adminUsersPage({ users, user, searchParams, csrfToken = '' }) {
  const roles = ['member', 'support', 'admin'];
  return `${adminHeader({ title: 'Utilisateurs', lead: 'Rôles et accès. Les administrateurs ne peuvent pas modifier leur propre rôle.', active: 'users', user, searchParams })}
  <section class="section section-tight"><div class="container">
    ${users.length === 0 ? '<div class="empty-state"><h2>Aucun utilisateur</h2></div>' : `<div class="table-wrap"><table><thead><tr><th>E-mail</th><th>Rôle</th><th>Commandes</th><th>Créé le</th>${user.role === 'admin' ? '<th>Modifier le rôle</th>' : ''}</tr></thead><tbody>
      ${users.map((u) => `<tr>
        <td>${escapeHtml(u.email)}${u.id === user.id ? ' <span class="small muted">(vous)</span>' : ''}</td>
        <td>${statusBadge(u.role)}</td>
        <td>${Number(u.order_count)}</td>
        <td class="small muted">${escapeHtml(formatDate(u.created_at))}</td>
        ${user.role === 'admin' ? `<td>${u.id === user.id ? '<span class="small muted">—</span>' : `<form class="inline-form" method="post" action="/admin/utilisateurs/${encodeURIComponent(u.id)}/role">
          <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
          <label class="sr-only" for="role-${escapeHtml(u.id)}">Rôle de ${escapeHtml(u.email)}</label>
          <select id="role-${escapeHtml(u.id)}" name="role">${roles.map((r) => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${r}</option>`).join('')}</select>
          <button class="btn btn-ghost btn-sm" type="submit">Mettre à jour</button>
        </form>`}</td>` : ''}
      </tr>`).join('')}
    </tbody></table></div>`}
  </div></section>`;
}

export function adminSupportPage({ tickets, filters, user, searchParams, csrfToken = '' }) {
  const statuses = ['', 'open', 'pending', 'resolved', 'closed'];
  return `${adminHeader({ title: 'Support', lead: 'Demandes reçues via le formulaire de contact. Les réponses par e-mail nécessitent un service d’envoi configuré.', active: 'support', user, searchParams })}
  <section class="section section-tight"><div class="container">
    <form class="filters-form card" method="get" action="/admin/support">
      <div class="field"><label for="ticket-statut">Statut</label><select id="ticket-statut" name="statut">${statuses.map((s) => `<option value="${s}" ${filters.status === s ? 'selected' : ''}>${s === '' ? 'Tous' : s}</option>`).join('')}</select></div>
      <button class="btn btn-primary" type="submit">Filtrer</button>
    </form>
    ${tickets.length === 0 ? '<div class="empty-state"><h2>Aucun ticket</h2><p>Les demandes envoyées depuis la page contact apparaissent ici.</p></div>' : tickets.map((t) => `<article class="card ticket-card">
      <div class="section-head">
        <div>
          <h2><code>${escapeHtml(t.reference)}</code> — ${escapeHtml(t.subject)}</h2>
          <p class="small muted">${escapeHtml(formatDate(t.created_at))} · ${escapeHtml(t.email)}${t.order_reference ? ` · Commande ${escapeHtml(t.order_reference)}` : ''} · catégorie ${escapeHtml(t.category)} · priorité ${escapeHtml(t.priority)}</p>
        </div>
        <div>${statusBadge(t.status)}</div>
      </div>
      <pre class="message-body">${escapeHtml(t.message)}</pre>
      <form class="filters-form" method="post" action="/admin/support/${encodeURIComponent(t.id)}">
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
        <div class="field"><label for="st-${escapeHtml(t.id)}">Statut</label><select id="st-${escapeHtml(t.id)}" name="status">${['open', 'pending', 'resolved', 'closed'].map((s) => `<option value="${s}" ${t.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
        <div class="field"><label for="pr-${escapeHtml(t.id)}">Priorité</label><select id="pr-${escapeHtml(t.id)}" name="priority">${['low', 'normal', 'high'].map((p) => `<option value="${p}" ${t.priority === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
        <button class="btn btn-primary btn-sm" type="submit">Mettre à jour</button>
      </form>
    </article>`).join('')}
  </div></section>`;
}

export function adminAuditPage({ logs, user, searchParams, csrfToken = '' }) {
  const rows = logs.map((a) => `<tr>
    <td class="small muted">${escapeHtml(formatDate(a.created_at))}</td>
    <td class="small">${escapeHtml(a.actor_role)}</td>
    <td><code>${escapeHtml(a.action)}</code></td>
    <td class="small">${escapeHtml(a.entity_type)}${a.entity_id ? ` · ${escapeHtml(a.entity_id)}` : ''}</td>
    <td class="small"><code class="log-meta">${escapeHtml(a.metadata_json)}</code></td>
  </tr>`).join('');
  return `${adminHeader({ title: 'Journal d’audit', lead: 'Actions sensibles : commandes, paiements, prix, rôles, support. Les secrets n’y sont jamais inscrits.', active: 'audit', user, searchParams })}
  <section class="section section-tight"><div class="container">
    ${logs.length === 0 ? '<div class="empty-state"><h2>Aucune entrée</h2></div>' : `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Acteur</th><th>Action</th><th>Entité</th><th>Métadonnées</th></tr></thead><tbody>${rows}</tbody></table></div>`}
  </div></section>`;
}
