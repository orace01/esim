# Politique de confidentialité

**Version de travail du 18 décembre 2026 — document non publié, à valider par un professionnel du droit avant mise en ligne.**

La présente politique décrit les traitements de données personnelles mis en œuvre par TrekSIM (nom de travail), dont le responsable de traitement est [[À CONFIRMER : raison sociale, adresse, e-mail professionnel]]. Elle doit être lue avec la [politique cookies](/legal/cookies) et les [CGV](/legal/cgv).

## 1. Données collectées et finalités

| Catégorie | Exemples de données | Finalité | Base légale envisagée |
|---|---|---|---|
| Compte client (optionnel) | Adresse e-mail, mot de passe stocké sous forme de condensat `scrypt` salé | Créer et gérer le compte, retrouver ses commandes | Exécution du contrat ; consentement pour la création du compte |
| Commande et livraison | E-mail, offre choisie, destination, montant, référence de commande, historique de statut, jeton de suivi de commande | Traiter la commande, livrer l'eSIM, gérer le support | Exécution du contrat |
| Paiement | Références de transaction fournies par le prestataire, montant, devise, statut. **Aucune donnée de carte bancaire n'est stockée par TrekSIM.** | Encaisser, rembourser, lutter contre la fraude, tenir la comptabilité | Exécution du contrat ; obligations légales ; intérêt légitime (fraude) |
| Livraison eSIM | Données techniques d'installation (QR code, LPA, ICCID, instructions), stockées chiffrées (AES-256-GCM) | Livrer et permettre l'installation de l'eSIM | Exécution du contrat |
| Support | E-mail, référence de commande éventuelle, catégorie, objet, message, statut du ticket | Répondre aux demandes et assurer le suivi | Exécution du contrat ; intérêt légitime (gestion des réclamations) |
| Sécurité et audit | Identifiant utilisateur, rôle, action, date, métadonnées, condensat d'IP pour les sessions | Sécuriser le service, tracer les actions sensibles, prévenir les abus | Intérêt légitime (sécurité) |
| Mesure d'audience | Aucun outil d'analyse ou traceur publicitaire n'est configuré à ce stade | — | — |

Les champs marqués comme facultatifs ne sont pas nécessaires pour commander en invité. Le refus de fournir les données obligatoires peut empêcher la commande ou la livraison.

## 2. Caractère obligatoire des réponses

Les informations nécessaires à la commande (e-mail, offre, acceptation des CGV) sont obligatoires pour exécuter le contrat. Les autres informations sont facultatives ou résultent de la sécurité du service.

## 3. Destinataires et sous-traitants

Les données sont accessibles aux personnes habilitées du responsable de traitement (administrateurs et support) et aux sous-traitants suivants, pour les seuls besoins de leurs prestations :

| Sous-traitant / prestataire | Rôle | Pays / transferts | Statut |
|---|---|---|---|
| Hébergeur [[À CONFIRMER]] | Hébergement de l'application et de la base | [[À CONFIRMER]] | à sélectionner |
| Prestataire de paiement [[À CONFIRMER : Stripe et/ou autre]] | Traitement des paiements et remboursements | [[À CONFIRMER]] | non activé en production |
| Fournisseur eSIM [[À CONFIRMER : Airalo et/ou autre]] | Émission de l'eSIM commandée | [[À CONFIRMER]] | non activé |
| Service d'e-mail [[À CONFIRMER]] | Envoi des e-mails transactionnels (non configuré à ce stade) | [[À CONFIRMER]] | non configuré |

Les données d'installation eSIM sont transmises au fournisseur eSIM choisi pour émettre le profil. Les données nécessaires au paiement sont transmises au prestataire de paiement. Tout transfert hors de l'Union européenne ou de l'Espace économique européen doit être encadré par un mécanisme valable (décision d'adéquation, clauses contractuelles types, mesures complémentaires) : [[À CONFIRMER : mécanismes de transfert et évaluation d'impact]].

## 4. Durées de conservation

Les durées définitives doivent être fixées selon les obligations comptables, fiscales et de prescription applicables : [[À CONFIRMER : durées de conservation par catégorie]]. À titre de travail, les principes suivants sont proposés :

- **Sessions** : jusqu'à expiration (par défaut 30 jours, paramétrable) puis suppression ;
- **Compte client** : pendant la vie du compte, puis suppression ou anonymisation après la période de conservation nécessaire ;
- **Commandes, paiements et documents comptables** : pendant la durée légale de conservation applicable ;
- **Tickets support** : durée nécessaire au traitement et au suivi des litiges ;
- **Journaux d'audit** : durée nécessaire à la sécurité et à la preuve, à limiter ;
- **Données eSIM chiffrées** : pendant la durée d'utilité et les obligations de garantie, puis suppression ou anonymisation.

## 5. Vos droits

Selon le droit applicable, vous disposez de droits d'accès, de rectification, d'effacement, de limitation, d'opposition, de portabilité et de retrait du consentement lorsque celui-ci est la base légale. Vous pouvez exercer ces droits en écrivant à [[À CONFIRMER : adresse e-mail professionnelle pour les droits des personnes]] ou via le [formulaire de support](/contact). Une preuve d'identité peut être demandée en cas de doute raisonnable. Vous pouvez aussi introduire une réclamation auprès de l'autorité de contrôle compétente : [[À CONFIRMER : autorité de contrôle compétente]].

## 6. Sécurité

TrekSIM met en œuvre des mesures techniques et organisationnelles adaptées : mots de passe hachés avec `scrypt`, jetons de session stockés sous forme de condensat, cookies `HttpOnly` et `SameSite`, protection CSRF, limitation de débit, en-têtes de sécurité HTTP, contrôle d'accès serveur, séparation des rôles `member`, `support`, `admin`, journal d'audit et chiffrement des données d'installation eSIM avec AES-256-GCM. Les secrets d'accès sont fournis par variables d'environnement ou fichier local exclu du dépôt et ne sont jamais journalisés. Aucun système n'est infaillible ; les incidents sont traités selon la procédure interne.

## 7. Mineurs

Le service ne s'adresse pas aux mineurs non émancipés. Le responsable de traitement ne collecte pas sciemment de données de mineurs sans autorisation légale : [[À CONFIRMER : règle applicable aux mineurs]].

## 8. Modifications

La présente politique peut être mise à jour. La date de version figure en tête. Les modifications substantielles sont notifiées lorsque la loi l'exige. La version de travail actuelle n'est pas publiée et doit être validée avant mise en ligne.

## 9. Contact

Responsable de traitement : [[À CONFIRMER : raison sociale, adresse, e-mail professionnel]]. Délégué à la protection des données (si désigné) : [[À CONFIRMER : nom et contact DPO ou mention « non désigné »]].
