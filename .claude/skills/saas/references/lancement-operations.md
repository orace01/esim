# Lancement et préparation opérationnelle

## Objectif

Transformer le lancement en système exploitable. Chaque élément porte un statut `fait`, `à faire`, `en attente`, `bloqué` ou `non applicable`, un propriétaire, une preuve et une prochaine action. Le SEO reste confié au skill `/seo`.

## Plan de lancement

### Onboarding et support

- Parcours de premier usage jusqu'à la valeur.
- FAQ et documentation d'aide liées au produit.
- Canal de contact opérationnel et formulaire.
- Accusé de réception, catégories de demande, priorités et escalade.
- Réponses types : onboarding, facturation, récupération de compte, incident.

### E-mails transactionnels et délivrabilité

- Validation des adresses, liens expirés à usage unique.
- Gestion des rebonds et plaintes.
- Vérification des enregistrements DNS d'envoi : SPF, DKIM, DMARC, lorsque le fournisseur le requiert.
- Séparation des messages transactionnels et promotionnels ; respect des désabonnements applicables.

### Analytics et consentement

- Analytics respectueux de la vie privée.
- Consentement lorsque requis.
- Événements minimaux et documentés.
- Distinguer métriques observées et objectifs.

### Observabilité et alertes

- Erreurs client/serveur et webhooks.
- Disponibilité, latence, jobs bloqués.
- Taux de paiement et budget consommé.
- Alertes testées avec responsable et procédure d'escalade.
- Exclure secrets et données personnelles superflues des logs.
- Définir des seuils adaptés au produit plutôt que prétendre un SLA non financé.

### Sauvegardes et continuité

- Fréquence, chiffrement et rétention des sauvegardes.
- Objectifs de perte de données et de reprise adaptés.
- Instructions de restauration et au moins une vérification de restauration quand l'infrastructure l'autorise.
- Rollback de code et migrations.
- Continuité en cas de panne d'un fournisseur.

### Coûts et capacités

- Estimer coûts de démarrage et récurrents des services retenus.
- Devises, quotas, limites gratuites/plan, volume estimé et risques de dépassement.
- Mettre en place alertes ou budgets disponibles sans modifier un plan payant sans autorisation.

### Paiements et facturation au lancement

- Cycle abonnement, échecs et relances, résiliation.
- Reçus/factures, remboursements, litiges/contestations, rapprochement.
- Webhooks idempotents et gestion des doublons/retards.
- Voir `production-operations.md` pour le détail.

### Sécurité opérationnelle

- Procédure d'incident (`templates/incident-runbook.md`).
- Révocation/rotation de secrets, accès d'urgence.
- Notification et préservation des preuves, signalement d'exposition.
- Vérifier la réinitialisation admin, les journaux d'audit et l'accès minimum.

### Validation du lancement

- Vérifier en conditions de production les parcours **non financiers**, le compte propriétaire et le back-office.
- Ne déclarer un paiement de bout en bout validé que si la preuve réelle correspondante existe et que toute transaction éventuelle a été explicitement autorisée.
- Sans transaction réelle autorisée : « intégration production configurée, paiement réel non vérifié ».

## Responsabilités et premières semaines

Définir qui surveille quoi, les canaux d'escalade, la charge de support prévisible et une revue à J+7, J+30, J+90. Consigner ces points dans `docs/saas/checklist-readiness.md` et `docs/saas/journal.md`. Présenter les résultats attendus comme hypothèses, pas comme garanties. Aucune garantie d'acquisition, de conversion, de classement ou de chiffre d'affaires.
