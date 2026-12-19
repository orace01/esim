export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatEuro(cents) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format((Number(cents) || 0) / 100);
}

export function formatUsd(cents) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD' }).format((Number(cents) || 0) / 100);
}

export function formatDate(iso, withTime = true, lang = 'fr') {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
    timeZone: 'Europe/Paris',
  }).format(date);
}

export function safeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

const STATUS_LABELS_EN = {
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  provisioning: 'Preparing',
  provisioned: 'Delivered',
  provision_failed: 'To resume',
  refund_pending: 'Refund in progress',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

export function statusBadge(status, lang = 'fr') {
  if (lang === 'en' && STATUS_LABELS_EN[status]) {
    return `<span class="badge badge-${escapeHtml(status)}">${escapeHtml(STATUS_LABELS_EN[status])}</span>`;
  }
  const labels = {
    pending_payment: 'En attente de paiement',
    paid: 'Payée',
    provisioning: 'Préparation',
    provisioned: 'Livrée',
    provision_failed: 'À reprendre',
    refund_pending: 'Remboursement en cours',
    refunded: 'Remboursée',
    cancelled: 'Annulée',
    created: 'Créé',
    failed: 'Échoué',
    expired: 'Expiré',
    disputed: 'Contesté',
    queued: 'En file',
    running: 'En cours',
    done: 'Terminé',
    open: 'Ouverte',
    resolved: 'Résolue',
    closed: 'Fermée',
    member: 'Membre',
    support: 'Support',
    admin: 'Admin',
    active: 'Active',
    inactive: 'Inactive',
  };
  return `<span class="badge badge-${escapeHtml(status)}">${escapeHtml(labels[status] || status)}</span>`;
}

const NOTICES_EN = {
  ok: {
    bienvenue: 'Welcome! Your account has been created.',
    connected: 'You are logged in.',
    cancelled: 'Payment cancelled.',
  },
  err: {
    csrf: 'Form session expired. Please try again.',
    invalid_credentials: 'Incorrect e-mail or password.',
    invalid_email: 'Invalid e-mail address.',
    invalid_password: 'Password must be between 10 and 128 characters.',
    email_taken: 'An account already exists with this e-mail.',
    rate_limited: 'Too many attempts. Please wait a moment.',
    payment_unavailable: 'Payment is unavailable right now. No charge was made.',
    invalid_offer: 'This plan is no longer available.',
    terms_required: 'You must accept the terms of sale to continue.',
  },
};

export function noticeFromQuery(searchParams, lang = 'fr') {
  const ok = searchParams.get('ok');
  const err = searchParams.get('erreur');
  if (lang === 'en') {
    return {
      notice: NOTICES_EN.ok[ok] || null,
      error: NOTICES_EN.err[err] || null,
    };
  }
  const okMessages = {
    bienvenue: 'Bienvenue ! Votre compte est créé.',
    connected: 'Vous êtes connecté.',
    price_updated: 'Prix mis à jour.',
    package_updated: 'Statut de l’offre mis à jour.',
    destination_updated: 'Statut de la destination mis à jour.',
    role_updated: 'Rôle utilisateur mis à jour.',
    ticket_updated: 'Demande de support mise à jour.',
    provisioning_retried: 'Nouvelle tentative de livraison effectuée.',
    refunded: 'Remboursement confirmé par le prestataire.',
    cancelled: 'Paiement annulé.',
  };
  const errMessages = {
    csrf: 'Session de formulaire expirée. Merci de réessayer.',
    invalid_credentials: 'E-mail ou mot de passe incorrect.',
    invalid_email: 'Adresse e-mail invalide.',
    invalid_password: 'Le mot de passe doit contenir entre 10 et 128 caractères.',
    email_taken: 'Un compte existe déjà avec cet e-mail.',
    invalid_subject: 'Objet trop court.',
    invalid_message: 'Message trop court (10 caractères minimum).',
    forbidden: 'Action non autorisée.',
    not_found: 'Élément introuvable.',
    invalid_price: 'Prix invalide.',
    price_below_floor: 'Prix inférieur au plancher autorisé (coût et prix minimum fournisseur).',
    reason_required: 'Motif de modification requis (5 caractères minimum).',
    last_package: 'Impossible de désactiver la dernière offre active de cette destination.',
    invalid_role: 'Rôle invalide.',
    self_role_change: 'Vous ne pouvez pas modifier votre propre rôle.',
    last_admin: 'Impossible de retirer le dernier administrateur.',
    confirmation_mismatch: 'Référence de commande incorrecte : remboursement non déclenché.',
    invalid_state: 'Cette action n’est pas possible dans l’état actuel de la commande.',
    no_payment: 'Aucun paiement encaissé à rembourser.',
    provisioning_retry_invalid_state: 'La livraison ne peut pas être relancée dans cet état.',
    payment_provider_error: 'Le prestataire de paiement a refusé l’opération. Aucun remboursement n’a été effectué.',
    provisioning_failed: 'La livraison a échoué à nouveau. Consultez le code d’erreur affiché sur la commande.',
    rate_limited: 'Trop de tentatives. Merci de patienter avant de réessayer.',
    payment_unavailable: 'Le paiement n’est pas disponible pour le moment. Aucun débit n’a été effectué.',
    invalid_offer: 'Cette offre n’est plus disponible.',
    terms_required: 'Vous devez accepter les conditions de vente pour continuer.',
  };
  return {
    notice: okMessages[ok] || null,
    error: errMessages[err] || null,
  };
}
