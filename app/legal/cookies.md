# Politique cookies

**Version de travail du 18 décembre 2026 — document non publié, à valider par un professionnel du droit avant mise en ligne.**

## 1. Ce que sont les cookies

Un cookie est un petit fichier déposé sur votre navigateur par un site. TrekSIM utilise uniquement, à ce stade, des cookies strictement nécessaires au fonctionnement du service.

## 2. Cookies utilisés

| Nom | Finalité | Type | Durée | Consentement requis |
|---|---|---|---|---|
| `treksim_session` | Maintenir la session d'un compte connecté | Strictement nécessaire, `HttpOnly`, `SameSite=Lax`, `Secure` en production | Paramétrable, 30 jours par défaut | Non |
| `treksim_csrf` | Protéger les formulaires contre les attaques de falsification de requête | Strictement nécessaire, `HttpOnly`, `SameSite=Lax`, `Secure` en production | 7 jours | Non |

Les sessions sont stockées côté serveur sous forme de condensats de jeton ; le cookie ne contient que le jeton brut de session. Le cookie CSRF est un jeton aléatoire double-submit.

## 3. Absence de traceurs non essentiels

À ce jour, le site n'utilise **aucun cookie de mesure d'audience, aucun cookie publicitaire, aucun pixel social et aucun traceur tiers**. Aucun bandeau de consentement n'est donc affiché. Si un outil de mesure d'audience ou tout autre traceur non nécessaire est ajouté, la présente politique devra être mise à jour et le consentement recueilli avant tout dépôt, sauf exemption légale applicable.

## 4. Gestion des cookies

Vous pouvez configurer votre navigateur pour refuser ou supprimer les cookies. Le refus des cookies strictement nécessaires peut empêcher la connexion à un compte, la sécurisation des formulaires ou la finalisation d'une commande. La consultation des pages publiques reste possible sans accepter de cookies non essentiels, puisqu'il n'y en a pas.

## 5. Contact

Pour toute question : [[À CONFIRMER : adresse e-mail professionnelle]] ou le [formulaire de support](/contact). Voir aussi la [politique de confidentialité](/legal/confidentialite).
