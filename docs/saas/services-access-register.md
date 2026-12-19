# Registre des accès et services

> Mise à jour : 2026-12-19. Métadonnées non secrètes uniquement. **Aucun mot de passe, cookie, OTP, clé API, token ou secret dans ce fichier.**
> Aucun compte externe n'a été créé ni connecté : toutes les lignes externes sont `aucun compte`.

## Inventaire des services

| Service / fonction | Fournisseur | URL | Organisation / propriétaire | E-mail de compte (si autorisé) | ID projet / ressource | Environnement | Scopes accordés | Raison | État de connexion | Rôle | Plan / facturation | Date | Révocation / rotation | Action restant au propriétaire |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Hébergement | non choisi | — | — | — | — | production | — | Servir l'application Node 24 | aucun compte | — | — | 2026-12-18 | — | Choisir un hébergeur (VPS avec reverse proxy TLS), créer le compte, fournir l'accès |
| Backend / API | application locale (`node server.js`) | `http://localhost:3000` (dev) | local | — | — | développement | — | Application TrekSIM | local uniquement | — | — | 2026-12-18 | — | Déployer après autorisation |
| Base de données | SQLite local (`node:sqlite`) | fichier `app/data/treksim.sqlite` | local | — | — | développement | — | Stockage applicatif | local uniquement | — | — | 2026-12-18 | — | Prévoir sauvegardes chiffrées hors site |
| Stockage fichiers | aucun (pas de stockage objet) | — | — | — | — | — | — | — | non applicable | — | — | 2026-12-18 | — | — |
| Authentification | interne (scrypt + sessions) | — | — | — | — | — | — | Comptes clients/staff | local uniquement | — | — | 2026-12-18 | — | Créer l'admin de production via `scripts/create-admin.js` |
| Dépôt Git | aucun (dossier non versionné) | — | — | — | — | développement | — | Suivi de version du code | non initialisé | — | — | 2026-12-18 | — | Initialiser un dépôt privé et y exclure `.env.local` (déjà dans `.gitignore`) |
| Nom de domaine / DNS | non choisi | — | — | — | — | production | — | Accès public | aucun compte | — | — | 2026-12-18 | — | Choisir le nom définitif, réserver le domaine, configurer DNS/TLS |
| E-mail transactionnel | non choisi | — | — | — | — | production | — | Confirmation de commande, réinitialisation, support | aucun compte | — | — | 2026-12-18 | — | Choisir un fournisseur, configurer SPF/DKIM/DMARC et implémenter l'envoi |
| Paiement (production cible) | Stripe (adaptateur codé) | `https://api.stripe.com` | — | — | — | production | — | Encaissement des commandes | aucun compte | — | — | 2026-12-18 | — | Ouvrir le compte marchand, activer les moyens de paiement, fournir `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` par canal sécurisé |
| Paiement (retenu) | Mepaye | `https://mepaye.com/api/v1` | `pay.mepaye.com` | — | — | production | — | Encaissement des commandes | compte existant, webhook créé vers l'URL démo actuelle, clé API live dans Vercel | — | — | 2026-12-19 | — | Webhook MePAYE `https://esim-gamma-drab.vercel.app/api/webhooks/mepaye` (`payment.succeeded`, `payment.failed`) à basculer vers le domaine de production ; KYC et boutique EUR non vérifiés ; `MEPAYE_API_KEY`, `MEPAYE_BASE_URL` et `MEPAYE_WEBHOOK_SECRET` dans Vercel Production ; `PAYMENT_PROVIDER=mepaye` actif en live sur la démo avec eSIM `fixture` ; clé et secret exposés à renouveler ; aucune vente lancée ; documentation officielle consultée |
| Paiement (développement) | `fixture` interne | `/demo-paiement/:ref` | local | — | — | développement uniquement | — | Tests sans débit | actif en dev (`ALLOW_FIXTURE_PAYMENTS=1`) | — | — | 2026-12-18 | — | Interdit en production (contrôlé par la config) |
| Fournisseur eSIM (production cible) | EchoRoam Wholesale (adaptateur et synchro codés) | `https://echoroam.com/api/open/v1` | EchoRoam / tableau de bord Wholesale | — | — | production | non accordés (clé non configurée dans l'environnement) | Catalogue et livraison eSIM | clé créée par le propriétaire dans son tableau de bord (valeur jamais consignée ici) ; aucun appel réel effectué depuis le dépôt ; wallet affiché à 0 USD le 19 déc. 2026 | — | — | 2026-12-19 | clé visible sur une capture le 19 déc. 2026 : à révoquer/renouveler par le propriétaire avant tout usage (valeur jamais consignée ici) | Fournir `ECHOROAM_API_KEY` par canal sécurisé, recharger le wallet USD, autoriser la synchronisation du catalogue et un test de commande ; plafond de dépôt à fixer |
| Fournisseur eSIM (alternative) | Airalo Partners (adaptateur codé) | `https://partners-api.airalo.com` | — | — | — | production | non accordés (compte inexistant) | Catalogue et commandes eSIM | aucun compte | — | — | 2026-12-18 | — | Demander l'ouverture d'un compte partenaire, fournir `AIRALO_CLIENT_ID`/`AIRALO_CLIENT_SECRET`, autoriser un dépôt prépayé |
| Fournisseur eSIM (alternatives évaluées) | eSIM Go, eSIM Access, MegaEsim | `docs.esim-go.com`, `docs.esimaccess.com`, `megaesim.com` | — | — | — | évaluation | — | Comparaison fournisseurs | non contactés | — | — | 2026-12-18 | — | Décider du fournisseur retenu |
| Fournisseur eSIM (développement) | `fixture` interne | — | local | — | — | développement uniquement | — | Livraison QR/LPA synthétique | actif en dev | — | — | 2026-12-18 | — | Interdit en production (contrôlé par la config) |
| Analytics | aucun | — | — | — | — | — | — | — | non installé | — | — | 2026-12-18 | — | Décider d'un outil respectueux de la vie privée ou non |
| Monitoring / erreurs | aucun (logs JSON + `/healthz` seulement) | — | — | — | — | — | — | Détection d'incidents | non installé | — | — | 2026-12-18 | — | Choisir un outil et tester une alerte |
| Support | formulaire interne `/contact` + tickets admin | — | local | — | — | développement | — | Demandes d'aide | actif localement ; aucun canal externe | — | — | 2026-12-18 | — | Créer une adresse de support professionnelle et la relier |

## Actions réservées au propriétaire

| Action | Service | Chemin sécurisé / écran | Échéance | Statut |
|---|---|---|---|---|
| Fournir l'identité légale, l'adresse et l'e-mail professionnel | Documents juridiques | Canal à convenir (ne pas mettre de secret ici) | avant revue juridique | en attente |
| Choisir le nom définitif et réserver le domaine | Domaine / DNS | Interface du registrar | avant lancement | en attente |
| Ouvrir le compte marchand et récupérer les clés | Stripe | Dashboard Stripe → Développeurs → Clés API / Webhooks | avant lancement | bloqué |
| Configurer la clé EchoRoam et recharger le wallet | EchoRoam Wholesale (ou Airalo) | Tableau de bord EchoRoam → API & Webhooks → Wallet | avant lancement | bloqué |
| Choisir et configurer le fournisseur d'e-mail | E-mail | Console du fournisseur + DNS | avant lancement | bloqué |
| Provisionner l'hébergement et les variables d'environnement | Hébergement | Console de l'hébergeur (variables chiffrées) | avant lancement | bloqué |
| Autoriser explicitement le déploiement, la publication et un test de transaction réelle | Production | Accord écrit du propriétaire | avant lancement | bloqué |

## Plafond de dépenses

- **Plafond fourni** : aucun — le propriétaire n'a communiqué ni budget ni plafond.
- **Dépenses engagées** : **aucune** (aucun compte, aucune publicité, aucun achat). Seule dépense locale : les paquets déjà présents (`node_modules`, dont `qrcode@1.5.4`) et l'environnement de développement existant.
- **Achats en attente d'accord** :
  - ouverture d'un compte fournisseur eSIM avec éventuel dépôt prépayé (montant inconnu) ;
  - éventuels frais de compte marchand Stripe (commission par transaction) ;
  - nom de domaine et hébergement ;
  - fournisseur d'e-mail transactionnel ;
  - éventuel outil de supervision.
- **Règle** : aucune dépense ne sera engagée sans accord explicite du propriétaire, avec montant et plafond définis.

## Notes

- Les valeurs locales de développement (`.env.local`, clé de chiffrement, mot de passe admin local) ne sont pas consignées ici et ne doivent pas être commitées.
- Toute clé ou jeton fourni au propriétaire devra être stocké dans un gestionnaire de secrets et sa rotation planifiée (date de rotation à renseigner dans ce tableau).
