# Registre des décisions

Une ligne par décision notable. Les décisions passées ne sont jamais effacées ; elles sont marquées comme remplacées.
Toutes les décisions ci-dessous sont datées du **2026-12-18**. Sauf mention contraire, elles ont été prises par défaut prudent en l'absence de réponse du propriétaire et restent **à valider**.

| ID | Date | Décision | Alternatives écartées | Raison / source | Réversible ? | Statut | Validé par |
|---|---|---|---|---|---|---|---|
| D-001 | 2026-12-18 | Cible B2C : eSIM data de voyage pour francophones, vente en EUR, interface française | B2B agences, B2B2C, multi-devises/multi-langues | Idée fournie par le propriétaire (eSIM de voyage en revente API) + défaut prudent sur langues/devises | oui | proposée |aucun (défaut) |
| D-002 | 2026-12-18 | Stack Node 24 ESM sans build, HTTP natif, vues SSR | Next.js, SPA, TS+build | Zéro chaîne de build, dépendances minimales, testable localement | oui (coût moyen) | proposée | aucun (défaut) |
| D-003 | 2026-12-18 | Base SQLite embarquée (`node:sqlite`) | PostgreSQL, base managée | Aucun service ni dépense à provisionner ; données dans un seul fichier | oui (couche `db.js`) | proposée | aucun (défaut) |
| D-004 | 2026-12-18 | Paiement par adaptateurs : `fixture` en dev uniquement, `stripe` pour la cible production, `mepaye` bloqué | Paiement réel immédiat, Mepaye seul | Aucune clé ni autorisation de production ; `fixture` interdit en prod par la config | oui | proposée | aucun (défaut) |
| D-005 | 2026-12-18 | Fournisseur eSIM : `fixture` en dev, `airalo` v2 codé pour la cible | eSIM Go, eSIM Access, MegaEsim, fournisseur direct | Airalo dispose d'une API partenaires publique documentée (v2, commandes, catalogue, webhooks) | oui (adaptateur) | remplacée par D-014 pour la cible production (Airalo conservé comme adaptateur alternatif) | aucun (défaut) |
| D-006 | 2026-12-18 | Sessions opaques en cookie HttpOnly + hash en base (pas de JWT) | JWT, stockage local | Révocation immédiate, pas de secret de signature | oui | proposée | aucun (défaut) |
| D-007 | 2026-12-18 | Livraison eSIM chiffrée au repos AES-256-GCM, affichée via token de capacité ou compte propriétaire | Stockage en clair, envoi e-mail uniquement | Protéger les identifiants eSIM ; pas d'envoi e-mail disponible | oui | proposée | aucun (défaut) |
| D-008 | 2026-12-18 | Back-office avec deux rôles staff (`support`, `admin`), remboursement admin uniquement avec confirmation par référence | Admin unique, pas de back-office | Séparation des devoirs minimale sur une action financière | oui | proposée | aucun (défaut) |
| D-009 | 2026-12-18 | Documents juridiques rédigés en brouillon avec placeholders `[[À CONFIRMER : …]]`, non publiés | Textes génériques sans emplacement à confirmer, ou absence de textes | Ne rien inventer sur l'identité légale, l'hébergeur, les sous-traitants ; faciliter la revue juridique | oui | proposée | aucun (défaut) |
| D-010 | 2026-12-18 | SEO hors périmètre : routes publiques et `robots.txt` préparés, handoff vers `/seo` | Produire un audit/stratégie SEO dans `/saas` | Règle explicite du dépôt (`AGENTS.md`) | oui | proposée | aucun (défaut) |
| D-011 | 2026-12-18 | Aucune action externe (compte, dépense, publication, paiement réel, déploiement) sans autorisation | — | Règle explicite du dépôt ; aucune autorisation reçue | — | adoptée | règle du dépôt |
| D-012 | 2026-12-19 | MePAYE retenu comme agrégateur de paiement cible ; adaptateur et webhook production implémentés, refunds manuels | Stripe seul, nouveau prestataire, paiement réel immédiat | Demande explicite du propriétaire et documentation officielle `mepaye.com/developpeur/docs` consultée ; aucun compte/clé/transaction réelle | oui | proposée | propriétaire (choix MePAYE) |
| D-014 | 2026-12-19 | EchoRoam Wholesale retenu comme fournisseur eSIM cible ; Yesim abandonné et retiré du code | Yesim Partner API, Airalo seul, eSIM Access direct | Choix explicite du propriétaire et documentation officielle `echoroam.com/wholesale/docs` consultée ; aucun appel réel ni achat effectué | oui | proposée | propriétaire |

## Détail des décisions structurantes

### D-001 — Cible B2C francophone, EUR

- **Contexte** : idée « eSIM de voyage et forfaits data internationaux en revente API » ; aucun marché, pays ni langue fournis.
- **Options comparées** : B2C particuliers ; B2B agences ; place de marché multi-fournisseurs.
- **Décision** : MVP B2C, interface française, prix en EUR, destinations internationales.
- **Justification** : parcours le plus court à tester ; ne nécessite ni contrat client B2B ni volume minimal.
- **Sources** : idée propriétaire ; marché observé le 18 déc. 2026 (`recherche-marche.md`).
- **Conséquences et risques** : marché concurrentiel ; obligation de vérifier les mentions légales/consommateur du pays d'établissement.
- **Conditions pour changer d'avis** : validation d'un canal B2B ou d'un marché non francophone.
- **Réversibilité** : oui.
- **Validation requise** : propriétaire (marché, pays, langues, devise).

### D-002 — Stack Node 24 sans build, SSR

- **Contexte** : construire un MVP transactionnel maintenable sans infrastructure ni budget.
- **Options comparées** : Node natif + SSR ; Next.js ; SPA + API séparée.
- **Décision** : Node.js 24 ESM, `node:http`, vues HTML générées côté serveur, CSS unique, `qrcode` comme seule dépendance runtime.
- **Justification** : temps de démarrage et surface de dépendances minimaux ; pas de chaîne de build à maintenir.
- **Sources** : documentation Node.js (API `node:sqlite`, `node:test`) ; vérification locale du 18 déc. 2026.
- **Conséquences et risques** : routing et rendu écrits à la main ; pas de cadre front ; recrutement/maintenance à anticiper si l'équipe grandit.
- **Conditions pour changer d'avis** : besoin d'une équipe front, d'i18n riche ou de SSR/ISR à grande échelle.
- **Réversibilité** : oui, coût moyen.
- **Validation requise** : propriétaire (choix technique).

### D-003 — SQLite embarqué

- **Contexte** : besoin d'une base relationnelle transactionnelle sans service externe.
- **Options comparées** : SQLite via `node:sqlite` ; PostgreSQL managé ; base documentaire.
- **Décision** : SQLite fichier, accès synchrone, transactions explicites.
- **Justification** : zéro provisionnement, cohérence transactionnelle, sauvegarde = copie de fichier.
- **Sources** : `src/schema.sql`, `src/db.js`, tests locaux du 18 déc. 2026.
- **Conséquences et risques** : écritures sérialisées ; sauvegardes et restauration à mettre en place ; migration vers PostgreSQL à prévoir si trafic/équipe augmentent.
- **Conditions pour changer d'avis** : besoin de plusieurs instances applicatives ou de volumes élevés.
- **Réversibilité** : oui, via la couche `src/db.js`.
- **Validation requise** : propriétaire (hébergement).

### D-004 — Adaptateurs de paiement, fixture interdit en production

- **Contexte** : aucun compte de paiement, aucune clé et aucune autorisation de dépense.
- **Options comparées** : Stripe Checkout ; Mepaye ; agrégateur ; paiement de démonstration.
- **Décision** : interface d'adaptateur ; `fixture` utilisable uniquement en développement avec `ALLOW_FIXTURE_PAYMENTS=1` ; adaptateur Stripe (Checkout + webhook signé + remboursement) codé pour la production ; Mepaye désactivé avec message explicite.
- **Justification** : développer et tester sans débit ni compte ; la configuration refuse `fixture` en production.
- **Sources** : `src/config.js`, `src/integrations/payment/*`, `tests/integration.test.js` (18 déc. 2026) ; documentation Stripe publique non re-testée en réel.
- **Conséquences et risques** : l'intégration Stripe n'est validée qu'en fixtures ; Mepaye nécessite sa documentation API officielle et un compte marchand.
- **Conditions pour changer d'avis** : ouverture d'un compte Stripe/Mepaye par le propriétaire et autorisation de test réel.
- **Réversibilité** : oui.
- **Validation requise** : propriétaire (compte, dépense, choix du prestataire, conditions).

### D-005 — Fournisseur eSIM Airalo v2 codé, non activé

- **Contexte** : la revente API exige un fournisseur partenaire ; aucun compte n'est ouvert.
- **Options comparées** : Airalo partners v2 ; eSIM Go (API v2.5) ; eSIM Access ; MegaEsim.
- **Décision** : implémenter l'adaptateur Airalo v2 (token, `POST /v2/orders`, recherche idempotente de commande, pagination catalogue, webhook documenté) et un script de synchronisation avec mapping data-only, conversion USD→EUR et prix plancher.
- **Justification** : documentation publique disponible et détaillée ; adaptateur isolé, remplaçable.
- **Sources** : `developers.partners.airalo.com`, `src/integrations/supplier/airalo.js`, `scripts/sync-catalog.js`, `tests/sync.test.js` (18 déc. 2026).
- **Conséquences et risques** : conditions commerciales, commission et grille de gros inconnues ; dépendance à l'ouverture du compte ; tests uniquement en fixtures.
- **Conditions pour changer d'avis** : grille tarifaire ou contraintes d'un autre fournisseur plus favorables.
- **Réversibilité** : oui (interface fournisseur).
- **Validation requise** : propriétaire (compte partenaire, dépôt prépayé, conditions commerciales).

### D-006 — Sessions opaques cookies

- **Contexte** : authentification d'utilisateurs clients et staff.
- **Options comparées** : session opaque en base + cookie HttpOnly ; JWT.
- **Décision** : jeton aléatoire 32 octets, hash SHA-256 en base, cookie `HttpOnly`/`SameSite=Lax`/`Secure` en production, expiration 30 jours.
- **Justification** : révocation immédiate, pas de clé de signature supplémentaire.
- **Sources** : `src/services/auth.js`, `tests/unit.test.js`, `tests/integration.test.js`.
- **Conséquences et risques** : purge des sessions expirées à planifier ; `SameSite=Lax` sans vérification d'origine supplémentaire.
- **Conditions pour changer d'avis** : besoin d'API stateless multi-services.
- **Réversibilité** : oui.
- **Validation requise** : aucune (défaut technique).

### D-007 — Livraison eSIM chiffrée au repos

- **Contexte** : le QR/LPA/ICCID permet d'installer l'eSIM ; sa divulgation est sensible.
- **Options comparées** : stockage clair ; chiffrement applicatif AES-256-GCM ; coffre externe.
- **Décision** : chiffrement AES-256-GCM avec clé `APP_ENCRYPTION_KEY` (32 octets base64), accès par token de capacité (`/order/:token`) ou compte propriétaire ; le staff ne voit pas le payload dans l'admin.
- **Justification** : réduction de l'exposition en base et dans les logs ; pas de coffre externe à provisionner.
- **Sources** : `src/lib/crypto.js`, `src/services/provisioning.js`, tests du 18 déc. 2026.
- **Conséquences et risques** : perte de la clé = livraisons illisibles (sauvegarde de clé hors ligne à organiser) ; rotation de clé non outillée.
- **Conditions pour changer d'avis** : exigence de HSM/KMS ou de rotation.
- **Réversibilité** : oui pour les nouvelles livraisons ; migration des existantes à outiller.
- **Validation requise** : propriétaire (gestion/sauvegarde de la clé).

### D-008 — Rôles support/admin et remboursement contrôlé

- **Contexte** : le back-office manipule des données clients, des prix et des remboursements.
- **Options comparées** : admin unique ; rôles support + admin.
- **Décision** : `support` (lecture, relance livraison, tickets, audit) et `admin` (catalogue, rôles, remboursement avec confirmation par référence exacte).
- **Justification** : moindre privilège sur les actions financières.
- **Sources** : `src/app.js`, `src/services/catalog.js`, test back-office du 18 déc. 2026.
- **Conséquences et risques** : un support peut relancer un provisioning (voulu) ; pas de journalisation des lectures.
- **Conditions pour changer d'avis** : besoin d'un rôle opérateur ou de restrictions plus fines.
- **Réversibilité** : oui.
- **Validation requise** : propriétaire (rôles de son équipe).

### D-009 — Documents juridiques en brouillon avec placeholders

- **Contexte** : identité légale, adresse, e-mail, hébergeur, sous-traitants et régime TVA inconnus.
- **Options comparées** : attendre les informations ; générer des textes génériques sans marqueurs.
- **Décision** : rédiger 7 documents (mentions légales, CGV, confidentialité, cookies, remboursement, usage acceptable, DPA) avec des placeholders visibles `[[À CONFIRMER : …]]`, non publiés comme validés.
- **Justification** : ne rien inventer ; rendre les points à confirmer explicites pour la revue juridique.
- **Sources** : `app/legal/*.md`, `docs/saas/legal-document-register.md`.
- **Conséquences et risques** : documents inutilisables en l'état pour une mise en ligne ; validation par un professionnel du droit requise.
- **Conditions pour changer d'avis** : aucune — à remplacer par les textes validés.
- **Réversibilité** : oui.
- **Validation requise** : propriétaire (faits) + professionnel du droit (textes).

### D-010 — SEO hors périmètre `/saas`

- **Contexte** : le dépôt dispose d'un skill `/seo` et d'agents dédiés.
- **Décision** : préparer les routes publiques, `robots.txt`, les balises `title`/`description`/`noindex` et un handoff ; ne produire ni audit, ni mots-clés, ni contenu SEO.
- **Justification** : règle explicite d'`AGENTS.md` et du skill `/saas`.
- **Sources** : `AGENTS.md`, `docs/seo/handoff-produit.md`.
- **Conséquences et risques** : aucune action SEO n'est engagée.
- **Réversibilité** : oui.
- **Validation requise** : aucune.

### D-011 — Aucune action externe sans autorisation

- **Contexte** : règle du dépôt (aucune dépense, publication, compte externe, transaction réelle sans accord).
- **Décision** : tout le développement et les tests restent locaux ; aucun compte, achat, déploiement, nom de domaine ou commit n'est réalisé.
- **Sources** : `AGENTS.md`, `CLAUDE.md`.
- **Conséquences et risques** : le produit n'est pas en ligne ; les intégrations réelles restent non vérifiées.
- **Réversibilité** : non applicable.
- **Validation requise** : propriétaire, au cas par cas.

### D-012 — MePAYE comme agrégateur de paiement cible

- **Contexte** : le propriétaire demande de passer à l'agrégateur de paiement MePAYE ; l'adaptateur existant était bloqué faute de documentation API.
- **Options comparées** : MePAYE (page hébergée, Mobile Money et carte) ; Stripe seul ; autre agrégateur.
- **Décision** : intégrer MePAYE (`PAYMENT_PROVIDER=mepaye`) via son API REST officielle v1 : création de paiement idempotente, redirection vers `pay.mepaye.com`, webhook signé HMAC-SHA256, vérification serveur `GET /api/v1/payments/{id}` avant livraison, synchronisation au retour client et script de reprise `sync:mepaye`. Remboursement automatisé non disponible dans la documentation publique → action admin refusée proprement, remboursement manuel via le tableau de bord MePAYE.
- **Justification** : documentation officielle accessible (`https://mepaye.com/developpeur/docs`) couvrant paiement, webhook, signature, vérification et statuts canoniques ; la vérification serveur évite de livrer sur un simple webhook ou un statut `pending`.
- **Sources** : documentation officielle MePAYE consultée le 19 déc. 2026 ; `src/integrations/payment/mepaye.js`, `src/services/payments.js`, `src/app.js`, `scripts/sync-mepaye.js`, tests unitaires/intégration (19 déc. 2026).
- **Conséquences et risques** : clé `mp_live_` avec KYC obligatoire, boutique en EUR, webhook configuré vers `/api/webhooks/mepaye`, `success_url` sur le domaine déclaré de la clé ; commission MePAYE de 5 % par vente ; intégration non testée contre le service réel.
- **Conditions pour changer d'avis** : conditions commerciales/techniques réelles non conformes ou compte indisponible.
- **Réversibilité** : oui (adaptateur isolé).
- **Validation requise** : propriétaire (ouverture du compte, KYC, clés, test réel et autorisation d'encaissement).

### D-014 — EchoRoam Wholesale comme fournisseur eSIM cible (Yesim abandonné)

- **Contexte** : le propriétaire fournit une capture du panneau Wholesale EchoRoam (clé API, webhook, endpoints) et demande : « on va intégrer ça là et laisser tomber yesim ».
- **Options comparées** : EchoRoam Wholesale (`SUPPLIER_PROVIDER=echoroam`) ; Yesim Partner API (adaptateur existant) ; Airalo seul.
- **Décision** : intégrer EchoRoam Wholesale via son API REST officielle (`https://echoroam.com/api/open/v1`) : catalogue `POST /package/list` paginé, commande synchrone idempotente `POST /esim/order/create` (`transactionId` = référence TrekSIM, `maxPrice` en garde-fou, `periodNum` pour les journaliers), suivi `POST /esim/query`, solde `GET /balance`, top-up/cancel dans l'adaptateur, webhook signé vérifié avant relance du provisioning. L'adaptateur, la synchronisation, la configuration et le cron Yesim sont retirés du code ; la synchronisation EchoRoam désactive aussi les anciennes offres des autres fournisseurs.
- **Justification** : documentation officielle publique (`echoroam.com/wholesale/docs`) décrivant l'enveloppe, l'idempotence, les codes d'erreur et la signature `t.body` ; catalogue volumineux (pays et passes régionaux, forfaits totaux et journaliers) ; pas de jeton Yesim jamais fourni.
- **Sources** : documentation EchoRoam Wholesale consultée le 19 déc. 2026 ; `app/src/integrations/supplier/echoroam.js`, `app/src/services/sync-echoroam.js`, `app/scripts/sync-echoroam.js`, webhook `POST /api/webhooks/echoroam`, tests unitaires/synchronisation/intégration (19 déc. 2026).
- **Conséquences et risques** : wallet **prépayé en USD** (recharge préalable requise, montants minima documentés par EchoRoam à confirmer dans le tableau de bord) — sans solde, toute commande échoue en `INSUFFICIENT_BALANCE` ; prix catalogue en USD convertis au taux FX configuré, prix plancher = coût (aucun prix public fournisseur dans la doc consultée, hors champ optionnel), prix de vente initial dynamique selon taille/coût du forfait avec arrondi en ,90 € (les exemples de prix du marché fournis par le propriétaire sont indicatifs, seul le coût live de la synchro fait foi) ; la clé visible sur la capture du 19 déc. 2026 est à considérer comme exposée : le propriétaire doit la révoquer/renouveler et ne jamais la recopier dans une conversation ou le dépôt ; intégration non testée contre le service réel.
- **Conditions pour changer d'avis** : conditions commerciales réelles non conformes, wallet ou catalogue indisponible, ou échec du test réel autorisé.
- **Réversibilité** : oui (adaptateur isolé ; Airalo et fixture conservés).
- **Validation requise** : propriétaire (révocation/renouvellement de la clé exposée, recharge du wallet, test réel de catalogue puis de commande à faible montant, plafond de dépôt).

## Hypothèses par défaut (champs omis)

| ID | Hypothèse | Pourquoi ce défaut prudent | Effet si faux | À confirmer |
|---|---|---|---|---|
| H-001 | Marché de vente : francophones (France/Belgique/Luxembourg/Suisse/Canada), établissement à déterminer ; interface FR, prix EUR | L'idée est exprimée en français ; l'EUR limite les conversions | Obligations légales, TVA, mentions et langues à revoir ; devise à changer | Pays d'établissement, marchés cibles, langues |
| H-002 | Vente B2C uniquement, pas de B2B au MVP | Parcours le plus simple à valider | Besoin d'un espace pro, devis, facturation | Type de clientèle |
| H-003 | Paiement unique par carte via Stripe (cible), pas d'abonnement | Standard du e-commerce eSIM ; Stripe documenté publiquement | Intégration paiement à refaire ou compléter | Prestataire de paiement et moyens acceptés |
| H-004 | Fournisseur eSIM cible : EchoRoam Wholesale (D-014, 19 déc. 2026) ; repli Airalo v2 | Choix explicite du propriétaire + documentation API publique disponible | Mapping commande/catalogue et wallet USD à adapter | Conditions commerciales réelles et test réel |
| H-005 | Aucun e-mail transactionnel au MVP ; lien de suivi affiché à l'écran | Aucun domaine ni fournisseur d'e-mail | Expérience incomplète (perte du lien si l'utilisateur ferme l'onglet) ; récupération de compte impossible | Fournisseur e-mail, domaine, adresse d'expédition |
| H-006 | Aucun analytics ni cookie traceur ; seuls cookies techniques session/CSRF | Respect de la vie privée et absence de CMP | Consentement et politique cookies à revoir si des traceurs sont ajoutés | Besoin de mesure d'audience |
| H-007 | Identité légale, adresse, e-mail pro, hébergeur et régime TVA non renseignés → placeholders | Ne rien inventer | Textes juridiques inexploitables en l'état | Toutes les mentions légales et fiscales |
| H-008 | Hébergement : VPS/Linux avec reverse proxy TLS, fichier SQLite sur volume persistant | Option simple et portable | Coûts, sauvegardes et supervision à adapter | Hébergement retenu et budget |
| H-009 | Langue unique : français | L'idée vise des utilisateurs francophones | Perte de marchés non francophones | Langues cibles |
| H-010 | Prix synthétiques de démonstration non représentatifs | Aucune grille de coûts fournisseur ni validation marché | Marge réelle inconnue ; risque de vente à perte si les prix ne sont pas recalculés | Grille de coûts réelle et politique de prix |

## Points nécessitant une décision explicite du propriétaire

1. Identité légale complète et pays d'établissement, régime TVA, adresse, e-mail professionnel, hébergeur.
2. Nom définitif, nom de domaine, marché(s) et langue(s) de lancement.
3. Compte fournisseur eSIM (Airalo ou autre), conditions commerciales et plafond de dépôt prépayé.
4. Compte de paiement (Stripe ou autre) et moyens de paiement acceptés.
5. Fournisseur d'e-mail transactionnel et domaine d'expédition.
6. Hébergement, budget mensuel, sauvegardes, supervision.
7. Autorisation de publier et validation juridique des textes.
8. Politique de remboursement et délais de conservation des données.
