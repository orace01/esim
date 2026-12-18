# Paiements, intégrations externes et déploiement

## 1. Cadre général

Avant toute implémentation : confirmer le fournisseur exact, le pays du compte marchand, les pays acheteurs, les devises, les types de transaction, les moyens de paiement, les limitations contractuelles et la configuration de production via la **documentation officielle actuelle**. Ne jamais supposer que deux prestataires aux noms proches partagent la même API.

Consigner la source (URL, date, version) dans les décisions et le journal.

## 2. Cas Mepaye

- La page publique consultée (https://mepaye.com/en) indique une Payment API avec clé API et mode test, des paiements Mobile Money et carte ; elle ne publie pas les endpoints, formats, signatures de webhook, détails d'authentification ni la procédure d'intégration technique complète.
- Le propriétaire demande un parcours **réel en production** : ne pas activer le mode test/sandbox.
- Rechercher et valider la documentation développeur officielle disponible via le compte client ou le support du fournisseur, avec les autorisations appropriées.
- Tant que les spécifications de production ne sont pas accessibles et validées : documenter le blocage, ne pas inventer de routes, paramètres, signature, statuts ou code considéré prêt pour la production.

## 3. Conception des paiements côté serveur

- Créer session/commande avec montant et devise recalculés côté serveur.
- Identifiant de transaction idempotent, référence interne.
- Validation de l'état uniquement par source fiable (API serveur ou webhook vérifié).
- Vérifier l'authenticité du webhook selon le protocole officiel.
- Protection contre rejeu, événements doublés, retardés ou désordonnés.
- Journalisation sans secrets.
- États de paiement explicites : créé, en attente, payé, échoué, expiré, remboursé, contesté.
- Rapprochement et gestion d'échec.
- Ne pas considérer le retour client (redirect) comme preuve de paiement.
- Utiliser des pages hébergées par le prestataire lorsqu'elles conviennent et que la doc le confirme ; éviter de stocker les données de carte.
- Ne déclencher aucun paiement réel uniquement pour tester.
- Remboursements, captures ou mouvements d'argent en production : action à haute conséquence exigeant une autorisation explicite distincte.

## 4. Tests sans mouvement financier

- Écrire tests unitaires et d'intégration avec fixtures synthétiques et signatures construites à partir de la spécification.
- Ne pas appeler le prestataire pour débiter.
- Vérifier : idempotence, webhook forgé/rejoué/dans le désordre, montant recalculé, cohérence des états.
- Sans transaction réelle autorisée, marquer l'étape « intégration production configurée, paiement réel de bout en bout non vérifié », jamais comme validée.

## 5. Intégrations externes (toutes)

Pour chaque intégration : vérifier les scopes accordés, le minimum de permissions, la documentation actuelle, la limitation de débit, la confidentialité, la reprise sur erreur, la désactivation/révocation et l'expérience utilisateur en cas d'indisponibilité.

Utiliser les intégrations et autorisations explicites disponibles dans l'environnement. Ne jamais demander à l'utilisateur de coller son mot de passe ou son token dans le chat.

## 6. Déploiement

Ne pas présumer que l'hébergement cible est Vercel. Si Vercel est choisi, consulter les guides actuels (https://vercel.com/docs/git, https://vercel.com/docs/environment-variables, https://vercel.com/docs/deployments). Les dépôts Git connectés permettent des previews par branche et un déploiement production depuis la branche de production.

Procédure exigée :

1. Confirmer dépôt, branche, commandes de build/test, migrations, domaine et environnements.
2. Établir sauvegarde ou retour arrière proportionné au risque.
3. Configurer les secrets par interface officielle ou gestionnaire autorisé, sans les afficher dans le chat.
4. Viser le déploiement de production réel lorsque l'accès et les confirmations sont accordés. Le preview peut servir à vérifier le rendu du code, jamais à remplacer les paramètres de production demandés.
5. Lancer les contrôles non financiers, routes, sécurité de base et observations de logs avant toute transaction réelle.
6. Présenter la cible réelle de production et la liste précise des changements avant publication.
7. N'effectuer le déploiement de production, le raccordement du domaine, la migration destructive ou l'activation d'un paiement réel qu'après **confirmation explicite** exigée par le contexte.
8. Vérifier l'URL finale, le certificat, les redirections, logs, métriques, alertes et possibilité de rollback.
9. Enregistrer les commandes réellement exécutées, l'état et les problèmes restants, sans secrets.

Une authentification utilisateur (Vercel, backend, registrar, prestataire de paiement) utilise une session ou autorisation officielle. Guider la connexion ou demander une prise en main sécurisée selon les outils disponibles. Ne jamais demander de mot de passe. Ne pas élargir les permissions d'un compte ou d'un dépôt sans besoin documenté et approbation.
