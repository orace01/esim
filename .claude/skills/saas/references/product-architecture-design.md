# Spécification produit, architecture, design et back-office

## 1. Brief / PRD

Produire un document concret et évolutif contenant :

- Problème, cible, proposition de valeur.
- Résultats attendus et indicateurs de succès.
- Périmètre MVP / non-MVP.
- Personas, rôles et permissions.
- Parcours détaillés de bout en bout.
- Règles métier.
- États et erreurs.
- Critères d'acceptation vérifiables.
- Événements de mesure (utiles, minimaux, respectueux de la vie privée).
- Exigences non fonctionnelles (performance, accessibilité, disponibilité, sécurité, i18n).
- Risques, dépendances, décision d'architecture.

Consigner dans `docs/saas/project-brief.md` et `docs/saas/decisions.md`.

## 2. Concevoir avant de coder

1. Concevoir le parcours de bout en bout, les états de données, les erreurs et les règles métier.
2. Établir un diagramme ou une description lisible des composants et des échanges.
3. Comparer uniquement les options pertinentes :
   - rendu web (SSR/SSG/SPA/hybride) ;
   - services gérés ou backend contrôlé ;
   - base relationnelle ou documentaire ;
   - stockage fichiers ;
   - jobs/queues ;
   - authentification ;
   - hébergement ;
   - logs et observabilité.
4. Prendre en compte : pays, latence, coût, compétences de maintenance, disponibilité, réversibilité, portabilité des données, dépendance fournisseur, restrictions de runtime, limites de plan.
5. Choisir la stack la plus adaptée au contexte. Documenter les alternatives écartées, coûts connus/inconnus, compromis et conditions qui feraient changer la décision.
6. Vérifier compatibilités et limites dans les **documentations officielles actuelles** avant de s'engager.
7. Ne jamais imposer Next.js, Vercel, Neon, Postgres ou la stack d'un autre projet par défaut.

## 3. UX/UI et système visuel

- Carte de routes/pages, navigation, composants.
- États : vide, chargement, erreur, succès, hors ligne si pertinent.
- Version mobile et responsive.
- Accessibilité (contrastes, focus, libellés, navigation clavier, sémantique).
- Contenu : textes, messages d'erreur, microcopy.

Recommander palette, typographies, densité, motifs et composants à partir du **positionnement et de l'audience**, pas de la palette d'un concurrent. Vérifier contraste et cohérence. Ne pas présenter une maquette comme une fonctionnalité terminée. Ne pas inventer avis, logos, chiffres ou prix validés : les zones de preuve sociale utilisent de vraies données ou restent vides.

## 4. Back-office

Le back-office fait partie du produit, pas d'une option reportée sans raison. Selon le produit, couvrir :

- Rôles et permissions (admin, support, opérateur).
- Vue d'ensemble et métriques réellement calculables.
- Utilisateurs et équipes.
- Usage et quotas.
- Plans, paiements, abonnements.
- Demandes de support.
- Intégrations et webhooks.
- Incidents et erreurs.
- Recherche.
- Exports autorisés.
- Paramètres.
- Journal d'audit.
- Alertes.

Chaque rôle est limité à son besoin. Les actions destructives ou financières sont tracées, confirmées et protégées. Tester les permissions par rôle et l'isolation multi-tenant.

## 5. Handoff vers le skill SEO

Le SEO est hors périmètre de `/saas`. Préparer dans `docs/seo/handoff-produit.md` (ou emplacement convenu) :

- Contexte produit, cible, marchés et langues.
- Liste des routes/pages publiques et leur rôle.
- Décisions produit affectant le contenu public.
- Accès et outils disponibles (sans secrets).

Ne pas produire d'audit, de stratégie de mots-clés, de contenu SEO ou de maillage dans ce cadre.

## Critères de sortie

- PRD relu et cohérent avec le brief.
- Architecture choisie, alternatives et compromis documentés.
- Routes, états et permissions couverts.
- Back-office spécifié et testable.
- Handoff SEO prêt.
