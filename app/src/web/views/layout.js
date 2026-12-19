import { escapeHtml } from '../html.js';
import { ASSET_VERSIONS } from '../../generated.js';
import { translate } from '../../lib/i18n.js';
import { CURRENCY_CODES, resolveCurrency } from '../../lib/currencies.js';

const CSS_VERSION = ASSET_VERSIONS.css;
const JS_VERSION = ASSET_VERSIONS.js;

export function layout({ title, description = '', user = null, csrfToken = '', demoCatalog = false, content = '', noindex = false, robots = '', canonical = '', bodyClass = '', lang = 'fr', currency = 'EUR', currentPath = '/' }) {
  const robotsContent = robots || (noindex ? 'noindex, nofollow' : '');
  const staff = user && (user.role === 'admin' || user.role === 'support');
  const effectiveLang = staff ? 'fr' : (lang === 'en' ? 'en' : 'fr');
  const t = (key) => translate(effectiveLang, key);
  const activeCurrency = resolveCurrency(currency);
  const next = encodeURIComponent(currentPath || '/');
  return `<!doctype html>
<html lang="${effectiveLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} — TrekSIM</title>
  <meta name="description" content="${escapeHtml(description || 'Forfaits eSIM data pour voyager : choisissez votre destination, payez en ligne et recevez votre QR code.')}">
  ${robotsContent ? `<meta name="robots" content="${escapeHtml(robotsContent)}">` : ''}
  ${canonical ? `<link rel="canonical" href="${escapeHtml(canonical)}">` : ''}
  <link rel="stylesheet" href="/static/styles.css?v=${CSS_VERSION}">
  <script src="/static/app.js?v=${JS_VERSION}" defer></script>
</head>
<body class="${escapeHtml(bodyClass)}">
  <a class="skip-link" href="#contenu">${escapeHtml(t('skip_content'))}</a>
  ${demoCatalog ? `<div class="demo-ribbon" role="status">${escapeHtml(t('demo_ribbon'))}</div>` : ''}
  <header class="site-header" data-site-header>
    <div class="container header-inner">
      <a class="brand" href="/" aria-label="TrekSIM, accueil">
        <span class="brand-mark" aria-hidden="true">T</span>
        <span>Trek<span>SIM</span></span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-menu" aria-label="${escapeHtml(t('open_menu'))}" data-nav-toggle>
        <span class="nav-toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
        <span class="nav-toggle-label" data-nav-label>${escapeHtml(t('menu_word'))}</span>
      </button>
      <div class="site-menu" id="site-menu" data-site-menu>
        <nav class="main-nav" aria-label="Navigation principale">
          <a href="/destinations">${escapeHtml(t('nav_destinations'))}</a>
          <a href="/#comment-ca-marche">${escapeHtml(t('nav_how'))}</a>
          <a href="/contact">${escapeHtml(t('nav_help'))}</a>
          ${user ? `<a href="/compte">${escapeHtml(t('nav_account'))}</a>` : ''}
          ${staff ? `<a href="/admin">${escapeHtml(t('nav_admin'))}</a>` : ''}
        </nav>
        <div class="header-actions">
          ${!staff ? `<div class="pref-switcher">
            <span class="pref-lang" role="group" aria-label="${escapeHtml(t('language_label'))}">
              <a href="/langue/fr?next=${next}" class="pref-link${effectiveLang === 'fr' ? ' is-active' : ''}" aria-current="${effectiveLang === 'fr' ? 'true' : 'false'}">FR</a>
              <a href="/langue/en?next=${next}" class="pref-link${effectiveLang === 'en' ? ' is-active' : ''}" aria-current="${effectiveLang === 'en' ? 'true' : 'false'}">EN</a>
            </span>
            <form method="get" action="/devise" class="pref-currency-form">
              <input type="hidden" name="next" value="${escapeHtml(currentPath || '/')}">
              <label class="sr-only" for="currency-select">${escapeHtml(t('currency_label'))}</label>
              <select id="currency-select" name="devise" class="pref-currency-select" onchange="this.form.submit()">
                ${CURRENCY_CODES.map((code) => `<option value="${code}"${code === activeCurrency ? ' selected' : ''}>${code}</option>`).join('')}
              </select>
              <noscript><button type="submit" class="btn btn-ghost btn-sm">OK</button></noscript>
            </form>
          </div>` : ''}
          ${user
            ? `<span class="user-chip" title="${escapeHtml(user.email)}">${escapeHtml(user.email.split('@')[0])}</span>
               <form method="post" action="/deconnexion" class="inline-form">
                 <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
                 <button class="btn btn-dark btn-sm" type="submit">${escapeHtml(t('logout_word'))}</button>
               </form>`
            : `<a class="btn btn-ghost btn-sm" href="/inscription">${escapeHtml(t('create_account'))}</a>
               <a class="btn btn-dark btn-sm" href="/connexion">${escapeHtml(t('login_word'))}</a>`}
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
        <p class="muted small">${escapeHtml(t('footer_tagline'))}</p>
      </div>
      <div>
        <h2 class="footer-title">${escapeHtml(t('footer_product'))}</h2>
        <ul class="footer-links">
          <li><a href="/destinations">${escapeHtml(t('nav_destinations'))}</a></li>
          <li><a href="/#comment-ca-marche">${escapeHtml(t('nav_how'))}</a></li>
          <li><a href="/contact">${escapeHtml(t('footer_support'))}</a></li>
        </ul>
      </div>
      <div>
        <h2 class="footer-title">${escapeHtml(t('footer_info'))}</h2>
        <ul class="footer-links">
          <li><a href="/legal/mentions-legales">${escapeHtml(t('foot_legal'))}</a></li>
          <li><a href="/legal/cgv">${escapeHtml(t('foot_terms'))}</a></li>
          <li><a href="/legal/confidentialite">${escapeHtml(t('foot_privacy'))}</a></li>
          <li><a href="/legal/remboursement">${escapeHtml(t('foot_refunds'))}</a></li>
        </ul>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© ${new Date().getFullYear()} TrekSIM</span>
      <span>${escapeHtml(t('prices_in'))} ${escapeHtml(activeCurrency)}</span>
    </div>
  </footer>
</body>
</html>`;
}
