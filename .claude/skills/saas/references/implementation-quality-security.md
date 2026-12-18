# Implémentation, qualité et sécurité

## Principe

Implémenter par **tranches verticales vérifiables** (UI + backend + données + tests). Établir une baseline avant toute modification et ne jamais masquer un échec.

## 1. Baseline et contrats existants

- Établir l'état initial : structure, stack, build, tests, lint, conventions.
- Repérer contrats, fonctions et règles métier existantes avant de modifier.
- Si un produit existe déjà, auditer avant de proposer de remplacer.
- Préserver les règles métier et flux existants ; toute suppression ou simplification doit être justifiée et documentée.

## 2. Tranches et structure

Découper les tâches par tranche verticale testable. Pour chaque tranche : fichiers concernés, comportement attendu, validation, tests et résultats.

Structurer composants, services, modèles, validation des entrées, traitement d'erreurs, migrations, permissions et logs selon les conventions de la stack réellement choisie.

## 3. Tests

- Tests unitaires, d'intégration, parcours critiques end-to-end et régression.
- Fixtures locales et données synthétiques uniquement.
- Jamais de fausse preuve de réussite ; jamais d'abaissement arbitraire d'un seuil ou de suppression d'un test pour faire passer le build.
- Ne pas imposer ni activer un environnement de paiement sandbox/test si le propriétaire exige la production réelle.
- Tester mobile, états vides/erreur/chargement, accessibilité pertinente, performance et comportement des principaux navigateurs.

## 4. Sécurité applicative

S'inspirer des exigences vérifiables d'OWASP ASVS (https://owasp.org/www-project-application-security-verification-standard/) adaptées à la sensibilité du produit ; noter la version consultée. ASVS n'est pas une certification automatique.

Vérifier au minimum :

- Authentification et autorisation **au niveau serveur**.
- Séparation des rôles et isolement multi-tenant / contrôle d'accès objet.
- Validation et assainissement des entrées, injection, XSS, CSRF, SSRF si pertinent.
- Rate limiting et protection contre l'énumération/brute force.
- Upload de fichiers (type, taille, stockage, accès).
- Sessions, expiration, révocation, récupération de compte.
- Journalisation sans secrets ni données personnelles superflues.
- Chiffrement en transit (TLS) et stratégie de rétention.
- Sauvegardes et restauration.

## 5. Secrets

- Garder clés API, tokens, secrets de session et clés privées hors du code, bundles client, logs, captures, tickets et commits.
- Utiliser le gestionnaire de secrets ou l'interface officielle de l'hébergeur.
- Distinguer local, preview/staging et production ; vérifier le scope de chaque variable.
- Vercel : les variables existent par environnement et leurs modifications n'affectent que les nouveaux déploiements ; prévoir le redeploy nécessaire (https://vercel.com/docs/environment-variables).
- Ne jamais exfiltrer ni imprimer un secret trouvé. Signaler l'exposition, recommander révocation/rotation par le propriétaire, supprimer toute copie uniquement via le processus autorisé.

## 6. Dépendances

- Contrôler les dépendances et scripts ajoutés, la licence et le lockfile.
- Ne pas installer à l'aveugle des packages inconnus.
- Préférer des outils déjà présents ou standards.

## 7. Migrations de données

- Toute migration exige un plan de sauvegarde et de retour arrière proportionné.
- Tester la migration sur copie ou fixtures avant production.
- Ne jamais lancer une migration destructive sans confirmation explicite.

## Critères de sortie

- Build et tests verts avec preuves exactes.
- Tests de permissions et d'isolation exécutés.
- Aucun secret dans le dépôt ni les logs.
- Chaque tranche relue avant passage à la suivante.
