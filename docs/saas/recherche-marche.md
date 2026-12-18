# Recherche marché et concurrence — eSIM de voyage

> Date des relevés : **18 décembre 2026**. Recherche documentaire sur pages publiques et documentations développeur, sans compte, sans achat et sans contournement d'accès.
> Il s'agit d'une **analyse de marché**, pas d'une validation de la demande ni d'une preuve de marge.
> Chaque fait est daté et sourcé ; les inférences sont marquées comme telles.

## 1. Problème et contexte

- **Problème** : un voyageur francophone veut rester connecté (cartes, réservations, messagerie) dans son pays de destination sans acheter de carte SIM locale ni payer des frais d'itinérance.
- **Solution de référence** : une eSIM data prépayée, installée par QR code ou lien d'installation avant ou après l'arrivée, valable une durée déterminée sur un pays ou une région.
- **Cible MVP** : voyageurs B2C particuliers, francophones, paiement en EUR. Marchés de résidence et d'établissement non fournis → hypothèse par défaut H-001 (voir `decisions.md`).

## 2. Carte du marché (acteurs retenus)

| Rôle | Acteur | Pourquoi il est retenu | Preuve |
|---|---|---|---|
| Concurrent direct | **Airalo** | Boutique eSIM de voyage multi-destinations + API partenaires v2 documentée | Pages publiques + `developers.partners.airalo.com` |
| Concurrent direct | **Holafly** | Positionnement eSIM data illimitée, 200+ destinations | FAQ officielle (3 déc. 2026) |
| Concurrent direct | **Saily** (groupe Nord Security) | eSIM prépayée 200+ destinations, plans pays/régionaux/globaux, illimité | Site et centre d'aide officiels (relevés 2026) |
| Fournisseur / B2B2C | **MegaEsim** | Programme revendeur avec API, prix de gros, wallet prépayé | Page publique revendeur (relevé 18 déc. 2026) |
| Fournisseur / API | **eSIM Go** | API v2.5 documentée (catalogue, commandes, QR, webhooks), prépayée | `docs.esim-go.com` (mis à jour 7/12/2026) |
| Fournisseur / API | **eSIM Access** | API partenaire documentée, signature HMAC, sandbox | `docs.esimaccess.com` |

**Substituts non étudiés en détail** : carte SIM locale à l'arrivée, roaming de l'opérateur d'origine, Wi-Fi de l'hôtel, pocket Wi-Fi. Ils restent des alternatives directes pour le voyageur et n'ont pas été comparés ici (limite de l'étude).

### Observations de prix (publiques, non exhaustives)

| Acteur | Offre observée | Prix relevé | Date | Source |
|---|---|---|---|---|
| Airalo | Portugal — 5 Go, 7 jours | env. 7,50 USD (vu des États-Unis) | 14 déc. 2026 | comparatif tiers `uncompromised.travel` |
| Saily | Europe — 1 Go, 7 jours | 4,99 USD | page publique Saily | `saily.com/esim-europe` |
| Saily | Europe — 10 Go, 30 jours | 35,99 USD | page publique Saily | `saily.com/esim-europe` |
| Saily | Europe — illimité, 15 jours | 49,99 USD (5 Go/jour haut débit puis 1 Mbps) | page publique Saily | `saily.com/esim-europe` |
| Saily | Global — 1 Go, 7 jours | 8,99 USD | page publique Saily | `saily.com/esim-global` |
| Saily | Global — 20 Go, 365 jours | 66,99 USD | page publique Saily | `saily.com/esim-global` |
| MegaEsim | Revendeur — 1 Go, 7 jours | à partir de 1,14 USD (prix d'achat annoncé) | 18 déc. 2026 | `megaesim.com/esim-reseller` |
| Holafly | Forfaits illimités 1 à 90 jours, 200+ destinations | prix non relevé dans cette session | 3 déc. 2026 (FAQ) | `esim.holafly.com` |

> Les prix observés varient selon le pays de consultation, la devise et les promotions. Ils ne constituent pas une grille de référence et ne valident aucune marge pour TrekSIM. Les prix du catalogue local TrekSIM sont des **données de démonstration synthétiques** (`scripts/seed-demo.js`).

## 3. Fonctions observées et lacunes crédibles

| Besoin utilisateur | Ce que font les acteurs | Lacune / opportunité | Niveau de preuve |
|---|---|---|---|
| Choisir vite un forfait adapté | Catalogues par destination, prix et durée visibles | Manque de lisibilité sur le réseau couvert et la validité réelle | Faible (observation de pages seulement) |
| Installation sans stress | QR code et instructions d'installation | Un support réactif et clair en français est un différenciateur possible | Faible |
| Prix maîtrisés | Forfaits prépayés, plans illimités | Positionnement prix par destination ciblée (à tester, pas de promesse) | Faible |
| Réclamation / remboursement | Politiques publiées | Processus opaque/fastidieux souvent pointé dans les comparatifs tiers (non vérifié ici) | Faible |
| Revente / marge | API partenaires (Airalo, eSIM Go, eSIM Access, MegaEsim) | Intégration réelle soumise à l'ouverture d'un compte partenaire et à un dépôt prépayé | Moyenne (docs publiques) |

**Lacune de preuve majeure** : aucun entretien utilisateur, aucune waitlist, aucun test de page n'a été réalisé. Le besoin de payer un prix supérieur ou inférieur à celui d'Airalo/Saily n'est pas démontré.

## 4. Hypothèse de positionnement (à valider)

- **Pour qui** : voyageurs francophones qui préparent un séjour court et veulent une eSIM data simple à commander, en français et en euros.
- **Contre quoi** : les boutiques eSIM internationales qui imposent parfois une interface anglophone, des conversions de devise ou un choix confus.
- **Pourquoi TrekSIM** : parcours court destination → offre → email → paiement → QR/LPA, aide en français, remboursement encadré. **Différenciation de positionnement, non de technologie** : le produit repose sur un fournisseur eSIM tiers.
- **Hypothèse économique** : chaque offre porte un coût fournisseur (`unit_cost_eur_cents`) et un prix plancher (`min_sale_price_eur_cents`), le prix de vente doit rester au-dessus. Marge réelle inconnue tant que la grille de gros du fournisseur retenu n'est pas obtenue.

## 5. Opportunités différenciantes classées (MMVP)

| # | Opportunité | Impact | Coût | Risque | Preuve |
|---|---|---|---|---|---|
| 1 | Parcours français sans friction, paiement EUR, livraison QR immédiate | moyen | faible | faible | déjà implémenté/testé en démo |
| 2 | Support et suivi de commande par lien privé, sans compte obligatoire | moyen | faible | faible | déjà implémenté/testé |
| 3 | Catalogue re-synchronisable depuis un fournisseur partenaire | élevé | moyen | moyen | adaptateur Airalo codé/testé en fixtures |
| 4 | Attestation de remboursement/remédiation claire | moyen | moyen | juridique | brouillon CDV + flux admin codé |
| 5 | Ciblage destinations demandées (Europe du Sud, Japon, etc.) | inconnu | faible | faible | non validé — à tester |
| 6 | Comparateur de couverture réseau | élevé | élevé | juridique | non poursuivi pour le MVP |

## 6. Recommandation MVP

Retenir : achat invité, paiement unique, livraison QR/LPA, suivi par lien, compte optionnel, back-office admin/support, catalogue par destination.
Différer : abonnements, plans illimités, app mobile, multi-langue, avis vérifiés, programme de fidélité, portefeuille.

## 7. Validation à faible coût (non exécutée)

1. **Entretiens** avec 10 à 15 voyageurs francophones sur leur dernier achat de connectivité (aucune dépense).
2. **Page de pré-inscription** avec promesse claire et mesure du taux d'inscription (aucune vente).
3. **Test de prix** sur deux ou trois destinations sans débit : préférence déclarée entre 4,99 € et 9,90 € pour 5 Go/7 jours.
4. **Ouverture d'un compte partenaire** eSIM en sandbox/prepaid pour obtenir une grille de coûts réels — **soumise à autorisation du propriétaire** (dépense).

## 8. Limites de l'étude

- Aucune donnée d'achat, de conversion ou de marge interne des concurrents.
- Observations limitées aux pages publiques et documentations accessibles le 14–18 décembre 2026 ; les prix et fonctions changent.
- Le comparatif tiers utilisé pour Airalo est une source secondaire racontant des pages vues des États-Unis.
- Holafly : pas de prix relevé directement pendant cette session.
- Les stacks techniques internes des concurrents ne sont pas observées ; aucun degré de certitude élevé.
- Aucune recherche de marques, de mots-clés ou de SEO — hors périmètre `/saas`.

## Sources (accédées le 18 décembre 2026)

- Airalo Partners API — documentation webhooks : https://developers.partners.airalo.com/webhook-definition-1380483m0
- Comparatif Portugal (prix Airalo/Nomad/Maya/Yesim, mis à jour 14 déc. 2026) : https://uncompromised.travel/travel-intelligence/best-esim-for-portugal
- Holafly FAQ — eSIM data illimitée (3 déc. 2026) : https://esim.holafly.com/faq/about-esims/are-there-esims-with-unlimited-data
- Holafly vs Airalo (17 déc. 2026) : https://tutuesim.com/en/blog/holafly-vs-airalo-2026/
- Saily — forfaits Europe : https://saily.com/esim-europe?currency=USD
- Saily — forfaits Global : https://saily.com/esim-global
- Saily Help Center — pays et régions couverts : https://support.saily.com/hc/en-us/articles/31091827466140-What-countries-and-regions-does-Saily-cover
- Saily — conditions d'activation et plans illimités : https://support.saily.com/hc/en-us/articles/31092295169948-How-Saily-data-plans-work-total-vs-daily-data-Unlimited-plans-and-speed-limits
- eSIM Go — documentation développeur v2.5 : https://docs.esim-go.com/
- MegaEsim — programme revendeur : https://megaesim.com/esim-reseller
- eSIM Access — API partenaire : https://docs.esimaccess.com/
