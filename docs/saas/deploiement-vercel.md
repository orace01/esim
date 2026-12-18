# Déploiement Vercel — analyse et conditions

> Rédigé le 2026-12-18. Aucune action externe effectuée : aucun compte Vercel, aucune CLI installée, aucun déploiement, aucun secret fourni.

## Conclusion

Le dépôt est prêt à être versionné et peut être importé dans Vercel, mais **l'application ne peut pas être déployée en production sur Vercel en l'état**. Une migration de la persistance et du traitement asynchrone est nécessaire si Vercel est retenu comme cible.

## Pourquoi Vercel ne convient pas en l'état

| Sujet | État TrekSIM | Contrainte Vercel | Conséquence |
|---|---|---|---|
| Base de données | SQLite fichier via `node:sqlite` (`DatabaseSync`) | Fonctions serverless sans stockage persistant en écriture ; `/tmp` éphémère et propre à chaque instance | Perte de commandes, comptes, sessions, tickets et audit ; incohérences entre instances |
| Processus long | `server.js` : serveur HTTP + `setInterval(pumpJobs, 5000)` + arrêt propre | Fonctions déclenchées par requête, arrêtées/figées après réponse | Relances de livraison eSIM non garanties ; webhooks Stripe traités de façon asynchrone à sécuriser |
| Configuration | `validateRuntimeConfig` refuse fixtures/démo en production, exige Stripe + Airalo | Variables d'environnement Vercel à fournir | Sans comptes réels, le démarrage de production échoue volontairement |
| Catalogue | Démo local (`seed-demo.js`) | `assertCatalogAllowedInProduction` refuse le catalogue de démo en production | Aucun catalogue réel sans synchronisation Airalo |
| Contrainte de temps | Upload de formulaires et webhooks lisent le corps de requête | Limites de taille et durée des fonctions | À vérifier selon l'offre retenue ; non bloquant à ce stade |
| Fournisseur | Adaptateur Airalo v2 codé, non activé | Appels sortants possibles | Compte partenaire et secrets requis |
| Identité / juridique | Placeholders, textes brouillons | — | Publication impossible sans validation |

## Options

### A. Conserver un hébergement avec disque persistant (recommandé au regard de H-008)

- VPS Linux ou plateforme conteneurisée avec volume persistant pour `app/data/`.
- Reverse proxy TLS, sauvegardes chiffrées hors site, restauration testée, supervision.
- Aucune modification du code applicatif ; c'est l'hypothèse H-008 de `decisions.md`.
- Toujours bloqué par l'identité légale, les comptes Stripe/Airalo, les textes validés et l'autorisation explicite de déploiement.

### B. Migrer pour Vercel

Prérequis techniques non réalisés à ce jour :

1. Remplacer SQLite local par une base distante (Turso/libSQL, PostgreSQL managé via un fournisseur du Marketplace Vercel, etc.) et refactorer les services (la couche actuelle est synchrone, la plupart des clients distants sont asynchrones).
2. Déporter les tâches `pumpJobs` / relances / webhooks vers des traitements idempotents compatibles serverless (fonction dédiée, file, Cron Vercel) et vérifier la signature Stripe.
3. Gérer les sessions et le rate limiting dans un stockage partagé (le limiteur en mémoire par instance n'est pas global).
4. Fournir les variables d'environnement de production dans Vercel (`APP_ENV=production`, `APP_URL=https://…`, `APP_ENCRYPTION_KEY`, `PAYMENT_PROVIDER=stripe`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPPLIER_PROVIDER=airalo`, `AIRALO_CLIENT_ID`, `AIRALO_CLIENT_SECRET`, etc.) sans jamais les committer.
5. Ajouter un point d'entrée serverless/adaptateur et une configuration Vercel testée ; prévoir l'inclusion des fichiers lus au runtime (`src/schema.sql`, `legal/*.md`, `public/*`).
6. Rejouer les tests unitaires/intégration/E2E et un parcours de paiement en test avant toute mise en production.

### C. Preview Vercel éphémère (démo uniquement)

Techniquement envisageable avec un stockage `/tmp`, mais déconseillé : les données disparaissent, les parcours multi-requêtes peuvent échouer selon les instances et rien ne doit être présenté comme une boutique opérationnelle. Aucun adaptateur de ce type n'a été ajouté.

## Lors d'une future importation Vercel

- **Root Directory** : `app` (l'application et son `package.json` sont dans `app/`).
- **Node.js** : `>=24` exigé par `package.json` (vérifier la disponibilité du runtime Node 24 dans Vercel au moment du déploiement).
- **Variables** : à définir dans les réglages du projet, jamais dans le dépôt.
- **Déploiement** : uniquement après autorisation explicite du propriétaire et obtention des comptes/secrets nécessaires.

## État actuel

- Dépôt git local initialisé et commit initial effectué.
- Aucun dépôt distant (GitHub/GitLab) créé, aucun push, aucun projet Vercel créé, aucun déploiement.
- `npm test` : 18/18 ; E2E local : OK avec fixtures.
