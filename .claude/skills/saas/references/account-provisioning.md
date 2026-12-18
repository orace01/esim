# Comptes, accès et configuration des fournisseurs

## Principe

Le skill gère lui-même les créations et configurations techniquement possibles via API/CLI officielles ou sessions autorisées, avec permissions minimales. Il ne demande jamais de secret et ne contourne jamais MFA/CAPTCHA/KYC/consentement. Il n'invente ni identité ni propriété de compte.

## 1. Inventaire des services nécessaires

Avant de créer quoi que ce soit, établir un inventaire à partir de l'architecture et du questionnaire :

| Champ | Contenu |
|---|---|
| Fonction | Rôle du service dans le produit |
| Fournisseur | Nom exact |
| Propriétaire attendu | Organisation/compte |
| Coûts récurrents et limites | Plan, quotas |
| Données détenues | Nature et sensibilité |
| Rôle requis | Admin, membre, etc. |
| Authentification disponible | Session, OAuth, API, CLI |
| Étape manuelle éventuelle | Login, MFA, KYC, achat, DNS |
| Risque de verrouillage fournisseur | Dépendance, export |

Éviter la création d'un compte si une intégration déjà autorisée ou une offre existante le permet.

## 2. Actions faisables par le skill

Dans les limites des outils et permissions disponibles :

- Dépôts/projets, connexion du Git existant.
- Projet d'hébergement, backend/base de données, stockage.
- DNS et domaine (préparation, vérification).
- E-mail transactionnel, monitoring/erreurs, analytics produit.
- Comptes de prestataire/API et variables de production.

Employer uniquement les pages, API ou CLI officielles, avec le **moindre privilège**. Vérifier compte, organisation, région, plan, quotas et facturation avant activation. Utiliser les sessions connectées/OAuth et flux de consentement autorisés. Ne pas créer de faux profil ni renseigner une identité ou adresse inventée.

## 3. Registre d'accès

`templates/services-access-register.md` ne contient que des métadonnées non secrètes : service, URL, organisation/propriétaire, e-mail de compte si autorisé, ID de projet, environnement, scopes, raison, état de connexion, date, rôle, facturation/plan, méthode de révocation/rotation, action restant au propriétaire.

**Jamais** de mots de passe, cookies, OTP, clés API ou contenu secret. Configurer les secrets directement dans le gestionnaire officiel, ne jamais les relire ni les imprimer.

Privilégier les comptes et ressources au nom du propriétaire ; éviter les actifs sur le compte personnel de l'agent ; documenter propriété et transfert.

## 4. Actions réservées au propriétaire

Si une étape nécessite login, MFA, KYC, pièce d'identité, acceptation de conditions contractuelles, paiement d'abonnement, vérification de domaine ou autorisation OAuth que seul le propriétaire peut réaliser :

1. Préparer l'écran/étape.
2. Faire intervenir le propriétaire par le mécanisme sécurisé disponible.
3. Reprendre et terminer la configuration.

Toute dépense reste dans le plafond explicitement fourni. Sans plafond ou si le prix est nouveau : préparer la configuration et s'arrêter avant achat/activation payante pour demander l'accord requis. Ne jamais transférer des actifs sans autorisation.

## Critères de sortie

- Inventaire complet et registre à jour.
- Services créés/configurés au nom du propriétaire, scopes minimaux.
- Aucun secret stocké dans le dépôt ou les documents.
- Actions restantes du propriétaire listées avec le chemin sécurisé exact.
