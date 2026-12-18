import { escapeHtml, formatDate } from '../html.js';

export function errorPage({ status = 404, title = 'Page introuvable', message = 'La page demandée n’existe pas ou a été déplacée.' }) {
  return `<section class="section">
    <div class="container narrow">
      <p class="eyebrow">Erreur ${escapeHtml(status)}</p>
      <h1>${escapeHtml(title)}</h1>
      <p class="lead">${escapeHtml(message)}</p>
      <p><a class="btn btn-primary" href="/">Retour à l’accueil</a></p>
      <p class="muted small">Référence : ${escapeHtml(formatDate(new Date().toISOString(), false))}</p>
    </div>
  </section>`;
}
