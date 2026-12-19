# Politique de confidentialité

Dernière mise à jour : 18 décembre 2026

Cette politique décrit comment TrekSIM (nom de travail) traite les données personnelles. Elle s'applique au site, aux commandes et au support. Voir aussi la [politique cookies](/legal/cookies) et les [CGV](/legal/cgv).

## Responsable du traitement

- Éditeur : [[À CONFIRMER : nom de l'entreprise]]
- Pays d'établissement : [[À CONFIRMER : pays d'établissement]]
- Contact : [[À CONFIRMER : e-mail du support]]

## Données collectées

- **Compte client (optionnel)** : adresse e-mail, mot de passe stocké sous forme de condensat `scrypt` salé, rôle et dates du compte.
- **Commandes** : adresse e-mail, offre, destination, montant, référence, statut, jeton de suivi et dates.
- **Paiement** : référence de transaction, montant, devise et statut transmis par le prestataire de paiement. **Aucune donnée de carte bancaire n'est stockée par TrekSIM.**
- **Livraison eSIM** : QR code, code LPA, identifiant ICCID et instructions d'installation, stockés chiffrés (AES-256-GCM).
- **Support** : adresse e-mail, référence de commande éventuelle, catégorie, objet, message et statut du ticket.
- **Sécurité et audit** : identifiant, rôle, action, date, métadonnées, adresse IP et navigateur (limitation des tentatives et prévention des abus), journaux techniques.
- **Cookies techniques** : session et protection des formulaires, décrits dans la [politique cookies](/legal/cookies).

Aucun outil d'analyse d'audience, aucun traceur publicitaire et aucune newsletter ne sont utilisés à ce jour.

## Pourquoi ces données sont traitées

Exécuter les commandes, livrer les eSIM, gérer le support, sécuriser le site et les comptes, prévenir la fraude, tenir la comptabilité et respecter les obligations légales. Les données nécessaires à une commande (adresse e-mail, offre, acceptation des CGV) sont obligatoires ; les autres sont facultatives ou liées à la sécurité du service.

## Destinataires

Les données sont accessibles aux personnes habilitées de l'éditeur (support et administration) et aux prestataires suivants, pour les seuls besoins de leur mission :

- **Hébergement** : Cloudflare, Inc., États-Unis (site principal) ; relais technique du fournisseur eSIM hébergé par Vercel, États-Unis.
- **Paiement** : le prestataire de paiement affiché au moment du paiement (Stripe en production ; paiement simulé en mode démonstration) : [[À CONFIRMER : prestataire de paiement activé]].
- **Émission des eSIM** : notre fournisseur partenaire d'eSIM : [[À CONFIRMER : fournisseur eSIM et localisation]].
- **E-mail transactionnel** : non configuré à ce jour : [[À CONFIRMER : service d'e-mail]].

Aucune donnée n'est vendue. Les transferts de données hors de votre pays sont encadrés par les garanties prévues par le droit applicable : [[À CONFIRMER : garanties de transfert]].

## Conservation

- Sessions : jusqu'à leur expiration (30 jours par défaut).
- Compte client : pendant la vie du compte, puis suppression sur demande.
- Commandes et documents comptables : pendant la durée légale applicable : [[À CONFIRMER : durées de conservation]].
- Tickets de support, journaux d'audit et données eSIM : durée nécessaire au traitement, à la sécurité et à la preuve.

## Vos droits

Selon le droit applicable, vous pouvez demander l'accès à vos données, leur rectification, leur effacement, la limitation ou l'opposition à leur traitement et leur portabilité, ou retirer votre consentement lorsque celui-ci est la base du traitement. Écrivez à [[À CONFIRMER : e-mail du support]] ou utilisez le [formulaire de contact](/contact). Une preuve d'identité peut être demandée en cas de doute. Vous pouvez aussi saisir l'autorité de contrôle compétente : [[À CONFIRMER : autorité de contrôle]].

La suppression du compte et des données associées se fait sur demande auprès du support. L'historique comptable peut être conservé de façon anonyme lorsque la loi l'exige.

## Sécurité

TrekSIM met en œuvre des mesures techniques et organisationnelles adaptées : HTTPS, mots de passe hachés avec `scrypt`, jetons de session stockés hachés, cookies `HttpOnly`, `SameSite` et `Secure`, protection CSRF, limitation de débit, contrôle d'accès par rôles, journal d'audit et chiffrement AES-256-GCM des données d'installation eSIM. Les secrets sont fournis par variables d'environnement et ne sont jamais journalisés.

## Mineurs

Le service s'adresse aux personnes majeures capables de passer commande. [[À CONFIRMER : règle applicable aux mineurs]].

## Modifications et contact

Cette politique peut être mise à jour ; la date de version figure en tête. Pour toute question : [[À CONFIRMER : e-mail du support]].

En mode démonstration, les données enregistrées peuvent être réinitialisées et aucune vente réelle n'est conclue.
