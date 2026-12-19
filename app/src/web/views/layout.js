import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { escapeHtml } from '../html.js';

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../public');

function assetVersion(file) {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(path.join(PUBLIC_DIR, file))).digest('hex').slice(0, 10);
  } catch {
    return '1';
  }
}

const CSS_VERSION = assetVersion('styles.css');
const JS_VERSION = assetVersion('app.js');

export function layout({ title, description = '', user = null, csrfToken = '', demoCatalog = false, content = '', noindex = false, bodyClass = '' }) {
  const staff = user && (user.role === 'admin' || user.role === 'support');
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} — TrekSIM</title>
  <meta name="description" content="${escapeHtml(description || 'Forfaits eSIM data internationaux : achetez, recevez votre QR code et connectez-vous à l’arrivée.')}">
  ${noindex ? '<meta name="robots" content="noindex, nofollow">' : ''}
  <link rel="stylesheet" href="/static/styles.css?v=${CSS_VERSION}">
  <script src="/static/app.js?v=${JS_VERSION}" defer></script>
</head>
<body class="${escapeHtml(bodyClass)}">
  <a class="skip-link" href="#contenu">Aller au contenu</a>
  ${demoCatalog ? `<div class="demo-ribbon" role="status">Catalogue de démonstration — offres, prix et eSIM simulés. Aucune vente réelle n’est effectuée.</div>` : ''}
  <header class="site-header" data-site-header>
    <div class="container header-inner">
      <a class="brand" href="/" aria-label="TrekSIM, accueil">
        <span class="brand-mark" aria-hidden="true">T</span>
        <span>Trek<span>SIM</span></span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-menu" aria-label="Ouvrir le menu" data-nav-toggle>
        <span class="nav-toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
        <span class="nav-toggle-label" data-nav-label>Menu</span>
      </button>
      <div class="site-menu" id="site-menu" data-site-menu>
        <nav class="main-nav" aria-label="Navigation principale">
          <a href="/destinations">Destinations</a>
          <a href="/#comment-ca-marche">Comment ça marche</a>
          <a href="/contact">Aide</a>
          ${user ? '<a href="/compte">Mon compte</a>' : ''}
          ${staff ? '<a href="/admin">Admin</a>' : ''}
        </nav>
        <div class="header-actions">
          ${user
            ? `<span class="user-chip" title="${escapeHtml(user.email)}">${escapeHtml(user.email.split('@')[0])}</span>
               <form method="post" action="/deconnexion" class="inline-form">
                 <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
                 <button class="btn btn-dark btn-sm" type="submit">Déconnexion</button>
               </form>`
            : `<a class="btn btn-ghost btn-sm" href="/inscription">Créer un compte</a>
               <a class="btn btn-dark btn-sm" href="/connexion">Se connecter</a>`}
        </div>
      </div>
    </div>
  </header>
  <main id="contenu" class="site-main">
    ${content}
  </main>
  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <a class="brand brand-footer" href="/"><span class="brand-mark" aria-hidden="true">T</span><span>Trek<span>SIM</span></span></a>
        <p class="muted small">Forfaits eSIM data pour voyageurs francophones : une destination, une offre, un QR code prêt à installer. Nom de travail et offre de démonstration tant que les fournisseurs et la structure légale ne sont pas validés.</p>
      </div>
      <div>
        <h2 class="footer-title">Produit</h2>
        <ul class="footer-links">
          <li><a href="/destinations">Destinations</a></li>
          <li><a href="/#comment-ca-marche">Comment ça marche</a></li>
          <li><a href="/contact">Support</a></li>
        </ul>
      </div>
      <div>
        <h2 class="footer-title">Informations</h2>
        <ul class="footer-links">
          <li><a href="/legal/mentions-legales">Mentions légales</a></li>
          <li><a href="/legal/cgv">Conditions de vente</a></li>
          <li><a href="/legal/confidentialite">Confidentialité</a></li>
          <li><a href="/legal/cookies">Cookies</a></li>
          <li><a href="/legal/remboursement">Remboursement</a></li>
          <li><a href="/legal/usage-acceptable">Usage acceptable</a></li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© ${new Date().getFullYear()} TrekSIM — nom de travail. Textes juridiques en brouillon, à valider.</span>
      <span>Paiement sécurisé via prestataire · Prix en EUR</span>
    </div>
  </footer>
</body>
</html>`;
}
