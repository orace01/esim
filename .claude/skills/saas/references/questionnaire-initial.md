# Questionnaire initial — à poser une seule fois

## Mode d'emploi

- Le skill préremplit ce questionnaire avec tout ce que le dépôt, le contexte et des recherches non sensibles permettent de déduire. L'utilisateur corrige et complète.
- Poser **toutes** les questions encore inconnues dans **une seule interaction groupée**. Ne jamais re-poser une question de préférence plus tard.
- Réponses attendues : courtes, par numéro, ou une réponse globale.
- Chaque champ accepte explicitement : « je ne sais pas », « recommande-moi », « décide avec des défauts prudents ».
- **Ne jamais demander** de mot de passe, clé API, token, code MFA/OTP, numéro de carte ou secret. Seule l'adresse e-mail professionnelle sert de point de contact; les faits juridiques se recherchent dans des sources fiables ou restent en placeholder.
- Un champ omis reçoit un défaut réversible recommandé, inscrit comme hypothèse dans `docs/saas/decisions.md`.

Terminer par la synthèse de validation ci-dessous, sans la transformer en second questionnaire :
> Je vais exécuter les choix que tu as indiqués ; pour ce qui manque, je documenterai des hypothèses réversibles. Cela ne vaut approbation d'aucune dépense, d'aucun paiement réel, d'aucune modification de production ni d'aucune autorisation de compte.

## 1. Idée et problème

- Idée en une phrase.
- Tâche pénible ou problème précis, fréquence, gravité.
- Solution envisagée.
- Alternatives utilisées aujourd'hui.
- Pourquoi maintenant ?
- Contrainte ou objectif non négociable.

## 2. Client et marché

- Utilisateur idéal et payeur.
- Type : B2C / B2B / B2B2C / mixte.
- Métier ou secteur.
- Pays et langues.
- Environnement : mobile, desktop, faible connectivité.
- Segments à servir en premier.
- Problème local ou international.
- Concurrents connus.

## 3. Valeur et validation

- Bénéfice principal.
- Preuves disponibles : entretiens, utilisateurs, liste d'attente, ventes, aucun élément.
- Indicateur de succès initial.
- Niveau de risque si l'hypothèse est fausse.

## 4. Produit et parcours

- Fonctions indispensables du MVP.
- Fonctions explicitement exclues.
- Rôles : visiteur, membre, opérateur, administrateur, autres.
- Étapes clés du premier usage jusqu'à la valeur.
- Notifications attendues.
- Imports/exports.
- Intégrations tierces.
- Données à conserver.
- Besoins de support.
- Critères de fin du MVP.

## 5. Revenus et politique commerciale

- Modèle : gratuit, payant, abonnement, freemium, usage, commission, paiement unique, autre.
- Devise.
- Niveaux de prix proposés ou souhaités.
- Période d'essai.
- Limites par plan.
- Taxes/facturation.
- Remboursements et annulation.
- Qui décide du prix ?
- Permission de proposer une tarification concurrentielle (une préférence tarifaire n'est pas un résultat démontré).

## 6. Marque et expérience

- Nom et domaines connus.
- Positionnement.
- Ton.
- Références visuelles autorisées.
- Couleurs aimées / à éviter.
- Logo et ressources disponibles.
- Niveau d'accessibilité visé.
- Préférences de langue.
- (Option) Laisser le skill recommander palette et style à partir de l'audience et des usages observables du marché.

## 7. Stack et infrastructure

- Dépôt ou site existant.
- Langage/framework préférés ou interdits.
- Hébergement envisagé ou imposé (Vercel ou autre).
- Backend, base de données, stockage fichiers.
- Authentification, e-mail, analytics, monitoring.
- Exigences de disponibilité et de montée en charge.
- Budget mensuel approximatif.
- Compétences de maintenance.
- Option : « choisis pour moi » — le skill sélectionne après étude et argumente.

## 8. Paiements

- Prestataire choisi ou à recommander.
- Nom exact du prestataire.
- Pays du compte marchand et pays des acheteurs.
- Devises et moyens de paiement.
- Paiements ponctuels ou récurrents.
- Checkout hébergé ou éléments embarqués.
- Webhooks attendus.
- Remboursements.
- Pour Mepaye : lien officiel de la documentation développeur disponible pour le compte. **Aucune clé ni secret.**
- Rappel : la mise en production réelle est demandée ; ne pas imposer ni activer un mode test/sandbox.

## 9. Comptes et accès

- Adresse e-mail professionnelle (contact de départ).
- Services déjà détenus.
- Services à créer.
- Propriétaire/organisation.
- Dépôt Git.
- Hébergement, backend, base.
- Registrar/domaine.
- Paiement, e-mail, analytics, monitoring.
- Intégrations.
- Plafond de dépenses éventuel (ne jamais le dépasser).

## 10. Administration et opérations

- Métriques nécessaires.
- Rôles admin/support.
- Opérations permises : activation, suspension, quotas, remboursements, modération.
- Journal d'audit.
- Support.
- Export, conservation, suppression.
- Alertes et mode d'escalade.
- Actions destructives ou financières : contrôles et permissions attendus.

## 11. Légal, vie privée et abus

- Pays d'établissement, forme/raison sociale si connus (sinon recherchés dans des sources vérifiables).
- Marchés ciblés.
- L'adresse e-mail professionnelle suffit comme contact de départ.
- Le skill inventorie les données réellement collectées et rédige lui-même les textes applicables ; ne pas demander de détails juridiques exhaustifs.

## 12. Lancement et périmètre d'autonomie

- Date cible.
- MVP seul ou élargissement.
- Domaines.
- Canaux hors SEO.
- Support et langues.
- Budget / plafond de dépenses.
- Qui peut approuver production, publication, transactions ?
- Niveau d'autonomie autorisé.
- Rappel : « préparer » ≠ « exécuter » ; le SEO est transféré au skill `/seo`.

## Champs de synthèse interne (non demandés à l'utilisateur)

- Hypothèses retenues et raison.
- Décisions prises par délégation.
- Inconnues bloquant une intégration externe.
- Actions nécessitant une confirmation explicite séparée.
