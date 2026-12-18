# Registre des risques

> Mise à jour : 2026-12-18. Criticité = probabilité (1-5) × impact (1-5). Outil de priorisation, pas une prédiction.
> Propriétaire par défaut : le propriétaire du produit (non nommé, aucune adresse fournie). Les risques `ouverts` n'ont pas d'atténuation vérifiée en production.

| ID | Risque | Probabilité (1-5) | Impact (1-5) | Criticité | Atténuation | Propriétaire | Statut | Dernière revue |
|---|---|---|---|---|---|---|---|---|
| R-001 | Hypothèse de valeur fausse : les voyageurs ne préfèrent pas TrekSIM à Airalo/Saily/Holafly ni à une SIM locale | 4 | 4 | 16 | Recherche concurrentielle documentée (`recherche-marche.md`) ; validation à faible coût proposée (entretiens, page de test) non exécutée | Propriétaire | ouvert | 2026-12-18 |
| R-002 | Marge réelle inconnue ou négative : prix de démonstration synthétiques, grille de gros fournisseur non obtenue, taux de change incertain | 4 | 5 | 20 | Prix plancher obligatoire en base et côté admin (`min_sale_price_eur_cents`) ; synchronisation catalogue avec conversion USD→EUR ; aucune mise en vente tant que la grille réelle n'est pas validée | Propriétaire | ouvert | 2026-12-18 |
| R-003 | Aucun compte partenaire eSIM : impossible de livrer de vraies eSIM | 5 | 5 | 25 | Adaptateur Airalo v2 codé et testé en fixtures ; alternatives identifiées (eSIM Go, eSIM Access, MegaEsim) ; `fixture` interdit en production par la configuration | Propriétaire | ouvert (bloquant) | 2026-12-18 |
| R-004 | Paiement réel non configuré ni testé (Stripe codé en fixtures seulement ; Mepaye sans doc API de production) | 5 | 5 | 25 | Adaptateur Stripe prêt (Checkout, webhook signé, remboursement) ; validation de montant/devise ; `fixture` interdit en production ; aucun encaissement possible aujourd'hui | Propriétaire | ouvert (bloquant) | 2026-12-18 |
| R-005 | Textes juridiques incomplets ou invalides (71 placeholders, identité légale inconnue, rétractation eSIM non qualifiée) | 5 | 4 | 20 | Documents en brouillon clairement marqués, non publiés comme validés ; registre des faits et points chauds ; revue par professionnel du droit à faire | Propriétaire | ouvert (bloquant) | 2026-12-18 |
| R-006 | Perte ou divulgation de la clé de chiffrement des livraisons eSIM | 2 | 4 | 8 | Clé uniquement dans `.env.local` (mode 600, ignorée par `.gitignore`), jamais affichée ni journalisée ; sauvegarde hors ligne et rotation non outillées | Propriétaire | surveillé | 2026-12-18 |
| R-007 | Échec de livraison fournisseur après paiement (rupture, erreur API, indisponibilité) | 3 | 4 | 12 | Statuts `provisioning`/`provision_failed`, job relançable, bouton « relancer » back-office, recherche idempotente de commande côté Airalo, audit | Propriétaire | surveillé | 2026-12-18 |
| R-008 | Double traitement ou fraude sur webhook de paiement (rejeu, montant altéré, événement désordonné) | 2 | 4 | 8 | Signature HMAC + tolérance 300 s, idempotence en base (`payment_events`), contrôle montant/devise, testé en fixtures ; non testé en réel | Propriétaire | surveillé | 2026-12-18 |
| R-009 | Abus des formulaires (support, connexion, checkout) ou énumération de comptes | 3 | 3 | 9 | Rate limiting en mémoire, validation d'entrées, messages génériques ; limite distribuée et CAPTCHA absents | Propriétaire | surveillé | 2026-12-18 |
| R-010 | Fuite de données via logs, sauvegardes ou accès admin | 2 | 4 | 8 | Logs sans secrets, payload eSIM non affiché au staff, audit sans secrets, session staff séparée ; pas de chiffrement des sauvegardes (aucune sauvegarde en place) | Propriétaire | surveillé | 2026-12-18 |
| R-011 | Perte de données (SQLite local sans sauvegarde ni restauration testée) | 4 | 4 | 16 | Aucune sauvegarde automatisée aujourd'hui ; à mettre en place avant lancement (copie chiffrée hors site, test de restauration) | Propriétaire | ouvert | 2026-12-18 |
| R-012 | Absence d'e-mails transactionnels : l'utilisateur perd son lien de suivi, pas de récupération de mot de passe | 4 | 3 | 12 | Lien de suivi affiché à l'écran et commande retrouvable dans `/compte` ; aucun e-mail envoyé aujourd'hui | Propriétaire | ouvert | 2026-12-18 |
| R-013 | Défaut de sécurité applicatif non détecté (pas d'audit ASVS ni de test d'intrusion ; pas de vérification d'origine en plus du CSRF) | 3 | 4 | 12 | Bonnes pratiques de base (CSP stricte, CSRF double-submit, scrypt, session hashée, rate limit) ; audit formel à commander | Propriétaire | ouvert | 2026-12-18 |
| R-014 | Dépendance à un fournisseur unique (Airalo) : changement de prix, de conditions ou d'API | 3 | 3 | 9 | Couche adaptateur `supplier`, mapping isolé, prix plancher en base ; alternatives documentées (eSIM Go, eSIM Access, MegaEsim) | Propriétaire | surveillé | 2026-12-18 |
| R-015 | Dépassement de coûts (dépôt prépayé fournisseur, hébergement, e-mail) sans plafond défini | 3 | 3 | 9 | Aucune dépense engagée ; aucun compte ouvert ; plafond à fixer par le propriétaire avant toute ouverture | Propriétaire | ouvert | 2026-12-18 |
| R-016 | Concurrence indirecte (SIM locale, roaming, Wi-Fi) non étudiée en profondeur dans la recherche | 3 | 2 | 6 | Limite explicitée dans `recherche-marche.md` ; à intégrer aux entretiens de validation | Propriétaire | surveillé | 2026-12-18 |
| R-017 | Dépendance à des sources secondaires pour certains prix (Airalo via comparatif tiers ; Holafly sans prix) | 2 | 2 | 4 | Sources datées et niveau de preuve indiqué ; revérification directe recommandée avant décision de prix | Agent / propriétaire | surveillé | 2026-12-18 |
| R-018 | Défaut d'accessibilité (contrastes, focus, lecteurs d'écran non audités) | 3 | 2 | 6 | Styles de focus, structure sémantique, responsive testé ; audit Axe/Lighthouse à faire | Propriétaire | ouvert | 2026-12-18 |
| R-019 | Défaut de performance ou de disponibilité non mesuré (pas de monitoring, pas de test de charge) | 3 | 3 | 9 | `/healthz` et logs JSON ; supervision à ajouter avant lancement | Propriétaire | ouvert | 2026-12-18 |
| R-020 | Incidents non gérés faute de contacts et d'astreinte | 3 | 3 | 9 | `incident-runbook.md` rédigé ; contacts et astreinte à compléter, exercice à faire | Propriétaire | ouvert | 2026-12-18 |

## Catégories couvertes

- **Produit / marché** : R-001, R-016, R-017 — hypothèse de valeur non validée, substituts indirects.
- **Technique** : R-007, R-014, R-019 — dépendance fournisseur, disponibilité, absence de charge/monitoring.
- **Sécurité / données** : R-006, R-008, R-009, R-010, R-011, R-013 — clé, webhooks, abus, fuites, sauvegardes, audit.
- **Paiements / revenus** : R-002, R-004, R-008 — marge inconnue, paiement non configuré, fraude webhook.
- **Juridique / conformité** : R-005 — identité, rétractation, RGPD, TVA.
- **Exploitation** : R-012, R-015, R-020 — e-mails, coûts, incident.
- **Exécution** : R-003 — compte fournisseur indispensable.

## Règles

- Revue à chaque phase et avant tout lancement ; mettre à jour le statut et la date.
- Chaque risque a un propriétaire identifié ; les risques bloquants (R-003, R-004, R-005) doivent être clos ou formellement acceptés par le propriétaire avant mise en ligne.
- Aucune atténuation n'est présentée comme vérifiée si elle n'a pas été testée.
