import { escapeHtml, formatEuro, noticeFromQuery, safeJson } from '../html.js';

function alerts({ notice, error }) {
  return `${notice ? `<div class="alert alert-success" role="status">${escapeHtml(notice)}</div>` : ''}
  ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}`;
}

const ICONS = {
  search: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.2-3.2"></path></svg>',
  globe: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"></path></svg>',
  bolt: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z"></path></svg>',
  shield: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v5c0 4.4 3 8.3 7 10 4-1.7 7-5.6 7-10V6l-7-3Z"></path><path d="m9 12 2 2 4-4"></path></svg>',
  qr: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17 20h3v-3"></path></svg>',
  arrow: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>',
};

function destinationCard(dest) {
  const from = dest.from_price_cents != null ? `Dès ${formatEuro(dest.from_price_cents)}` : 'Bientôt disponible';
  return `<article class="card destination-card">
    <div class="destination-head">
      <span class="flag-code" aria-hidden="true">${escapeHtml(dest.country_code || '')}</span>
      <span class="muted small">${escapeHtml(dest.region || '')}</span>
    </div>
    <h3><a href="/esim/${escapeHtml(dest.slug)}">eSIM ${escapeHtml(dest.name_fr)}</a></h3>
    <p class="muted destination-summary">${escapeHtml(dest.summary_fr)}</p>
    <div class="destination-foot">
      <p class="price-line"><strong>${escapeHtml(from)}</strong> <span class="muted small">· ${Number(dest.package_count || 0)} offre(s)</span></p>
      <span class="card-arrow" aria-hidden="true">${ICONS.arrow}</span>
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

export function homePage({ destinations, regions = [], searchParams, user }) {
  const { notice, error } = noticeFromQuery(searchParams);
  const popular = destinations.slice(0, 12);
  const quick = destinations.slice(0, 5);
  const total = regions.reduce((sum, r) => sum + Number(r.count || 0), 0) || destinations.length;
  const searchIndex = destinations.map((d) => ({
    slug: d.slug,
    name: d.name_fr,
    nameEn: d.name_en || '',
    code: d.country_code || '',
    region: d.region || '',
    from: d.from_price_cents != null ? formatEuro(d.from_price_cents) : '',
    packages: Number(d.package_count || 0),
  }));
  return `
  <section class="hero">
    <div class="container hero-inner">
      <div class="hero-badge-row">
        <span class="pill-badge">${ICONS.globe}<span>eSIM data de voyage</span></span>
        <span class="pill-badge pill-badge-soft">Prix en EUR · Interface française</span>
      </div>
      <h1 class="hero-title">Votre forfait data prêt<br class="hide-sm"> avant l’embarquement.</h1>
      <p class="lead hero-lead">Choisissez votre destination, payez en ligne et recevez un QR code d’installation. À l’arrivée, activez votre eSIM et gardez votre carte SIM habituelle pour vos appels et messages.</p>
      <form class="search-form search-pill" method="get" action="/destinations" role="search" data-destination-search data-destinations="${escapeHtml(safeJson(searchIndex))}">
        <label class="sr-only" for="destination-search">Où allez-vous ?</label>
        <span class="search-icon" aria-hidden="true">${ICONS.search}</span>
        <input id="destination-search" name="q" type="search" placeholder="Où allez-vous ?" maxlength="80" autocomplete="off" enterkeyhint="search" role="combobox" aria-expanded="false" aria-controls="destination-suggestions" aria-autocomplete="list" aria-haspopup="listbox">
        <button class="btn btn-accent search-submit" type="submit">Trouver mon eSIM</button>
        <div class="search-suggestions" id="destination-suggestions" role="listbox" aria-label="Destinations suggérées" data-search-suggestions hidden></div>
      </form>
      <div class="quick-destinations">
        <span class="small muted">Destinations populaires :</span>
        ${quick.map((d) => `<a class="chip" href="/esim/${escapeHtml(d.slug)}">${escapeHtml(d.name_fr)}</a>`).join('')}
      </div>
      <ul class="hero-facts" aria-label="Points clés">
        <li>${ICONS.bolt}<span>Commande en ligne, sans carte SIM physique</span></li>
        <li>${ICONS.qr}<span>QR code et instructions après paiement</span></li>
        <li>${ICONS.shield}<span>Paiement traité par un prestataire sécurisé</span></li>
      </ul>
    </div>
  </section>

  <section class="sheet-section" aria-labelledby="titres-populaires">
    <div class="container">
      <div class="sheet">
        ${alerts({ notice, error })}
        <div class="section-head">
          <div>
            <p class="eyebrow">Destinations</p>
            <h2 id="titres-populaires">Destinations populaires</h2>
          </div>
          <a class="btn btn-ghost" href="/destinations">Toutes les destinations (${total}) ${ICONS.arrow}</a>
        </div>
        ${regions.length ? `<nav class="filter-chips" aria-label="Parcourir par région">
          <a class="filter-chip" href="/destinations">Toutes <span>${total}</span></a>
          ${regions.map((r) => `<a class="filter-chip" href="${escapeHtml(destinationsUrl({ region: r.region }))}">${escapeHtml(r.region)} <span>${Number(r.count)}</span></a>`).join('')}
        </nav>` : ''}
        <div class="grid-4">
          ${popular.map(destinationCard).join('')}
        </div>
        <p class="small muted sheet-note">Vérifiez que votre téléphone est compatible eSIM et désimlocké avant l’achat.</p>
      </div>
    </div>
  </section>

  <section class="section section-alt" id="comment-ca-marche" aria-labelledby="titre-comment">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="eyebrow">Parcours</p>
          <h2 id="titre-comment">Trois étapes, aucune carte SIM à retirer</h2>
        </div>
        <p class="small muted section-aside">Une eSIM est un profil numérique : vous pouvez garder votre SIM physique pour les appels et SMS.</p>
      </div>
      <div class="grid-3">
        <article class="card step-card">
          <span class="step-num">1</span>
          <h3>Choisir son forfait</h3>
          <p>Comparez les volumes de data et les durées de validité par destination. Les prix affichés sont en euros, TTC selon la configuration légale à confirmer.</p>
        </article>
        <article class="card step-card">
          <span class="step-num">2</span>
          <h3>Payer sans compte obligatoire</h3>
          <p>Vous pouvez commander en invité ou créer un compte pour retrouver vos commandes. Le paiement réel sera activé après configuration du compte marchand.</p>
        </article>
        <article class="card step-card">
          <span class="step-num">3</span>
          <h3>Installer et activer</h3>
          <p>Après confirmation du paiement, votre QR code et les instructions apparaissent dans votre espace commande. Installez l’eSIM avant le départ, activez-la à l’arrivée.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="titre-questions">
    <div class="container faq-layout">
      <div class="faq-intro">
        <p class="eyebrow">Questions fréquentes</p>
        <h2 id="titre-questions">Ce qu’il faut savoir avant d’acheter</h2>
        <p class="muted">Des réponses simples sur la compatibilité, la livraison et l’installation de votre eSIM.</p>
      </div>
      <div class="faq-list">
        <details class="faq">
          <summary>Mon téléphone est-il compatible ?</summary>
          <p>Votre téléphone doit être compatible eSIM et désimlocké. Les listes dépendent des modèles et des opérateurs : vérifiez les réglages de votre appareil ou la documentation du fabricant avant l’achat.</p>
        </details>
        <details class="faq">
          <summary>Quand vais-je recevoir mon eSIM ?</summary>
          <p>La livraison intervient après la confirmation du paiement par le prestataire. En cas d’indisponibilité temporaire du fournisseur, la commande reste payée et une nouvelle tentative de livraison est possible depuis le support ou l’administration.</p>
        </details>
        <details class="faq">
          <summary>Puis-je utiliser WhatsApp et mon numéro habituel ?</summary>
          <p>Oui, votre carte SIM physique peut rester active pour vos appels et messages si votre téléphone gère deux lignes. Les applications comme WhatsApp fonctionnent avec la connexion data de l’eSIM.</p>
        </details>
        <details class="faq">
          <summary>Comment fonctionnent les remboursements ?</summary>
          <p>La politique complète est disponible dans la page <a href="/legal/remboursement">Politique de remboursement</a>. Une eSIM déjà installée ou activée peut ne plus être remboursable ; les conditions définitives dépendent aussi du fournisseur.</p>
        </details>
        <div class="cta-band">
          <div>
            <h2>Une question sur une destination ou une commande ?</h2>
            <p class="muted">Écrivez-nous depuis le formulaire de support : chaque demande reçoit une référence.</p>
          </div>
          <a class="btn btn-accent" href="/contact">Contacter le support</a>
        </div>
      </div>
    </div>
  </section>`;
}

export function destinationsPage({ destinations, total = destinations.length, regions = [], region = '', query, sort = '', user, searchParams }) {
  const { notice, error } = noticeFromQuery(searchParams);
  const count = destinations.length;
  const summaryParts = [];
  if (query) summaryParts.push(`pour « ${escapeHtml(query)} »`);
  if (region) summaryParts.push(`en ${escapeHtml(region)}`);
  const activeFilters = Boolean(query || region || sort);
  return `
  <section class="page-head">
    <div class="container">
      <p class="eyebrow">Catalogue</p>
      <h1>Destinations eSIM</h1>
      <p class="lead">${Number(total)} destinations disponibles : filtrez par région ou recherchez un pays, puis choisissez votre forfait data.</p>
      <form class="search-form filters-form destination-filters" method="get" action="/destinations" role="search">
        ${region ? `<input type="hidden" name="region" value="${escapeHtml(region)}">` : ''}
        <label class="sr-only" for="q">Rechercher une destination</label>
        <input id="q" name="q" type="search" value="${escapeHtml(query || '')}" placeholder="Rechercher un pays, une région…" maxlength="80">
        <label class="sr-only" for="tri">Trier les destinations</label>
        <select id="tri" name="tri">
          <option value=""${sort === '' ? ' selected' : ''}>Populaires d’abord</option>
          <option value="az"${sort === 'az' ? ' selected' : ''}>Nom (A → Z)</option>
          <option value="prix"${sort === 'prix' ? ' selected' : ''}>Prix croissant</option>
        </select>
        <button class="btn btn-primary" type="submit">Rechercher</button>
      </form>
      ${alerts({ notice, error })}
    </div>
  </section>
  <section class="section section-tight">
    <div class="container">
      <nav class="filter-chips" aria-label="Filtrer par région">
        <a class="filter-chip${region ? '' : ' is-active'}" href="${escapeHtml(destinationsUrl({ q: query, tri: sort }))}">Toutes <span>${Number(total)}</span></a>
        ${regions.map((r) => `<a class="filter-chip${region === r.region ? ' is-active' : ''}" href="${escapeHtml(destinationsUrl({ q: query, region: r.region, tri: sort }))}"${region === r.region ? ' aria-current="true"' : ''}>${escapeHtml(r.region)} <span>${Number(r.count)}</span></a>`).join('')}
      </nav>
      <div class="results-bar">
        <p class="small muted">${count} destination${count > 1 ? 's' : ''}${summaryParts.length ? ` ${summaryParts.join(' ')}` : ''}</p>
        ${activeFilters ? '<a class="small" href="/destinations">Réinitialiser les filtres</a>' : ''}
      </div>
      ${count === 0
        ? `<div class="empty-state"><h2>Aucune destination trouvée</h2><p>Essayez un autre nom de pays ou une autre région, ou <a href="/destinations">affichez toutes les destinations</a>.</p></div>`
        : `<div class="grid-4">${destinations.map(destinationCard).join('')}</div>`}
    </div>
  </section>`;
}

export function destinationPage({ destination, packages, searchParams }) {
  const { notice, error } = noticeFromQuery(searchParams);
  const cards = packages.map((pkg) => `
    <article class="card package-card${pkg.is_demo ? ' demo-offer' : ''}">
      <div class="package-head">
        <h3>${escapeHtml(pkg.label)}</h3>
        ${pkg.is_demo ? '<span class="badge badge-demo">Démo</span>' : ''}
      </div>
      <dl class="spec-list">
        <div><dt>Data</dt><dd>${pkg.is_unlimited ? 'Illimité' : escapeHtml(pkg.label.split(' — ')[0])}</dd></div>
        <div><dt>Validité</dt><dd>${Number(pkg.validity_days)} jours</dd></div>
      </dl>
      <p class="package-price">${formatEuro(pkg.sale_price_cents)}</p>
      <a class="btn btn-primary btn-block" href="/commande?offre=${encodeURIComponent(pkg.sku)}">Choisir cette offre</a>
    </article>`).join('');
  return `
  <section class="page-head">
    <div class="container">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><a href="/">Accueil</a><span aria-hidden="true">/</span><a href="/destinations">Destinations</a><span aria-hidden="true">/</span><span aria-current="page">${escapeHtml(destination.name_fr)}</span></nav>
      <p class="eyebrow">${escapeHtml(destination.region || 'Destination')}</p>
      <h1>eSIM ${escapeHtml(destination.name_fr)}</h1>
      <p class="lead">${escapeHtml(destination.summary_fr)}</p>
      ${alerts({ notice, error })}
      ${searchParams?.get('cancelled') === '1' ? '<div class="alert alert-info" role="status">Paiement interrompu. Aucune somme n’a été débitée.</div>' : ''}
    </div>
  </section>
  <section class="section section-tight">
    <div class="container">
      <div class="notice-box">
        <strong>À vérifier avant d’acheter :</strong> votre téléphone doit être compatible eSIM et désimlocké. La couverture dépend des réseaux locaux disponibles sur place. ${escapeHtml(destination.coverage_note)}
      </div>
      ${packages.length === 0
        ? '<div class="empty-state"><h2>Aucune offre active</h2><p>Cette destination n’a pas encore de forfait disponible.</p></div>'
        : `<div class="grid-4">${cards}</div>`}
    </div>
  </section>
  <section class="section section-alt">
    <div class="container narrow">
      <h2>Installer votre eSIM</h2>
      <ol class="steps steps-large">
        <li><strong>Avant le départ, installez l’eSIM</strong> en scannant le QR code depuis un autre écran ou en suivant l’installation manuelle. Vous aurez besoin d’une connexion Wi-Fi.</li>
        <li><strong>À l’arrivée, activez la ligne eSIM</strong> et autorisez l’itinérance des données pour cette ligne si votre appareil le demande.</li>
        <li><strong>Gardez votre carte SIM habituelle</strong> pour vos appels et SMS. Vérifiez que la ligne eSIM est bien celle utilisée pour les données mobiles.</li>
      </ol>
      <p class="small muted">Les instructions exactes peuvent varier selon le modèle de téléphone et le fournisseur. Le détail fourni avec votre commande fait foi.</p>
    </div>
  </section>`;
}

export function checkoutPage({ pkg, email, user, notice, error, csrfToken = '' }) {
  const destination = { slug: pkg.destination_slug, name_fr: pkg.destination_name };
  return `
  <section class="page-head">
    <div class="container narrow">
      <p class="eyebrow">Commande</p>
      <h1>Finaliser votre commande</h1>
      <p class="lead">Vous commandez l’offre <strong>${escapeHtml(pkg.label)}</strong> pour l’<strong>${escapeHtml(destination.name_fr)}</strong>.</p>
      ${alerts({ notice, error })}
    </div>
  </section>
  <section class="section section-tight">
    <div class="container checkout-grid">
      <form class="card form-card" method="post" action="/commande" novalidate>
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
        <input type="hidden" name="offre" value="${escapeHtml(pkg.sku)}">
        <h2>Vos informations</h2>
        <div class="field">
          <label for="email">Adresse e-mail</label>
          <input id="email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(email || user?.email || '')}" aria-describedby="email-help">
          <p id="email-help" class="hint">Sert à identifier votre commande et à vous contacter en cas de problème de livraison. Aucun e-mail réel n’est envoyé tant que le service d’e-mail n’est pas configuré.</p>
        </div>
        <div class="field checkbox-field">
          <input id="terms" name="terms" type="checkbox" value="1" required>
          <label for="terms">J’accepte les <a href="/legal/cgv" target="_blank" rel="noopener">conditions générales de vente</a>, la <a href="/legal/confidentialite" target="_blank" rel="noopener">politique de confidentialité</a> et la <a href="/legal/remboursement" target="_blank" rel="noopener">politique de remboursement</a>. Je reconnais que l’eSIM est un contenu numérique fourni après paiement.</label>
        </div>
        <p class="small muted">Le montant final est recalculé côté serveur à partir de l’offre enregistrée. Aucune donnée de carte bancaire n’est stockée sur ce site : le paiement réel utilise une page hébergée par le prestataire.</p>
        <button class="btn btn-primary btn-block btn-lg" type="submit">Payer ${formatEuro(pkg.sale_price_cents)}</button>
        ${!user ? '<p class="small muted center">Vous pouvez commander sans compte. <a href="/connexion?next=/commande%3Foffre%3D' + encodeURIComponent(pkg.sku) + '">Se connecter</a> pour retrouver la commande dans votre compte.</p>' : '<p class="small muted center">Commande rattachée à votre compte.</p>'}
      </form>
      <aside class="card summary-card" aria-labelledby="recap-titre">
        <h2 id="recap-titre">Récapitulatif</h2>
        <div class="summary-row"><span>Destination</span><strong>${escapeHtml(destination.name_fr)}</strong></div>
        <div class="summary-row"><span>Forfait</span><strong>${escapeHtml(pkg.label)}</strong></div>
        <div class="summary-row"><span>Validité</span><strong>${Number(pkg.validity_days)} jours</strong></div>
        <div class="summary-row"><span>Livraison</span><strong>QR code après paiement</strong></div>
        <hr>
        <div class="summary-total"><span>Total</span><strong>${formatEuro(pkg.sale_price_cents)}</strong></div>
        <p class="small muted">Devise : EUR. Prix TTC selon la configuration fiscale à confirmer. ${pkg.is_demo ? 'Offre de démonstration : aucun débit réel, aucune connectivité réelle.' : ''}</p>
      </aside>
    </div>
  </section>`;
}

export function contactPage({ user, successRef, error, values = {}, csrfToken = '' }) {
  return `
  <section class="page-head">
    <div class="container narrow">
      <p class="eyebrow">Support</p>
      <h1>Une question ? Écrivez-nous.</h1>
      <p class="lead">Décrivez votre demande. Si elle concerne une commande, indiquez sa référence (format TRK-…). Chaque demande reçoit une référence de suivi.</p>
    </div>
  </section>
  <section class="section section-tight">
    <div class="container narrow">
      ${successRef ? `<div class="alert alert-success" role="status">Votre demande a bien été enregistrée sous la référence <strong>${escapeHtml(successRef)}</strong>. Conservez-la pour tout suivi.</div>` : ''}
      ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}
      <form class="card form-card" method="post" action="/contact">
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
        <div class="field">
          <label for="contact-email">Adresse e-mail</label>
          <input id="contact-email" name="email" type="email" autocomplete="email" required maxlength="254" value="${escapeHtml(values.email || user?.email || '')}">
        </div>
        <div class="field">
          <label for="order-reference">Référence de commande <span class="muted">(facultatif)</span></label>
          <input id="order-reference" name="order_reference" type="text" maxlength="40" value="${escapeHtml(values.order_reference || '')}" placeholder="TRK-…">
        </div>
        <div class="field">
          <label for="category">Catégorie</label>
          <select id="category" name="category">
            <option value="general">Question générale</option>
            <option value="commande">Commande et paiement</option>
            <option value="installation">Installation de l’eSIM</option>
            <option value="remboursement">Remboursement</option>
            <option value="autre">Autre</option>
          </select>
        </div>
        <div class="field">
          <label for="subject">Objet</label>
          <input id="subject" name="subject" type="text" required maxlength="150" value="${escapeHtml(values.subject || '')}">
        </div>
        <div class="field">
          <label for="message">Message</label>
          <textarea id="message" name="message" rows="6" required maxlength="4000">${escapeHtml(values.message || '')}</textarea>
        </div>
        <button class="btn btn-primary" type="submit">Envoyer la demande</button>
        <p class="small muted">Ne transmettez jamais de mot de passe, de clé API, de code bancaire ou de code de sécurité par ce formulaire.</p>
      </form>
    </div>
  </section>`;
}

export function legalPage({ title, html }) {
  return `
  <section class="page-head">
    <div class="container narrow">
      <p class="eyebrow">Informations légales</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="small muted">Version de travail — à valider par un professionnel du droit avant publication.</p>
    </div>
  </section>
  <section class="section section-tight">
    <div class="container narrow legal-content">${html}</div>
  </section>`;
}

export function demoPaymentPage({ payment, order, token, csrfToken = '' }) {
  return `
  <section class="page-head">
    <div class="container narrow">
      <p class="eyebrow">Paiement de démonstration</p>
      <h1>Simuler le paiement</h1>
      <div class="alert alert-info" role="status">Environnement de démonstration : aucun débit réel ne sera effectué. Le paiement de production n’est pas configuré.</div>
    </div>
  </section>
  <section class="section section-tight">
    <div class="container narrow">
      <div class="card summary-card">
        <h2>Commande ${escapeHtml(order.reference)}</h2>
        <div class="summary-row"><span>Offre</span><strong>${escapeHtml(order.package_label)} — ${escapeHtml(order.destination_name)}</strong></div>
        <div class="summary-row"><span>E-mail</span><strong>${escapeHtml(order.email)}</strong></div>
        <div class="summary-total"><span>Montant simulé</span><strong>${formatEuro(order.total_cents)}</strong></div>
        <p class="small muted">Statut du paiement : ${escapeHtml(payment.status)}. En production, vous seriez redirigé vers la page sécurisée du prestataire de paiement.</p>
        ${payment.status === 'pending' ? `
        <form method="post" action="/demo-paiement/${encodeURIComponent(payment.provider_ref)}" class="button-row">
          <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
          <input type="hidden" name="t" value="${escapeHtml(token)}">
          <button class="btn btn-primary" type="submit" name="action" value="confirm">Simuler un paiement réussi</button>
          <button class="btn btn-ghost" type="submit" name="action" value="cancel">Simuler un échec</button>
        </form>` : '<p><a class="btn btn-primary" href="/order/' + encodeURIComponent(token) + '">Voir la commande</a></p>'}
      </div>
    </div>
  </section>`;
}
