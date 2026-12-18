# Exploitation de production

## Principe

Chaque point a un statut (`fait`, `à faire`, `en attente`, `bloqué`, `non applicable`), un propriétaire, une preuve et une prochaine action. Aucun poste SEO n'est attribué à ce skill.

## 1. Facturation SaaS

Selon le modèle retenu :

- Calcul de quota et d'entitlement **côté serveur**.
- Renouvellement, échec de paiement et relances.
- Notification préalable, période de grâce, suspension/réactivation, annulation.
- Downgrade/upgrade et prorata.
- Reçus et factures.
- Remboursements, contestations/chargebacks, rapprochement et journal comptable selon les fonctionnalités du fournisseur.
- Résistance aux webhooks doublés, retardés ou désordonnés.
- Les états critiques (actif, en retard, suspendu, annulé) sont explicites et vérifiables.

## 2. Courriels et identité du domaine

- Validation des e-mails transactionnels ; liens expirés à usage unique.
- Gestion des rebonds et plaintes.
- Vérification des enregistrements DNS d'envoi (SPF, DKIM, DMARC) lorsque le fournisseur le requiert.
- Séparation des messages transactionnels et promotionnels ; désabonnements respectés.

## 3. Support

- Canal de contact opérationnel, formulaire, FAQ liée au produit.
- Accusé de réception, catégories, priorités et escalade.
- Délai visé.
- Journal et visibilité limitée sur les données client.
- Réponses types : onboarding, facturation, récupération de compte, incident.

## 4. Observabilité

- Suivi des erreurs client/serveur et webhooks, disponibilité, latence, jobs bloqués, taux de paiement et budget consommé.
- Alertes testées avec responsable et procédure d'escalade.
- Exclure secrets et données personnelles superflues des logs.
- Seuils adaptés au produit ; ne pas prétendre un SLA non financé.
- Métriques calculées à partir de données réelles, respectueuses de la vie privée.

## 5. Continuité

- Fréquence, chiffrement et rétention des sauvegardes.
- Objectifs de perte de données et de reprise (RPO/RTO) adaptés.
- Instructions de restauration et au moins une vérification de restauration quand l'infrastructure l'autorise.
- Rollback de code et de migrations.
- Plan de continuité en cas de panne d'un fournisseur.

## 6. Dépenses et capacités

- Estimer coûts de démarrage et récurrents des services retenus, en devise réelle.
- Quotas, limites gratuites/plan, volume estimé, risques de dépassement.
- Mettre en place alertes ou budgets disponibles.
- Ne modifier aucun plan payant sans autorisation.

## 7. Sécurité opérationnelle

- Procédure d'incident (`templates/incident-runbook.md`).
- Révocation/rotation de secrets, accès d'urgence.
- Notification et préservation des preuves, signalement d'exposition.
- Vérifier la réinitialisation admin, les journaux d'audit et l'accès minimum.

## 8. Validation du lancement

- Vérifier en conditions de production les parcours non financiers, le compte propriétaire et le back-office.
- Ne déclarer un paiement de bout en bout validé que si la preuve réelle existe et si toute transaction éventuelle a été explicitement autorisée.
- Sinon : « intégration production configurée, paiement réel de bout en bout non vérifié ».

## Livrables

- `docs/saas/checklist-readiness.md` complétée et honnête.
- `docs/saas/journal.md` à jour avec preuves.
- Registre d'incident et runbook prêts.
- Rapport final : fait / testé / en attente / bloqué, risques, prochaines actions.
