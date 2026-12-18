# Runbook d'incident

> Procédure générique prête à l'emploi ; **aucun incident réel n'a eu lieu** à ce jour. Les contacts et canaux marqués `[[à compléter]]` relèvent du propriétaire (aucune coordonnée fournie).
> Ne jamais écrire de secret (mot de passe, clé API, token, OTP, numéro de carte) dans ce document ni dans les messages d'incident.

## 1. Déclaration

- **Date/heure de détection** : à renseigner
- **Détecté par** : `[[alerte / utilisateur / support / monitoring]]` (aucune supervision automatique installée à ce jour)
- **Services affectés** : application web, paiement, livraison eSIM, e-mail (non implémenté), back-office
- **Gravité** : P1 critique / P2 majeur / P3 mineur
  - P1 : paiement indûment débité sans livraison, fuite de données, service totalement indisponible, clé compromise.
  - P2 : provisioning bloqué pour une partie des commandes, erreurs 5xx répétées, accès admin compromis suspecté.
  - P3 : bug cosmétique, lenteur localisée, ticket isolé.
- **Résumé** : faits observés uniquement, sans supposition

## 2. Évaluation initiale

- Impact utilisateurs : nombre de commandes/visiteurs concernés (via journaux et tables `orders`, `jobs`, `audit_logs`)
- Impact paiements/finances : montants concernés, paiements `paid` sans eSIM, doublons éventuels
- Impact données/confidentialité : données personnelles ou livraisons eSIM exposées ? Si oui, traiter en P1 et ne pas détruire les preuves
- Périmètre et début estimé : comparer premiers journaux d'erreur et dernier déploiement/mise à jour
- Communication nécessaire ? utilisateurs concernés, support, autorités si données personnelles (décision du propriétaire, après avis juridique)

## 3. Confinement et préservation

- [ ] Mesures de confinement immédiates **sans détruire de preuves** (ex. désactiver une route ou retirer une offre via l'admin, couper l'accès au serveur si compromission avérée)
- [ ] Journaux et preuves préservés (copie des logs JSON, extraits `audit_logs`/`payment_events`/`jobs` **sans secrets ni payload eSIM**)
- [ ] Secrets éventuellement exposés : **rotation par le propriétaire uniquement** (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `AIRALO_CLIENT_ID/SECRET`, `APP_ENCRYPTION_KEY`, comptes admin) via les consoles officielles et variables d'environnement
- [ ] Accès d'urgence vérifiés : accès hébergeur, sauvegarde base, accès admin applicatif
- [ ] Commandes affectées identifiées (`orders` en `paid`, `provisioning` ou `provision_failed` ; `payments` en `pending`)

## 4. Communication

| Audience | Canal | Message | Responsable | Heure |
|---|---|---|---|---|
| Propriétaire | `[[canal à compléter]]` | faits + gravité + périmètre | Détecteur | — |
| Support / page d'aide | `/contact` ou bandeau | « Nous rencontrons un incident sur … ; aucune information de paiement n'est stockée par nos soins. » | `[[à compléter]]` | — |
| Utilisateurs concernés | e-mail (non outillé à ce jour) | message factuel, sans promesse non tenable | `[[à compléter]]` | — |
| Autorité de contrôle | `[[à compléter]]` | uniquement si violation de données personnelles, sur décision du propriétaire | Propriétaire | — |

Ne jamais inclure secrets, données personnelles superflues ou affirmations non vérifiées. Aucun engagement de délai ou de remboursement sans décision du propriétaire.

## 5. Résolution

- Action corrective : décrire précisément (fichier, configuration, action admin)
- Rollback activé ? : oui/non — version/date : `[[aucune procédure de rollback versionnée à ce jour]]`
- Restauration sauvegarde ? : oui/non — preuve : `[[aucune sauvegarde ni restauration testée à ce jour]]`
- Vérification après correctif (smoke tests **non financiers**) :
  - `GET /healthz` → `{ "ok": true }` ;
  - `GET /` et `GET /destinations` → 200 ;
  - parcours démo en environnement de développement (`fixture`, aucun débit) ;
  - connexion admin et lecture `/admin/audit` ;
  - pour tout incident paiement/provisioning : contrôle des commandes concernées et relance via `scripts/process-jobs.js` ou bouton admin « relancer ».
- Heure de retour à la normale : à renseigner

## 6. Post-mortem (sous 48 h)

- Chronologie factuelle : heure par heure, faits datés
- Cause racine : technique, humaine ou fournisseur ; ne pas confondre corrélation et cause
- Ce qui a bien/mal fonctionné : détection, confinement, communication, restauration
- Actions préventives (propriétaire, échéance, statut) : à ajouter au `registre-risques.md` et à la `checklist-readiness.md`

## 7. Contacts d'escalade

| Rôle | Nom / canal | Quand |
|---|---|---|
| Propriétaire | `[[à compléter — aucune adresse e-mail professionnelle fournie]]` | P1/P2 systématiquement |
| Hébergeur / support technique | `[[à compléter après choix de l'hébergeur]]` | incident infrastructure indisponible |
| Prestataire de paiement (Stripe) | Dashboard Stripe → Support (compte non ouvert à ce jour) | paiement bloqué, litige, fraude |
| Fournisseur eSIM (Airalo) | Support partenaire (compte non ouvert à ce jour) | provisioning en échec, commande non livrée |
| Conseil juridique (si nécessaire) | `[[à compléter]]` | violation de données personnelles, réclamation, injonction |

## Numéros et accès

Ne pas écrire de secrets ici. Indiquer seulement où trouver la procédure d'accès officielle :
- Console d'hébergement : `[[à compléter]]`
- Gestionnaire de secrets : `[[à créer]]`
- Copie de la clé de chiffrement `APP_ENCRYPTION_KEY` : `[[sauvegarde hors ligne à organiser par le propriétaire]]`
- Accès base SQLite : fichier sur le volume de l'hébergeur (`DATABASE_PATH`), sauvegardes `[[à mettre en place]]`

## 8. Scénarios fréquents et premiers gestes (spécifique TrekSIM)

| Scénario | Premiers gestes |
|---|---|
| Commande payée mais statut `provisioning` bloqué | Vérifier `jobs` (`failed`, `last_error_code`), relancer via `/admin/commandes/:id/relancer` ou `npm run process-jobs` ; vérifier identifiants fournisseur et disponibilité API |
| Commande `provision_failed` | Lire l'audit `provisioning.failed` (code sans secret), vérifier le compte fournisseur et le solde prépayé ; relancer ; si échec persistant, remboursement admin avec référence exacte |
| Webhook Stripe en échec | Vérifier la signature et l'horloge serveur (tolérance 300 s), consulter `payment_events` (`error_code`), rejouer l'événement depuis Stripe ; ne jamais marquer payé manuellement sans vérification du paiement |
| Compromission d'un compte admin | Désactiver/reléguer le compte via un autre admin (`/admin/utilisateurs`), révoquer les sessions concernées en base (`sessions`), changer le mot de passe, examiner `audit_logs` |
| Fuite suspectée de la clé `APP_ENCRYPTION_KEY` | Considérer les livraisons eSIM comme exposées, isoler l'accès, faire tourner la clé après sauvegarde (ré-encryptage non outillé à ce jour → intervention développeur), évaluer notification |
| Site indisponible | Vérifier `/healthz`, processus Node, espace disque et permissions du fichier SQLite, logs de l'hébergeur ; redémarrer le service si configuration saine |
