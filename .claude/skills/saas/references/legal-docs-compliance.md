# Documents juridiques et conformité

## Principe

Rédiger des textes **complets, cohérents et adaptés au produit réel**, pas une simple liste de conseils. Ne jamais inventer identité légale, adresse, juridiction, base légale, pratique de traitement, sous-traitant ou durée. Ne jamais promettre une conformité universelle ni fournir un avis juridique certifié.

## 1. Inventorier le traitement réel

À partir du code, de la configuration et des services réellement intégrés :

- Catégories de données collectées (compte, paiement, usage, logs, cookies).
- Finalités.
- Types d'utilisateurs (visiteurs, membres, administrateurs).
- Cookies et traceurs ; analytics et événements.
- Sous-traitants et prestataires (hébergement, base, e-mail, paiement, analytics, support).
- Transferts hors du pays/UE le cas échéant.
- Durées de conservation.
- Mesures de sécurité.
- Flux de suppression et d'export.
- Paiements et flux financiers.

## 2. Vérifier les règles applicables

Rechercher les sources publiques officielles à jour pour le pays d'établissement et les marchés ciblés (CNIL, législation locale, autorités compétentes, conditions officielles des fournisseurs). Ne jamais déduire une obligation juridique d'un concurrent ou d'un modèle trouvé en ligne.

## 3. Rédiger le jeu complet pertinent

Adapter au fonctionnement réel et aux pays réellement ciblés :

- Mentions légales.
- Conditions d'utilisation et/ou de vente.
- Politique de confidentialité.
- Politique cookies et consentement si applicable.
- Politique de remboursement et d'annulation.
- Politique d'usage acceptable.
- Procédure de suppression/export des données.
- Clauses de sous-traitance (DPA) si nécessaires.

## 4. Données manquantes

- Utiliser l'adresse e-mail professionnelle fournie comme contact de départ.
- Rechercher les faits vérifiables dans le dépôt, le produit, les comptes autorisés et les sources officielles.
- Pour chaque fait obligatoire introuvable, laisser un placeholder ciblé `[[À CONFIRMER : ...]]`, expliquer son rôle dans le registre légal et **continuer** le reste. Ce n'est pas une interruption par questionnaire.
- Ne faire certifier par le propriétaire (et un juriste si nécessaire) que les affirmations juridictionnelles ou à fort risque.

## 5. Intégration dans le produit

- Produire les fichiers réels dans le dépôt du SaaS.
- Les relier dans le footer et les surfaces d'inscription/paiement pertinentes.
- Vérifier l'accessibilité, la cohérence des dates/versions et la correspondance avec le traitement codé.
- Afficher la date/version et le contact professionnel fourni.
- Ne pas publier comme avis juridique certifié.

## 6. Registre légal

Utiliser `templates/legal-document-register.md` : document, version/date, langue, marchés, faits vérifiés, sources, champs à confirmer, propriétaire de validation, approbation, URL d'affichage.

## Critères de sortie

- Chaque document décrit le comportement réel du code et des services.
- Seuls les faits invérifiables restent en placeholder ciblé.
- Les points nécessitant validation humaine/juridique sont signalés.
- L'approbation de mise en ligne des textes juridiques reste distincte.
