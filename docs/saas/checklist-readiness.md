# Checklist de readiness

> Mise à jour : **2026-12-18**. Statuts : `fait` / `à faire` / `en attente` / `bloqué` / `non applicable`.
> Une ligne n'est `fait` que si une preuve existe. Le SEO est exclu de cette checklist (skill `/seo`).
> Distinguer : configuration de production, vérifications automatisées sans mouvement financier, transaction réelle explicitement autorisée ou non effectuée.

## Suivi

| # | Élément | Statut | Preuve (commande / fichier / URL / date) | Propriétaire | Prochaine action |
|---|---|---|---|---|---|
| 1 | Découverte et audit du dépôt | fait | Inspection 18 déc. 2026 : aucun code produit préexistant ; `journal.md` | Agent | — |
| 2 | Questionnaire initial unique traité | fait | Questionnaire posé ; sans réponse, défauts prudents H-001 à H-010 (`decisions.md`) | Propriétaire | Confirmer les hypothèses H-001 à H-010 |
| 3 | Recherche marché et matrice comparables | fait | `recherche-marche.md`, `matrice-concurrents.csv` (5 acteurs, sources 14–18 déc. 2026) | Agent | Validation marché à faire (entretiens) |
| 4 | Brief / PRD et critères d'acceptation | fait | `project-brief.md` (AC-1 à AC-14) | Agent | Valider hypothèses avec le propriétaire |
| 5 | Architecture décidée et documentée | fait | `architecture.md`, D-002 à D-008 | Agent | — |
| 6 | UX/UI, routes et états spécifiés | fait | `ux-ui.md` (palette, routes, états, responsive) | Agent | — |
| 7 | Front-end implémenté | fait | `src/web/views/*`, `public/styles.css`, `public/app.js` ; E2E OK | Agent | — |
| 8 | Backend, API et données implémentés | fait | `src/app.js`, `src/services/*`, `src/schema.sql` ; `npm test` 18/18 | Agent | — |
| 9 | Back-office et rôles admin/support | fait | `back-office.md`, vues `admin.js`, test back-office | Agent | — |
| 10 | Authentification et permissions serveur | fait | `src/services/auth.js` (scrypt, sessions), `requireStaff`/`requireAdmin` ; tests intégration | Agent | — |
| 11 | Isolation multi-tenant / contrôle d'accès objet | fait | Mono-tenant ; isolation client testée (`/compte/commandes/:id`, `/order/:token`), staff sans payload LPA (`tests/integration.test.js`, E2E) | Agent | — |
| 12 | Validation entrées, erreurs, rate limiting | fait | Validation formulaires/regex, pages d'erreur, rate limiter en mémoire ; test « limitation de débit » | Agent | — |
| 13 | Tests unitaires et d'intégration | fait | `npm test` → 31 pass / 0 fail (19 déc. 2026, intégration EchoRoam incluse) | Agent | — |
| 14 | Parcours critiques E2E et régression | fait | `python3 tests/e2e.py` → E2E OK (Chromium, desktop + mobile) ; captures `/tmp/treksim-e2e-*` (non versionnées) | Agent | — |
| 15 | Audit sécurité (OWASP ASVS adapté, version notée) | à faire | Revue de code interne seulement (CSP, CSRF, sessions, chiffrement) ; aucun audit ASVS formel ni test d'intrusion | Propriétaire / prestataire | Lancer un audit ASVS (version à noter) |
| 16 | Secrets hors du dépôt et des logs | fait | `.env.local` mode 600 et ignoré par `.gitignore` ; `.env.example` sans valeurs ; logs JSON sans secrets ; base sans lien avec le dépôt | Propriétaire | Sauvegarder la clé de chiffrement hors ligne |
| 17 | Performance et accessibilité pertinentes | en attente | SSR léger, responsive testé et captures mobile ; aucun audit Axe/Lighthouse ni test lecteur d'écran | Propriétaire | Audit accessibilité et mesure de performance |
| 18 | Inventaire des données et traitement réel | fait | `architecture.md` §3 et §5 ; `legal-document-register.md` (cohérence code↔textes) | Agent / propriétaire | Confirmer durées de conservation |
| 19 | Documents juridiques rédigés (mentions, CGU/CGV, confidentialité, cookies, remboursement, usage, DPA) | fait | 7 brouillons dans `app/legal/` (358 lignes, style concis inspiré de numerovirtuelsms.com) : mentions légales, CGV, confidentialité, cookies, remboursement, usage acceptable, DPA — CGU non distinctes, couvertes par CGV + usage acceptable | Agent | Revue juridique |
| 20 | Faits juridiques à confirmer listés (placeholders ciblés) | fait | 55 occurrences (30 formulations distinctes) de `[[À CONFIRMER : …]]` dans 7 documents ; priorité : nom d'entreprise et e-mail du support à fournir par le propriétaire ; `legal-document-register.md` | Agent | Le propriétaire renseigne les faits |
| 21 | Validation humaine/juridique des points à risque | en attente | Aucune validation reçue ; points chauds listés dans `legal-document-register.md` | Propriétaire / juriste | Validation par professionnel du droit |
| 22 | Textes reliés dans le produit (footer, inscription, paiement) | fait | Footer `/legal/*`, case CGV au checkout et à l'inscription (`TERMS_VERSION = 2026-12-18`), page `/legal/:slug` | Agent | — |
| 23 | Inventaire et création/configuration des comptes | bloqué | Aucun compte externe créé ; `services-access-register.md` | Propriétaire | Configurer la clé EchoRoam et recharger le wallet (ou Airalo), e-mail, hébergement, domaine ; MePAYE déjà existant |
| 24 | Registre d'accès sans secrets | fait | `services-access-register.md` (métadonnées seulement, aucun secret) | Agent / propriétaire | Mettre à jour à chaque compte créé |
| 25 | Facturation / abonnements / quotas côté serveur | non applicable | Achat unique prépayé, pas d'abonnement | Propriétaire | Revoir si abonnement ajouté |
| 26 | Échecs de renouvellement, grâce, suspension, annulation | non applicable | Pas de renouvellement ; annulation de paiement et échec de provisioning gérés et testés | Agent | — |
| 27 | Reçus/factures, remboursements, litiges | en attente | Remboursement admin codé et testé en fixture ; MePAYE ne documente aucun endpoint de remboursement (action refusée proprement, remboursement manuel) ; aucune facture PDF, aucun reçu envoyé, aucun litige outillé | Propriétaire | Choisir le besoin de facturation et la politique de remboursement |
| 28 | E-mails transactionnels validés | bloqué | Aucun fournisseur d'e-mail connecté ; aucun e-mail envoyé (lien de suivi affiché à l'écran) | Propriétaire | Choisir un fournisseur et un domaine, implémenter/valider les e-mails |
| 29 | SPF / DKIM / DMARC vérifiés | bloqué | Aucun domaine d'expédition | Propriétaire | Configurer le domaine et vérifier SPF/DKIM/DMARC |
| 30 | Dépenses, quotas et alertes de dépassement | à faire | Coût fournisseur par offre (`unit_cost_eur_cents`) présent en base ; aucune alerte ni plafond logiciel ; aucun plafond de dépense fourni | Propriétaire | Fixer un plafond de dépôt fournisseur et des alertes |
| 31 | Paiement : intégration production configurée | bloqué | Adaptateurs MePAYE (`src/integrations/payment/mepaye.js`, doc officielle du 19 déc. 2026) et Stripe codés et testés en fixtures ; code MePAYE déployé sur Vercel (`c4535d2`) ; webhook MePAYE créé vers l'URL démo actuelle (à remplacer par le domaine de production) ; `MEPAYE_API_KEY`, `MEPAYE_BASE_URL` et `MEPAYE_WEBHOOK_SECRET` ajoutés dans Vercel Production ; `PAYMENT_PROVIDER=mepaye` activé en live sur la démo ; eSIM et catalogue encore `fixture` ; adaptateur, synchronisation et webhook signé EchoRoam codés et testés en fixtures (Yesim abandonné, D-014) ; aucune vente lancée | Propriétaire | Fournir le domaine de production, confirmer KYC et boutique EUR, mettre à jour l'URL du webhook MePAYE, renouveler clé et secret, configurer `ECHOROAM_API_KEY` par canal sécurisé et recharger le wallet USD, synchroniser le catalogue EchoRoam, passer `SUPPLIER_PROVIDER=echoroam` et `APP_ENV=production` avec une base persistante |
| 32 | Webhooks : signature, idempotence, rejeu, désordre | fait | Testé en fixtures : HMAC Stripe et MePAYE, vérification GET serveur, rejeu idempotent, montant/devise, pending/paid/failed, retour client, reprise (`tests/integration.test.js`) | Agent | Rejouer avec MePAYE réel après compte et endpoint public |
| 33 | Tests paiement avec fixtures synthétiques (aucun débit) | fait | 22 tests `npm test` + E2E paiement démo ; aucun mouvement financier | Agent | — |
| 34 | Variables d'environnement de production configurées | bloqué | Vercel Production : `APP_ENV=demo`, `PAYMENT_PROVIDER=mepaye` (live), `SUPPLIER_PROVIDER=fixture`, `ALLOW_FIXTURE_PAYMENTS=1`, `/tmp`, clé de chiffrement dédiée, `MEPAYE_API_KEY` (live), `MEPAYE_BASE_URL` et `MEPAYE_WEBHOOK_SECRET` ; aucune clé Airalo ni `ECHOROAM_API_KEY` ni variable `APP_ENV=production` ; `.env.local` de développement uniquement | Propriétaire | Ajouter `ECHOROAM_API_KEY` (ou les clés Airalo) et recharger le wallet EchoRoam, basculer en production, retirer `ALLOW_FIXTURE_PAYMENTS` et renouveler les secrets MePAYE exposés |
| 35 | Migration / rollback préparés | à faire | `schema.sql` idempotent (`CREATE TABLE IF NOT EXISTS`) ; aucune migration versionnée ni procédure de rollback testée | Agent | Outiller migrations et rollback avec le déploiement |
| 36 | Déploiement de production réel (après confirmation) | bloqué | Démo publique déployée sur https://esim-gamma-drab.vercel.app/ (projet `oraces-projects/esim`, commit `c4535d2`, `PAYMENT_PROVIDER=mepaye` live, eSIM `fixture` + SQLite `/tmp`) ; pas une production fiable, aucune vente lancée | Propriétaire | Fournir base persistante (Cloudflare DO cible), `ECHOROAM_API_KEY` et wallet rechargé, synchroniser le catalogue et fournir le domaine final |
| 37 | Domaine, DNS, TLS et redirections vérifiés | bloqué | Aucun domaine ni hébergement | Propriétaire | Réserver le domaine, configurer DNS/TLS/HSTS |
| 38 | Sauvegardes configurées | bloqué | Aucune sauvegarde automatisée (SQLite local) | Propriétaire | Mettre en place sauvegardes chiffrées et hors site |
| 39 | Restauration vérifiée | bloqué | Aucune sauvegarde ni restauration testée | Propriétaire | Tester une restauration complète |
| 40 | Monitoring, erreurs, alertes testées | en attente | `/healthz` et logs JSON présents ; aucune supervision ni alerte testée | Propriétaire | Choisir un outil et tester une alerte |
| 41 | Canal de support et FAQ opérationnels | en attente | Formulaire `/contact` + tickets back-office testés ; FAQ affichée sur l'accueil ; aucun canal externe (e-mail/chat) | Propriétaire | Ouvrir une adresse de support réelle et la relier |
| 42 | Procédure d'incident et escalade | en attente | `incident-runbook.md` rédigé (structure, rôles) ; contacts d'escalade non renseignés, aucun incident réel répété | Propriétaire | Compléter les contacts et faire un exercice |
| 43 | Analytics respectueux de la vie privée / consentement | fait | Aucun analytics ni traceur installé ; uniquement cookies techniques session/CSRF ; pas de bannière requise en l'état (à confirmer juridiquement) | Agent / propriétaire | Revoir si ajout d'un outil de mesure |
| 44 | Approbations finales (production, publication, juridique) | bloqué | Aucune approbation reçue | Propriétaire | Donner les approbations écrites |
| 45 | Handoff vers `/seo` établi | fait | `docs/seo/handoff-produit.md` (contexte, routes publiques, limites) | Agent | Lancer `/seo` si souhaité |
| 46 | Transaction réelle de validation | bloqué | Aucune autorisation, aucun compte marchand, aucun fournisseur eSIM réel | Propriétaire | Autoriser un test réel à faible montant après configuration |

## Blocages et approbations en attente

| Sujet | Type (accès / dépense / confirmation / juridique) | Action attendue | Responsable | Date |
|---|---|---|---|---|
| Identité légale, adresse, e-mail pro, pays d'établissement, TVA | juridique / confirmation | Fournir les faits à insérer dans les 7 documents | Propriétaire | 2026-12-18 |
| Validation des textes juridiques | juridique | Revue par un professionnel du droit | Propriétaire | 2026-12-18 |
| Compte fournisseur eSIM (EchoRoam ou Airalo) | accès / dépense | Configurer la clé EchoRoam par canal sécurisé, recharger le wallet USD et fixer le plafond de dépôt | Propriétaire | 2026-12-19 |
| Compte de paiement Stripe (ou autre) | accès / dépense | Créer le compte, fournir les clés par canal sécurisé | Propriétaire | 2026-12-18 |
| Nom définitif et domaine | confirmation / dépense | Choisir et réserver | Propriétaire | 2026-12-18 |
| Fournisseur e-mail et domaine d'expédition | accès | Choisir, configurer SPF/DKIM/DMARC | Propriétaire | 2026-12-18 |
| Hébergement, sauvegardes, supervision | accès / dépense | Choisir et provisionner | Propriétaire | 2026-12-18 |
| Déploiement et publication | confirmation | Autorisation explicite écrite | Propriétaire | 2026-12-18 |
| Transaction réelle de validation | confirmation / dépense | Autoriser un test réel après configuration | Propriétaire | 2026-12-18 |

## Synthèse

- **Prêt à lancer ?** : **non** — identité légale inconnue, textes juridiques non validés, aucun compte externe (paiement, fournisseur eSIM, e-mail, hébergement, domaine), paiement et fournisseur réels non configurés, aucune sauvegarde/supervision, aucune transaction réelle.
- **Éléments critiques non vérifiés** : identité légale et conformité (2, 19–21), comptes et secrets de production (23, 28–29, 31, 34, 36–39), audit de sécurité (15), validation réelle paiement + fournisseur (46), approbations finales (44).
- **Ce qui est acquis** : MVP applicatif complet et testé localement en fixtures (18 tests + E2E), back-office, sécurité de base, recherche marché sourcée, documents juridiques brouillons avec placeholders, handoff SEO.
- **Rapport final** : `docs/saas/journal.md` (entrée Phase 7) et synthèse de conversation.
