# Back-office — TrekSIM (MVP)

> État implémenté et testé au 2026-12-18. Accès réservé aux utilisateurs `support` et `admin` (session + rôle vérifiés côté serveur à chaque requête).

## 1. Rôles et permissions

| Rôle | Accès | Peut | Ne peut pas |
|---|---|---|---|
| `member` | `/compte` | Créer un compte, voir **ses** commandes et livraisons | Accéder à `/admin/*` (403/redirection) |
| `support` | `/admin`, `/admin/commandes`, `/admin/support`, `/admin/audit` | Consulter les commandes (sans payload eSIM), relancer une livraison, répondre/traiter un ticket | Modifier un prix ou un statut d'offre/destination, changer un rôle, rembourser |
| `admin` | Tout le back-office | Idem support + modifier prix/statuts catalogue, gérer les rôles, rembourser (confirmation par référence exacte) | Supprimer les journaux d'audit ou les paiements |

L'inscription publique crée toujours un rôle `member`. La création d'un admin passe par un script local (`scripts/create-admin.js`), hors interface web.

## 2. Pages et actions

| Route | Rôle requis | Contenu / action | Trace |
|---|---|---|---|
| `GET /admin` | staff | Vue d'ensemble : métriques calculables (commandes par statut, chiffre d'affaires payé, tickets ouverts, état catalogue) et dernières commandes | lecture |
| `GET /admin/commandes` | staff | Liste filtrable/recherchable des commandes | lecture |
| `GET /admin/commandes/:id` | staff | Détail commande, paiements, événements, audit ; **payload eSIM non affiché** | lecture |
| `POST /admin/commandes/:id/relancer` | staff | Relance le provisioning d'une commande éligible (job) | `audit_logs` |
| `POST /admin/commandes/:id/rembourser` | **admin uniquement** | Rembourse via le fournisseur de paiement ; exige la saisie de la référence exacte de commande | `audit_logs` |
| `GET /admin/catalogue` | staff | Destinations et offres, coûts, prix plancher, prix de vente, statuts, statistiques catalogue | lecture |
| `POST /admin/offres/:id/prix` | **admin** | Change le prix de vente EUR, refusé sous le **prix plancher** | `audit_logs` |
| `POST /admin/offres/:id/statut` | **admin** | Active/désactive une offre | `audit_logs` |
| `POST /admin/destinations/:id/statut` | **admin** | Active/désactive une destination | `audit_logs` |
| `GET /admin/utilisateurs` | **admin** | Liste des comptes et rôles | lecture |
| `POST /admin/utilisateurs/:id/role` | **admin** | Change le rôle (`member`, `support`, `admin`) | `audit_logs` |
| `GET /admin/support` | staff | Liste des tickets | lecture |
| `POST /admin/support/:id` | staff | Met à jour statut et priorité d'un ticket | `audit_logs` |
| `GET /admin/audit` | staff | Consultation du journal d'audit | lecture |

> Les routes d'écriture sont protégées par CSRF et, pour les actions financières ou de rôle, par `requireAdmin` **et** confirmation côté client (`public/app.js` : saisie de la référence de commande pour rembourser) en plus de la vérification serveur.

## 3. Contenu du journal d'audit

Champs : `id`, `actor_user_id`, `actor_role`, `action`, `entity_type`, `entity_id`, `metadata_json`, `created_at`.
Exemples d'actions : `payment.confirmed`, `payment.init_failed`, `provisioning.succeeded`, `provisioning.failed`, `refund.*`, `package.price_updated`, `package.status_updated`, `destination.status_updated`, `user.role_updated`, `ticket.updated`.
Aucun secret, mot de passe, token de session ni payload eSIM n'est écrit dans l'audit.

## 4. Limites connues du back-office

- **Recherche/filtres** limités (pas de pagination au-delà du plafond de la liste, pas d'export CSV).
- **Pas d'interface de gestion des remboursements partiels ni de litiges** ; pas d'export comptable ni de facture PDF.
- **Pas de gestion de plusieurs organisations** (mono-tenant).
- **Pas de notifications** (alertes stocks/échecs) ni de tableau de bord temps réel.
- **Pas de réinitialisation de mot de passe** ni de déconnexion forcée d'un utilisateur depuis l'admin.
- **Remboursement Stripe** : codé (`POST /v1/refunds` avec le `payment_intent`), non testé en réel ; en mode démo `fixture`, le comportement est testé.
- Un compte `support` peut relancer un provisioning et traiter un ticket : périmètre voulu, à réévaluer si des contraintes métier l'exigent.

## 5. Vérifications effectuées

- Test d'intégration « back-office : rôles, prix plancher, audit, support et remboursement » (`tests/integration.test.js`) : contrôle des accès par rôle, refus de prix sous plancher, écriture d'audit, mise à jour de ticket, remboursement réservé admin avec confirmation.
- E2E (`tests/e2e.py`) : connexion admin, tableau de bord, liste des commandes, détail d'une commande sans payload LPA, catalogue, support, audit.
- Aucun test d'interface automatisé sur les actions admin destructives n'a été joué via navigateur (couvert par les tests d'intégration HTTP).
