# Brief projet SaaS

> Statut : **brouillon de travail, hypothèses par défaut documentées** — Dernière mise à jour : 2026-12-18
> Les réponses du propriétaire au questionnaire initial ne sont pas encore disponibles ; tous les champs non fournis sont marqués comme hypothèses (H-xxx dans `decisions.md`).

## Identification

- **Nom du produit** : TrekSIM (nom de travail, à confirmer — aucun nom définitif, marque ni domaine n'a été fourni)
- **Idée en une phrase** : revendre à des voyageurs francophones des forfaits eSIM data internationaux via une boutique en ligne simple, approvisionnés par API chez un fournisseur partenaire.
- **Date cible de lancement** : non fournie — aucune date ne doit être promise tant que les blocages de la checklist ne sont pas levés.
- **Propriétaire / décideur** : non fourni (`[[à confirmer]]` — aucune adresse e-mail professionnelle communiquée)

## Problème et cible

- **Problème principal** : rester connecté à l'étranger sans carte SIM locale ni frais d'itinérance, avec un achat simple, en français et en euros.
- **Fréquence / gravité** : récurrent à chaque voyage international ; impact modéré (connectivité nécessaire aux cartes, réservations, messagerie).
- **Utilisateur idéal** : voyageur francophone préparant un séjour court (loisirs ou déplacement personnel), équipé d'un téléphone compatible eSIM.
- **Payeur** : le voyageur lui-même (B2C).
- **Type** : B2C.
- **Pays et langues** : interface en français, prix en EUR ; pays d'établissement et marchés de vente à confirmer (H-001).
- **Segments prioritaires** : destinations populaires à forte demande touristique (Europe du Sud, Japon, Thaïlande, Maroc, Amérique du Nord) — hypothèse issue des destinations de démonstration, non validée par des données.

## Proposition de valeur

- **Bénéfice principal** : un forfait data à l'étranger opérationnel en quelques minutes : destination → offre → paiement → QR code d'installation.
- **Alternatives actuelles** : Airalo, Holafly, Saily, carte SIM locale, itinérance de l'opérateur, Wi-Fi (voir `recherche-marche.md`).
- **Différenciation** : parcours français court, prix en EUR, aide et suivi par lien privé, remboursement encadré. **Positionnement, pas avance technologique** : l'infrastructure repose sur un fournisseur tiers.
- **Preuves disponibles** : aucune preuve de demande (pas d'entretien, pas de waitlist, pas de test de conversion). Seule la faisabilité technique est démontrée par le MVP testé.
- **Hypothèses à valider** : volonté de payer à ce niveau de prix, préférence pour une offre francophone, coûts de gros réels du fournisseur, disponibilité d'un compte partenaire Airalo (ou autre).

## Périmètre

### MVP (inclus)

1. Catalogue public de destinations et d'offres data (FR, EUR), recherche simple.
2. Checkout invité ou connecté : e-mail, acceptation CGV, prix relu côté serveur, paiement par fournisseur (adaptateur `fixture` en démo, Stripe en cible production).
3. Livraison eSIM après paiement : QR code, LPA, instructions, chiffrés au repos (AES-256-GCM), suivi par lien privé.
4. Provisioning asynchrone avec reprise (`jobs`, `scripts/process-jobs.js`) et fournisseur `fixture` (démo) ou `airalo` (codé, non activé).
5. Compte client optionnel (inscription, connexion, historique de ses commandes).
6. Support : formulaire public + tickets back-office.
7. Back-office admin/support avec rôles, journal d'audit, prix plancher, remboursement encadré.
8. Pages juridiques en brouillon (7 documents) reliées au footer et aux formulaires.
9. En-têtes de sécurité, CSRF, rate limiting, validation des entrées, `/healthz`, `robots.txt`.

### Hors MVP (exclu)

1. Application mobile native.
2. Abonnements, renouvellement automatique, portefeuille ou crédits fidélité.
3. Forfaits illimités et plans multi-pays régionaux (le modèle de données gère une destination par offre).
4. Multi-langue (seul le français est servi ; champs `name_en`/`summary_en` présents en base).
5. Envoi d'e-mails transactionnels (aucun fournisseur connecté, pas d'e-mail de confirmation).
6. Facturation PDF, comptabilité, gestion des litiges.
7. Programme d'affiliation, codes promotionnels, avis clients.
8. Multi-tenant / plusieurs organisations.
9. Analytics et SEO (SEO confié à `/seo` via handoff).

### Rôles et permissions

| Rôle | Droits | Restriction |
|---|---|---|
| Visiteur | Voir le catalogue, commander en invité, suivre une commande via son lien privé, contacter le support | Pas d'accès `/compte` ni `/admin` |
| `member` | Tout visiteur + historique de ses commandes et détail de ses livraisons | Uniquement ses propres commandes |
| `support` | Lire toutes les commandes (sans payload eSIM), relancer une livraison, traiter les tickets, lire l'audit | Ne modifie pas prix/statuts/rôles, ne rembourse pas |
| `admin` | Tout support + prix, statuts catalogue, rôles, remboursement | Remboursement avec confirmation par référence exacte ; pas de suppression d'audit |

## Parcours et règles métier

- **Parcours principal** : accueil → destination → offre → checkout (e-mail + CGV) → paiement → page de suivi `/order/:token` → QR/LPA une fois la commande `provisioned` → aide via `/contact?ref=`.
- **Règles métier** :
  - Le prix et la devise sont toujours relus depuis la base au moment de créer la commande ; le formulaire ne fournit jamais le montant.
  - Une offre désactivée ou une destination inactive n'est pas achetable.
  - Le prix de vente admin ne peut pas descendre sous le prix plancher (`min_sale_price_eur_cents`), dérivé du prix public fournisseur converti en EUR.
  - Une commande ne déclenche le provisioning qu'après confirmation de paiement avec montant **et** devise conformes ; le traitement est idempotent.
  - Une livraison n'est affichée qu'à la personne qui détient le token de suivi ou au propriétaire connecté / au staff (sans payload eSIM pour le staff).
  - Le remboursement est réservé à `admin` et exige la confirmation de la référence exacte de commande.
- **États de commande** : `pending_payment` → `paid` → `provisioning` → `provisioned` (ou `provision_failed`), `cancelled` ; remboursement selon flux admin.
- **Notifications** : aucune notification e-mail ou push n'est envoyée ; les messages sont affichés dans l'interface.
- **Imports / exports** : import du catalogue via `scripts/sync-catalog.js` (Airalo v2, non exécuté en réel) ; pas d'export admin.
- **Intégrations** : paiement Stripe (codé, non configuré), paiement `fixture` (démo), Mepaye (bloqué), fournisseur eSIM Airalo v2 (codé, non configuré), fournisseur `fixture` (démo).
- **Données conservées** : voir `architecture.md` §3. Rétention exacte non fixée juridiquement → placeholders dans la politique de confidentialité.

## Modèle économique

- **Modèle** : marge unitaire sur vente de forfaits eSIM prépayés (paiement unique).
- **Devises** : vente en EUR ; coûts fournisseur Airalo en USD convertis par taux `fx_usd_eur_micros` (défaut 0,92 — synthétique, à remplacer par un taux réel).
- **Offres / prix** : catalogue de démonstration synthétique de 196 destinations (pays et territoires, liste alignée sur yesim.app/fr) × 4 forfaits (1 Go/7 j à partir de 4,90 €, 3 Go/15 j, 10 Go/30 j, 20 Go/30 j, facteur destination borné pour les 184 destinations ajoutées) — **non validés commercialement**, ne pas présenter comme l'offre réelle.
- **Essai** : aucun.
- **Limites par plan** : aucune (pas d'abonnement) ; quotas d'usage réseau fixés par le fournisseur.
- **Remboursement / annulation** : politique en brouillon (`legal/remboursement.md`) ; flux technique de remboursement admin codé et testé en `fixture` ; délais et conditions à confirmer.

## Critères d'acceptation vérifiables

| ID | Critère | Méthode de vérification | Statut |
|---|---|---|---|
| AC-1 | Le catalogue public liste destinations et offres actives ; la recherche filtre par nom/slug/code pays | Tests `tests/integration.test.js` + E2E | testé (fixtures) |
| AC-2 | Une commande est créée au prix serveur, jamais avec un montant fourni par le client | Test d'intégration (tentative d'altération du prix) | testé |
| AC-3 | Le paiement de démonstration confirme ou annule ; une commande annulée ne peut pas être confirmée | Test d'intégration + E2E | testé (fixture) |
| AC-4 | Une commande payée déclenche un provisioning idempotent et affiche QR/LPA chiffrés au repos | Test d'intégration + E2E | testé (fixture) |
| AC-5 | Le suivi par lien privé fonctionne sans compte et persiste au rechargement | E2E | testé |
| AC-6 | Un client connecté ne voit que ses propres commandes ; un tiers reçoit un refus | Test d'intégration (isolation) | testé |
| AC-7 | Un compte `support` ne peut ni changer un prix, ni un rôle, ni rembourser ; un `admin` le peut avec confirmation/prix plancher | Test d'intégration + E2E | testé |
| AC-8 | Le webhook Stripe rejette signature invalide, montant/devise erronés, rejoue sans double traitement | Test d'intégration (fixtures) | testé (fixtures) |
| AC-9 | Les entrées sont validées et les actions sensibles limitées en débit | Tests unitaires/intégration | testé |
| AC-10 | Aucune donnée de livraison n'est loguée en clair ; la falsification du chiffré est détectée | Tests unitaires | testé |
| AC-11 | La configuration refuse toute démo (`fixture`) en production et tout secret manquant | Test unitaire garde-fous | testé |
| AC-12 | Les parcours critiques passent sur desktop et mobile sans erreur JS ni requête échouée | `python3 tests/e2e.py` | testé (Chromium local) |
| AC-13 | Les documents juridiques sont accessibles et affichent clairement leurs placeholders | Rendu `/legal/:slug` + lecture | fait (brouillons) |
| AC-14 | Une transaction réelle de bout en bout avec paiement et fournisseur réels est validée | Non exécutée | bloqué (comptes, autorisations) |

## Mesure

- **Indicateur de succès initial** : taux de commandes payées et livrées sans intervention (instrumentation non installée à ce stade).
- **Événements instrumentés** : aucun analytics navigateur ; journaux serveur JSON (requêtes/erreurs) et journal d'audit applicatif.
- **Accès analytics disponibles** : aucun.

## Handoff SEO

- **Fichier** : `docs/seo/handoff-produit.md`
- **Routes publiques** : `/`, `/destinations`, `/esim/:slug`, `/contact`, `/legal/:slug` (voir `handoff-produit.md`).

## Risques majeurs

Voir `registre-risques.md`.

## Décisions

Voir `decisions.md`.
