import { escapeHtml, formatEuro, noticeFromQuery } from '../html.js';

const ICONS = {
  arrow: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>',
  check: '<svg class="icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg>',
  qr: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M17 20h3v-3"></path></svg>',
  phone: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="3"></rect><path d="M10 5h4M11 18h2"></path></svg>',
  globe: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"></path></svg>',
  shield: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v5c0 4.4 3 8.3 7 10 4-1.7 7-5.6 7-10V6l-7-3Z"></path><path d="m9 12 2 2 4-4"></path></svg>',
  sim: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 2h7l5 5v15H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"></path><path d="M14 2v6h5M9 12h6v6H9zM12 12v6M9 15h6"></path></svg>',
  wallet: '<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h14a2 2 0 0 1 2 2v12H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12"></path><path d="M15 10h7v5h-7a2.5 2.5 0 0 1 0-5Z"></path></svg>',
  info: '<svg class="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v6M12 7v.01"></path></svg>',
};

function countryFlag(countryCode) {
  const code = String(countryCode || '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return code || '🌐';
  return String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0)));
}

function dataLabel(pkg) {
  if (pkg.is_unlimited) return 'Illimité';
  const mb = Number(pkg.data_mb || 0);
  if (mb >= 1024 && mb % 1024 === 0) return `${mb / 1024} Go`;
  if (mb >= 1024) return `${(mb / 1024).toFixed(1).replace('.', ',')} Go`;
  if (mb > 0) return `${mb} Mo`;
  return String(pkg.label || 'Forfait data').split(' — ')[0];
}

function pricePerGo(pkg) {
  const mb = Number(pkg.data_mb || 0);
  if (pkg.is_unlimited || mb < 1024) return '';
  return `${formatEuro(Math.round(Number(pkg.sale_price_cents) / (mb / 1024)))} / Go`;
}

function validityLabel(packages) {
  const days = packages.map((pkg) => Number(pkg.validity_days)).filter((day) => day > 0);
  if (!days.length) return 'Selon le forfait choisi';
  const min = Math.min(...days);
  const max = Math.max(...days);
  return min === max ? `${min} jours` : `De ${min} à ${max} jours`;
}

function alerts({ notice, error }) {
  return `${notice ? `<div class="alert alert-success" role="status">${escapeHtml(notice)}</div>` : ''}
  ${error ? `<div class="alert alert-error" role="alert">${escapeHtml(error)}</div>` : ''}`;
}

function relatedCountryCard(destination) {
  const price = destination.from_price_cents != null ? `Dès ${formatEuro(destination.from_price_cents)}` : 'Voir les offres';
  return `<a class="related-country-card" href="/esim/${escapeHtml(destination.slug)}">
    <span class="related-country-flag" aria-hidden="true">${escapeHtml(countryFlag(destination.country_code))}</span>
    <span class="related-country-body">
      <strong>${escapeHtml(destination.name_fr)}</strong>
      <span>${escapeHtml(price)}</span>
    </span>
    <span class="related-country-arrow" aria-hidden="true">${ICONS.arrow}</span>
  </a>`;
}

export function destinationPage({ destination, packages, relatedDestinations = [], searchParams }) {
  const { notice, error } = noticeFromQuery(searchParams || new URLSearchParams());
  const countryName = escapeHtml(destination.name_fr);
  const flag = escapeHtml(countryFlag(destination.country_code));
  const selected = packages[0] || null;
  const fromPrice = packages.length ? Math.min(...packages.map((pkg) => Number(pkg.sale_price_cents))) : null;
  const validity = validityLabel(packages);

  const planOptions = packages.map((pkg, index) => {
    const data = dataLabel(pkg);
    const perGo = pricePerGo(pkg);
    const isSelected = index === 0;
    return `<label class="country-plan${isSelected ? ' is-selected' : ''}${pkg.is_demo ? ' demo-offer' : ''}" data-plan-option>
      <input class="country-plan-radio" type="radio" name="offre" value="${escapeHtml(pkg.sku)}"${isSelected ? ' checked' : ''}
        data-plan-input data-data="${escapeHtml(data)}" data-validity="${Number(pkg.validity_days)} jours"
        data-price="${escapeHtml(formatEuro(pkg.sale_price_cents))}" data-per-go="${escapeHtml(perGo)}" data-demo="${pkg.is_demo ? '1' : '0'}">
      <span class="plan-check" aria-hidden="true">${ICONS.check}</span>
      <span class="plan-main">
        <span class="plan-data-row">
          <strong>${escapeHtml(data)}</strong>
          ${pkg.is_demo ? '<span class="badge badge-demo">Démo</span>' : ''}
        </span>
        <span class="plan-validity">${Number(pkg.validity_days)} jours de validité</span>
      </span>
      <span class="plan-price">
        <strong>${formatEuro(pkg.sale_price_cents)}</strong>
        ${perGo ? `<span>${escapeHtml(perGo)}</span>` : '<span>Prix du forfait</span>'}
      </span>
    </label>`;
  }).join('');

  const purchaseBlock = packages.length ? `
    <div class="country-buy-grid">
      <div class="country-packages-panel">
        <form id="country-package-form" method="get" action="/commande" data-package-form>
          <fieldset class="country-package-fieldset">
            <legend class="sr-only">Choisissez un forfait eSIM pour ${countryName}</legend>
            <div class="plan-list-head">
              <span class="plan-type"><span aria-hidden="true"></span>Forfaits prépayés</span>
              <span class="small muted">${packages.length} offre${packages.length > 1 ? 's' : ''} disponible${packages.length > 1 ? 's' : ''}</span>
            </div>
            <div class="country-plan-list">${planOptions}</div>
          </fieldset>
        </form>
        <div class="compatibility-note" id="compatibilite">
          <span class="compatibility-icon" aria-hidden="true">${ICONS.phone}</span>
          <div>
            <strong>Avant l’achat, vérifiez votre appareil</strong>
            <p>Votre téléphone doit être compatible eSIM et désimlocké. Une connexion Wi-Fi est nécessaire pour l’installation.</p>
          </div>
        </div>
      </div>

      <aside class="country-order-card" aria-labelledby="order-summary-title">
        <p class="order-card-kicker">Votre sélection</p>
        <div class="order-country">
          <span class="order-country-flag" aria-hidden="true">${flag}</span>
          <div><strong id="order-summary-title">eSIM ${countryName}</strong><span>1 destination · Data mobile</span></div>
        </div>
        <dl class="order-plan-specs">
          <div><dt>Données</dt><dd data-summary-data>${escapeHtml(dataLabel(selected))}</dd></div>
          <div><dt>Validité</dt><dd data-summary-validity>${Number(selected.validity_days)} jours</dd></div>
          <div><dt>Livraison</dt><dd>QR code</dd></div>
        </dl>
        <div class="order-total" aria-live="polite"><span>Total</span><strong data-summary-price>${formatEuro(selected.sale_price_cents)}</strong></div>
        <p class="order-per-go small muted" data-summary-per-go>${escapeHtml(pricePerGo(selected))}</p>
        <button class="btn btn-primary btn-block btn-lg order-submit" type="submit" form="country-package-form" data-plan-submit>Choisir cette offre ${ICONS.arrow}</button>
        <p class="order-next-step small muted">Vous vérifierez votre commande avant le paiement.</p>
        ${selected.is_demo ? '<p class="order-demo-note" data-summary-demo>Offre de démonstration : aucun débit réel et aucune connectivité réelle.</p>' : '<p class="order-demo-note" data-summary-demo hidden>Offre de démonstration : aucun débit réel et aucune connectivité réelle.</p>'}
        <ul class="order-reassurance">
          <li>${ICONS.qr}<span>QR code disponible après confirmation du paiement</span></li>
          <li>${ICONS.shield}<span>Paiement traité par le prestataire configuré</span></li>
        </ul>
        <a class="order-compatibility-link" href="#compatibilite">Vérifier la compatibilité ${ICONS.arrow}</a>
      </aside>
    </div>` : '<div class="empty-state"><h2>Aucune offre active</h2><p>Cette destination n’a pas encore de forfait disponible. Vous pouvez nous contacter pour préparer votre voyage.</p><a class="btn btn-primary" href="/contact">Contacter le support</a></div>';

  return `
  <section class="country-hero">
    <div class="container">
      <nav class="breadcrumb" aria-label="Fil d’Ariane"><a href="/">Accueil</a><span aria-hidden="true">/</span><a href="/destinations">Destinations</a><span aria-hidden="true">/</span><span aria-current="page">${countryName}</span></nav>
      <div class="country-hero-panel">
        <div class="country-hero-copy">
          <div class="country-hero-badges">
            <span class="country-kicker">eSIM de voyage</span>
            ${destination.region ? `<span class="country-region">${escapeHtml(destination.region)}</span>` : ''}
          </div>
          <h1>eSIM ${countryName}</h1>
          <p class="country-hero-lead">${escapeHtml(destination.summary_fr)}</p>
          <ul class="country-hero-facts">
            <li>${ICONS.check}<span>Sans carte SIM physique</span></li>
            <li>${ICONS.check}<span>Installation par QR code</span></li>
            <li>${ICONS.check}<span>Votre SIM habituelle peut rester active</span></li>
          </ul>
          ${fromPrice != null ? `<div class="country-hero-action">
            <p>Forfaits dès <strong>${formatEuro(fromPrice)}</strong></p>
            <a class="btn btn-primary" href="#forfaits">Voir les forfaits ${ICONS.arrow}</a>
          </div>` : ''}
        </div>
        <div class="country-visual" aria-hidden="true">
          <span class="country-visual-code">${escapeHtml(destination.country_code || 'eSIM')}</span>
          <span class="country-visual-orbit orbit-one"></span>
          <span class="country-visual-orbit orbit-two"></span>
          <div class="country-flag-disc"><span>${flag}</span></div>
          <div class="country-connection-card">
            <span class="connection-dot"></span>
            <div><strong>eSIM ${countryName}</strong><span>Data · prête à installer</span></div>
            ${ICONS.sim}
          </div>
        </div>
      </div>
      ${alerts({ notice, error })}
      ${searchParams?.get('cancelled') === '1' ? '<div class="alert alert-info" role="status">Paiement interrompu. Aucune somme n’a été débitée.</div>' : ''}
    </div>
  </section>

  <nav class="country-anchor-nav" aria-label="Sur cette page">
    <div class="container country-anchor-inner">
      <a href="#forfaits">Forfaits</a>
      <a href="#details">Détails</a>
      <a href="#installation">Installation</a>
      <a href="#faq">Questions fréquentes</a>
    </div>
  </nav>

  <section class="section country-plans-section" id="forfaits" aria-labelledby="plans-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><p class="eyebrow">À vous de choisir</p><h2 id="plans-title">Votre forfait data pour ${countryName}</h2></div>
        <p class="small muted section-aside">Sélectionnez le volume de données et la durée qui correspondent à votre séjour.</p>
      </div>
      ${purchaseBlock}
      ${packages.length ? `<ul class="country-trust-strip" aria-label="Informations d’achat">
        <li>${ICONS.wallet}<div><strong>Prix affichés en euros</strong><span>Le montant est revérifié avant le paiement</span></div></li>
        <li>${ICONS.qr}<div><strong>Livraison numérique</strong><span>Aucun envoi postal, aucune carte à retirer</span></div></li>
        <li>${ICONS.globe}<div><strong>Une destination</strong><span>Couverture pour votre voyage : ${countryName}</span></div></li>
      </ul>` : ''}
    </div>
  </section>

  <section class="section section-alt country-details-section" id="details" aria-labelledby="details-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><p class="eyebrow">Le détail, simplement</p><h2 id="details-title">Tout savoir sur votre eSIM ${countryName}</h2></div>
      </div>
      <div class="country-details-grid">
        <article class="country-info-card">
          <div class="country-info-card-head"><span>${ICONS.sim}</span><h3>Détails du forfait</h3></div>
          <dl class="country-spec-list">
            <div><dt>Destination</dt><dd>${countryName}</dd></div>
            <div><dt>Couverture</dt><dd>1 pays</dd></div>
            <div><dt>Type de forfait</dt><dd>Données uniquement</dd></div>
            <div><dt>Validité disponible</dt><dd>${escapeHtml(validity)}</dd></div>
            <div><dt>Activation</dt><dd>À l’arrivée, après installation</dd></div>
            <div><dt>Livraison</dt><dd>QR code après paiement confirmé</dd></div>
          </dl>
        </article>
        <article class="country-info-card">
          <div class="country-info-card-head"><span>${ICONS.phone}</span><h3>Spécifications techniques</h3></div>
          <dl class="country-spec-list">
            <div><dt>Appareil</dt><dd>Compatible eSIM et désimlocké</dd></div>
            <div><dt>Installation</dt><dd>Connexion Wi-Fi requise</dd></div>
            <div><dt>Itinérance data</dt><dd>À activer pour l’eSIM si demandé</dd></div>
            <div><dt>SIM principale</dt><dd>Peut rester installée</dd></div>
            <div><dt>Réseau</dt><dd>Selon la couverture locale disponible</dd></div>
            <div><dt>Utilisation</dt><dd>Navigation, messageries et applications</dd></div>
          </dl>
        </article>
      </div>
      <article class="country-about-card">
        <div>
          <p class="eyebrow">Voyagez connecté</p>
          <h3>À propos de l’eSIM pour ${countryName}</h3>
        </div>
        <div class="country-about-copy">
          <p>Préparez votre connexion data avant le départ et conservez votre carte SIM physique dans votre téléphone. Une fois sur place, sélectionnez l’eSIM pour les données mobiles afin d’utiliser vos applications de navigation, de messagerie et de voyage.</p>
          <p>La couverture et la qualité de connexion dépendent des réseaux locaux et de votre position. ${escapeHtml(destination.coverage_note)}</p>
          <p class="small muted">Les appels et SMS traditionnels ne sont pas inclus dans les forfaits data. Les appels via des applications utilisent votre connexion Internet.</p>
        </div>
      </article>
    </div>
  </section>

  <section class="section" id="installation" aria-labelledby="installation-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><p class="eyebrow">Prête en trois étapes</p><h2 id="installation-title">Comment fonctionne votre eSIM ${countryName} ?</h2></div>
        <p class="small muted section-aside">Installez-la tranquillement avant le voyage, puis activez les données lorsque vous êtes prêt.</p>
      </div>
      <div class="country-steps-grid">
        <article class="country-step-card">
          <div class="country-step-visual"><span class="step-num">1</span>${ICONS.sim}</div>
          <h3>Choisissez votre forfait</h3>
          <p>Comparez les données et les jours de validité. Vérifiez aussi que votre appareil accepte les eSIM et qu’il est désimlocké.</p>
        </article>
        <article class="country-step-card">
          <div class="country-step-visual"><span class="step-num">2</span>${ICONS.qr}</div>
          <h3>Recevez votre QR code</h3>
          <p>Après confirmation du paiement, retrouvez le QR code et les instructions dans votre espace commande.</p>
        </article>
        <article class="country-step-card">
          <div class="country-step-visual"><span class="step-num">3</span>${ICONS.globe}</div>
          <h3>Installez, puis connectez-vous</h3>
          <p>Scannez le QR code avec une connexion Wi-Fi. À l’arrivée, activez la ligne eSIM et son itinérance data si nécessaire.</p>
        </article>
      </div>
      <p class="small muted country-install-note">Les étapes exactes varient selon le téléphone et le fournisseur. Les instructions fournies avec votre commande font foi.</p>
    </div>
  </section>

  <section class="section country-benefits-section" aria-labelledby="benefits-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><p class="eyebrow">Pensé pour le voyage</p><h2 id="benefits-title">Moins de logistique, plus de liberté</h2></div>
      </div>
      <div class="country-benefits-grid">
        <article class="country-benefit-card"><span>${ICONS.sim}</span><h3>Aucune SIM à échanger</h3><p>Votre eSIM s’ajoute numériquement à votre appareil compatible, sans puce physique à retirer.</p></article>
        <article class="country-benefit-card"><span>${ICONS.phone}</span><h3>Gardez votre numéro</h3><p>Si votre téléphone gère deux lignes, votre SIM habituelle peut rester active pour vos appels et SMS.</p></article>
        <article class="country-benefit-card"><span>${ICONS.wallet}</span><h3>Un prix clair en euros</h3><p>Le forfait, sa durée et son montant sont visibles avant de passer à l’étape du paiement.</p></article>
        <article class="country-benefit-card"><span>${ICONS.shield}</span><h3>Préparez tout avant de partir</h3><p>Installez votre eSIM à domicile avec le Wi-Fi et gardez les instructions à portée de main.</p></article>
      </div>
    </div>
  </section>

  <section class="section section-alt" id="faq" aria-labelledby="faq-title">
    <div class="container faq-layout">
      <div class="faq-intro">
        <p class="eyebrow">Questions fréquentes</p>
        <h2 id="faq-title">Votre eSIM ${countryName}, sans zone d’ombre</h2>
        <p class="muted">Compatibilité, installation, données et paiement : les réponses utiles avant votre départ.</p>
        <a class="btn btn-ghost faq-contact-button" href="/contact">Poser une question ${ICONS.arrow}</a>
      </div>
      <div class="faq-list">
        <details class="faq">
          <summary>Mon téléphone est-il compatible avec l’eSIM ${countryName} ?</summary>
          <p>Il doit prendre en charge la technologie eSIM et être désimlocké. Vérifiez les réglages de votre appareil ou la documentation du fabricant avant l’achat. La compatibilité ne dépend pas du pays visité, mais du modèle et parfois de l’opérateur d’origine.</p>
        </details>
        <details class="faq">
          <summary>Quand installer et activer mon eSIM ?</summary>
          <p>Installez-la avant le départ avec une connexion Wi-Fi et gardez le QR code accessible. À l’arrivée, activez la ligne eSIM pour les données mobiles et, si votre appareil le demande, l’itinérance des données sur cette ligne. Les instructions de la commande précisent les conditions d’activation et de validité.</p>
        </details>
        <details class="faq">
          <summary>Puis-je conserver WhatsApp et mon numéro habituel ?</summary>
          <p>Oui, l’utilisation d’une eSIM data ne change pas le numéro associé à votre compte WhatsApp. Si votre téléphone gère deux lignes, vous pouvez aussi conserver votre SIM physique pour les appels et SMS, tout en choisissant l’eSIM pour les données mobiles.</p>
        </details>
        <details class="faq">
          <summary>Les appels et les SMS sont-ils inclus ?</summary>
          <p>Les forfaits présentés sur cette page sont des forfaits data : ils n’incluent pas de minutes d’appel ni de SMS traditionnels. Vous pouvez utiliser des applications de messagerie et d’appel via Internet, qui consomment les données du forfait.</p>
        </details>
        <details class="faq">
          <summary>Quel volume de données choisir pour ${countryName} ?</summary>
          <p>Cela dépend de la durée du séjour et de vos usages. La navigation et les messageries consomment généralement moins que la vidéo ou le partage de connexion. Comparez les volumes et durées affichés, puis prévoyez une marge adaptée à vos habitudes.</p>
        </details>
        <details class="faq">
          <summary>Que se passe-t-il après le paiement ?</summary>
          <p>Après confirmation par le prestataire de paiement, la commande est préparée. Votre QR code et les instructions deviennent accessibles dans l’espace commande. Si la livraison ne peut pas être finalisée immédiatement, la commande conserve son statut et sa référence de suivi.</p>
        </details>
        <details class="faq">
          <summary>Comment fonctionnent les remboursements ?</summary>
          <p>Les conditions sont détaillées dans la <a href="/legal/remboursement">politique de remboursement</a>. Une eSIM déjà installée ou activée peut ne plus être remboursable ; les conditions applicables dépendent aussi du fournisseur.</p>
        </details>
        <div class="cta-band">
          <div><h2>Une question avant votre voyage ?</h2><p class="muted">Notre formulaire de support vous donne une référence de suivi.</p></div>
          <a class="btn btn-primary" href="/contact">Contacter le support</a>
        </div>
      </div>
    </div>
  </section>

  ${relatedDestinations.length ? `<section class="section related-countries-section" aria-labelledby="related-title">
    <div class="container">
      <div class="section-head country-section-head">
        <div><p class="eyebrow">Continuez votre itinéraire</p><h2 id="related-title">D’autres destinations à découvrir</h2></div>
        <a class="btn btn-ghost" href="/destinations">Toutes les destinations ${ICONS.arrow}</a>
      </div>
      <div class="related-countries-grid">${relatedDestinations.map(relatedCountryCard).join('')}</div>
    </div>
  </section>` : ''}

  ${packages.length ? `<div class="mobile-buy-bar" data-mobile-buy-bar>
    <div class="mobile-buy-summary"><span data-mobile-summary-plan>${escapeHtml(dataLabel(selected))} · ${Number(selected.validity_days)} jours</span><strong data-summary-price>${formatEuro(selected.sale_price_cents)}</strong></div>
    <button class="btn btn-primary" type="submit" form="country-package-form" data-mobile-plan-submit>Choisir ${ICONS.arrow}</button>
  </div>` : ''}`;
}
