# Accord de traitement des données (DPA)

Dernière mise à jour : 18 décembre 2026

Ce document s'adresse aux clients professionnels (B2B) pour lesquels TrekSIM (nom de travail) agit comme sous-traitant. Tant que le site fonctionne en mode démonstration, aucun traitement réel pour le compte d'un client n'est mis en œuvre.

## 1. Parties

- **Sous-traitant** : [[À CONFIRMER : nom de l'entreprise]], [[À CONFIRMER : adresse du siège]], contact [[À CONFIRMER : e-mail du support]].
- **Responsable de traitement** : le client professionnel, identifié dans le contrat principal.

## 2. Objet et durée

Cet accord encadre les traitements réalisés par TrekSIM pour fournir des forfaits eSIM aux clients ou collaborateurs du client. Sa durée est celle du contrat principal, augmentée des durées de conservation légales : [[À CONFIRMER : durée et modalités de restitution ou suppression]].

## 3. Traitements concernés

- **Personnes concernées** : voyageurs ou collaborateurs du client.
- **Données** : adresse e-mail, commandes et historique, références de paiement, données techniques d'installation eSIM (QR, LPA, ICCID), demandes de support, journaux de sécurité et d'audit.
- **Finalités** : fourniture des eSIM, gestion des commandes, support, sécurité et preuve.
- **Durées de conservation** : [[À CONFIRMER : durées de conservation]].

## 4. Instructions du client

TrekSIM traite les données uniquement sur instructions documentées du client, y compris pour les transferts hors du pays d'origine, sauf obligation légale contraire. TrekSIM informe le client si une instruction lui paraît contraire au droit applicable.

## 5. Sécurité et confidentialité

Les personnes habilitées sont soumises à une obligation de confidentialité. Les mesures techniques comprennent : contrôle d'accès par rôles, mots de passe hachés (`scrypt`), sessions stockées hachées, cookies `HttpOnly` / `SameSite` / `Secure`, protection CSRF, limitation de débit, chiffrement AES-256-GCM des données d'installation eSIM, en-têtes de sécurité HTTP et journal d'audit. Les secrets sont fournis par variables d'environnement et ne sont jamais journalisés.

Mesures complémentaires à documenter avant mise en production : [[À CONFIRMER : politique de sécurité, sauvegardes, plan de continuité]].

## 6. Sous-traitants ultérieurs

Le client autorise TrekSIM à recourir aux sous-traitants suivants :

- **Hébergement** : Cloudflare, Inc., États-Unis (site principal) ; relais technique du fournisseur eSIM hébergé par Vercel, États-Unis.
- **Paiement** : prestataire de paiement : [[À CONFIRMER : prestataire de paiement activé]].
- **Émission eSIM** : fournisseur partenaire : [[À CONFIRMER : fournisseur eSIM et localisation]].
- **E-mail transactionnel** : non configuré : [[À CONFIRMER : service d'e-mail]].

TrekSIM informe le client de tout changement envisagé et encadre tout sous-traitant ultérieur par des obligations équivalentes. Transferts hors juridiction : [[À CONFIRMER : garanties de transfert]].

## 7. Assistance

TrekSIM aide le client, dans la mesure du raisonnable, à répondre aux demandes d'exercice des droits des personnes concernées, aux analyses d'impact et aux notifications de violation.

## 8. Violation de données

TrekSIM notifie au client toute violation de données personnelles dans les meilleurs délais après en avoir pris connaissance. La notification décrit la nature de la violation, les données et personnes concernées, les conséquences probables et les mesures prises ou proposées : [[À CONFIRMER : délai contractuel de notification]].

## 9. Audit et fin de contrat

Le client peut demander les informations raisonnables nécessaires pour vérifier la conformité : [[À CONFIRMER : modalités d'audit]]. À la fin du contrat, TrekSIM supprime ou restitue les données au choix du client, sous réserve des obligations légales de conservation.

## 10. Droit applicable

Droit applicable et juridictions : [[À CONFIRMER : droit applicable et juridictions compétentes]].
