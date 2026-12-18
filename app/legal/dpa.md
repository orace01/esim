# Accord de traitement des données (DPA)

**Version de travail du 18 décembre 2026 — document non publié, à valider par un professionnel du droit. À utiliser uniquement entre professionnels (B2B) lorsque TrekSIM agit comme sous-traitant.**

## 1. Parties

- **Sous-traitant** : [[À CONFIRMER : raison sociale, adresse, e-mail professionnel]] (« TrekSIM »).
- **Responsable de traitement** : [[À CONFIRMER : raison sociale, adresse, e-mail professionnel du client]] (« le Client »).

## 2. Objet et durée

Le présent accord encadre les traitements de données personnelles réalisés par TrekSIM pour le compte du Client dans le cadre de la fourniture de forfaits eSIM à ses propres clients ou collaborateurs. La durée correspond à celle du contrat principal, augmentée des durées de conservation légales ou contractuelles : [[À CONFIRMER : durée et modalités de restitution/suppression]].

## 3. Nature des traitements

- **Catégories de personnes concernées** : voyageurs, collaborateurs ou clients finaux du Client, et personnel habilité du Client.
- **Données traitées** : identifiants et coordonnées (e-mail), commandes et historique, références de paiement, données techniques d'installation eSIM (QR, LPA, ICCID), demandes de support, journaux d'audit et de sécurité.
- **Durées de conservation** : [[À CONFIRMER : durées par catégorie]].
- **Finalités** : fourniture des eSIM, gestion des commandes, support, sécurité et preuve.

## 4. Instructions du Client

TrekSIM traite les données uniquement sur instructions documentées du Client, y compris pour les transferts vers un pays tiers, sauf obligation légale contraire. TrekSIM informe le Client si une instruction lui paraît contraire au droit applicable.

## 5. Confidentialité et sécurité

TrekSIM veille à ce que les personnes autorisées soient soumises à une obligation de confidentialité et met en œuvre les mesures suivantes :

- contrôle d'accès par rôles (`member`, `support`, `admin`) et vérification serveur ;
- mots de passe hachés (`scrypt`), sessions à jeton aléatoire stocké haché, cookies `HttpOnly` / `SameSite` / `Secure` en production ;
- protection CSRF et limitation de débit ;
- chiffrement AES-256-GCM des données d'installation eSIM ;
- en-têtes de sécurité HTTP, journal d'audit des actions sensibles ;
- secrets fournis par variables d'environnement, exclus du dépôt et jamais journalisés.

Les mesures doivent être documentées et testées avant mise en production : [[À CONFIRMER : politique de sécurité, sauvegardes, tests d'intrusion, plan de continuité]].

## 6. Sous-traitants ultérieurs

Le Client autorise TrekSIM à recourir aux sous-traitants suivants :

| Sous-traitant | Prestation | Localisation / transfert | Statut |
|---|---|---|---|
| [[À CONFIRMER : hébergeur]] | Hébergement | [[À CONFIRMER]] | à sélectionner |
| [[À CONFIRMER : fournisseur eSIM]] | Émission des eSIM | [[À CONFIRMER]] | non activé |
| [[À CONFIRMER : prestataire de paiement]] | Paiements et remboursements | [[À CONFIRMER]] | non activé |
| [[À CONFIRMER : service d'e-mail]] | Notifications | [[À CONFIRMER]] | non configuré |

TrekSIM informe le Client de tout changement envisagé et encadre tout sous-traitant ultérieur par des obligations équivalentes. Transferts hors UE/EEE : [[À CONFIRMER : garanties appropriées]].

## 7. Assistance

TrekSIM assiste le Client, dans la mesure du raisonnable, pour répondre aux demandes d'exercice des droits des personnes concernées, aux analyses d'impact, aux consultations préalables et aux notifications de violation.

## 8. Violation de données personnelles

TrekSIM notifie au Client toute violation de données personnelles dans les meilleurs délais après en avoir pris connaissance, afin de permettre au Client de respecter ses obligations légales : [[À CONFIRMER : délai contractuel de notification, par exemple 24 ou 48 heures]]. La notification décrit la nature de la violation, les catégories et volumes concernés, les conséquences probables et les mesures prises ou proposées.

## 9. Audit et fin de contrat

Le Client peut demander des informations raisonnables permettant de vérifier la conformité, dans des conditions à définir : [[À CONFIRMER : modalités d'audit, fréquence, frais]]. À la fin du contrat, TrekSIM supprime ou restitue les données au choix du Client, sous réserve des obligations légales de conservation.

## 10. Annexes et droit applicable

- **Droit applicable** : [[À CONFIRMER : droit applicable et juridiction compétente entre professionnels]].
- **Annexe 1 — Détail des traitements** : [[À CONFIRMER]].
- **Annexe 2 — Mesures de sécurité détaillées** : [[À CONFIRMER]].
