# Handoff produit vers /seo

> Complété le 2026-12-18 par le skill `/saas`. Contient uniquement des informations produit publiques ; aucun secret.
> Aucun audit, mot-clé, contenu ou recommandation SEO n'a été produit ici : le SEO est hors périmètre de `/saas`.
>
> **Mise à jour factuelle du 2026-12-19 par le rôle coordinateur-seo** (audit `/seo`, état initial en lecture seule) : le site est désormais déployé en réel sur l'URL temporaire `https://treksim.treksim.workers.dev` (domaine définitif toujours non choisi), catalogue EchoRoam réel synchronisé (342 destinations constatées en ligne le 2026-12-19), paiement MePAYE production configuré avec webhook vérifié, wallet EchoRoam à 0 USD (aucune commande réelle à passer). Les affirmations du 2026-12-18 devenues fausses sont corrigées ci-dessous avec une mention datée ; l'historique des décisions produit est conservé et complété. Rapport : `docs/seo/audit/2026-12-19-etat-initial.md` ; backlog : `docs/seo/audit/2026-12-19-backlog.md`. Aucun secret dans cette mise à jour.

## Contexte produit

- **Nom** : TrekSIM (nom de travail, non validé ; domaine définitif non réservé/choisi — périmètre temporaire `treksim.treksim.workers.dev` depuis le déploiement, vérifié le 2026-12-19)
- **Proposition de valeur** : acheter en français et en euros une eSIM data prépayée pour une destination de voyage, payer en ligne et recevoir un QR code d'installation par un lien de suivi privé.
- **Cible et marchés / langues** : voyageurs B2C francophones ; interface française, prix en EUR ; pays d'établissement et marchés exacts à confirmer (hypothèse H-001).
- **Modèle économique** : vente à l'unité (paiement unique), marge sur coût fournisseur eSIM.
- **Stade** : **déployé en réel en temporaire** sur Cloudflare Workers + Durable Object (`https://treksim.treksim.workers.dev`), catalogue EchoRoam réel synchronisé, paiement MePAYE production configuré (webhook vérifié), wallet EchoRoam à 0 USD — inscription/connexion et back-office admin fonctionnels (contexte propriétaire 2026-12-19). Documents juridiques **toujours en brouillon avec placeholders**. *[Corrigé le 2026-12-19 : remplace « MVP local uniquement, aucune page publique en ligne » du 2026-12-18.]*

## Routes publiques

| Route | Rôle | Priorité | Statut |
|---|---|---|---|
| `GET /` | Page d'accueil : proposition de valeur, recherche de destination, destinations populaires, comment ça marche, FAQ, CTA | haute | en ligne (temporaire workers.dev, vérifié 2026-12-19) |
| `GET /destinations` (`?q=`) | Liste et recherche de toutes les destinations actives | haute | en ligne (temporaire workers.dev, vérifié 2026-12-19) |
| `GET /esim/:slug` | Page destination : forfaits, volumes, durées, prix EUR, CTA commander | haute | en ligne (temporaire workers.dev, vérifié 2026-12-19) |
| `GET /contact` (`?ref=`) | Page d'aide, FAQ courte et formulaire de support | moyenne | en ligne (temporaire workers.dev, vérifié 2026-12-19) |
| `GET /legal/mentions-legales` | Mentions légales (brouillon avec placeholders) | basse | brouillon, noindex non posé |
| `GET /legal/cgv` | Conditions générales de vente (brouillon) | basse | brouillon |
| `GET /legal/confidentialite` | Politique de confidentialité (brouillon) | basse | brouillon |
| `GET /legal/cookies` | Politique cookies (brouillon) | basse | brouillon |
| `GET /legal/remboursement` | Politique de remboursement (brouillon) | basse | brouillon |
| `GET /legal/usage-acceptable` | Politique d'usage acceptable (brouillon) | basse | brouillon |
| `GET /legal/dpa` | DPA B2B (brouillon, non lié dans le footer) | nulle | brouillon |
| `GET /robots.txt` | Directives : exclut `/admin`, `/compte`, `/order`, `/commande`, `/demo-paiement`, `/api/` | — | implémenté |

### Routes hors index (prévues `noindex`)
- `/commande`, `/order/:token`, `/compte`, `/compte/commandes/:id`, `/inscription`, `/connexion`, `/demo-paiement/:ref`, `/admin/*`, `/api/*`.
- `GET /order/:token` porte déjà `<meta name="robots" content="noindex, nofollow">` ; `/commande` également. Les autres pages privées ne sont pas encore toutes annotées `noindex` (à vérifier côté `/seo`). *[Vérifié le 2026-12-19 : les pages privées échantillonnées en réel portent toutes `noindex, nofollow` (`/connexion`, `/inscription`, `/commande`, erreurs 404) et `/compte`/`/admin/*` répondent 303 vers la connexion ; les pages légales `/legal/*`, elles, restent indexables sans `noindex` — voir le rapport d'audit, constats SEO-COORD-02.]*

### Points techniques utiles pour le SEO (constats, pas de recommandation)
- Rendu **SSR HTML** ; aucune donnée structurée JSON-LD ni balise canonical ni sitemap.xml n'est présente à ce jour. *[Revérifié le 2026-12-19 : toujours vrai — `/sitemap.xml` répond 404, aucune canonical ni JSON-LD sur les pages échantillonnées.]*
- Balises `title` et `description` définies par page dans le code.
- Hiérarchie de titres : un `h1` par page ; titres de sections en `h2`/`h3`.
- Langue : attribut `lang="fr"` sur `<html>` (vérifié le 2026-12-19 dans `layout.js` et dans le HTML réel).
- Le contenu (destinations, descriptions, FAQ) est stocké en base ou dans les vues ; le catalogue actuel est **de démonstration** et les notes de couverture sont explicitement indicatives. *[Corrigé le 2026-12-19 : catalogue **réel** synchronisé EchoRoam — 342 destinations constatées en ligne via `/destinations` (les « 8 597 offres » du contexte propriétaire n'ont pas été recountées par la mission SEO) ; prix en EUR. Les notes de couverture restent indicatives.]*
- Les textes juridiques contiennent des placeholders `[[À CONFIRMER : …]]` visibles : ne pas les considérer comme du contenu publiable.

## Décisions produit affectant le contenu public

| Date | Décision | Effet |
|---|---|---|
| 2026-12-18 | D-001 : cible B2C francophone, EUR | Contenu public en français ; pas de version multilingue prévue au MVP |
| 2026-12-18 | D-004 : paiement réel non configuré, démo `fixture` en dev | Aucun contenu public de confiance (paiements) ne doit être publié comme actif |
| 2026-12-18 | D-005 : fournisseur eSIM réel non activé | Catalogue de démonstration synthétique ; prix et couvertures non contractuels |
| 2026-12-18 | D-009 : documents juridiques brouillons avec placeholders | Pages légales non finales, à ne pas indexer comme contenu définitif |
| 2026-12-18 | D-010 : SEO hors périmètre `/saas` | Aucune action SEO engagée ; ce document est le seul livrable de passation |
| 2026-12-18 | Absence de preuve sociale (avis, logos, chiffres) | Zones de preuve laissées vides ; ne rien inventer |
| 2026-12-19 | Déploiement réel en temporaire sur `https://treksim.treksim.workers.dev` (Cloudflare Workers + Durable Object) ; domaine définitif non encore choisi | Périmètre SEO actif = URL temporaire ; tout ce qui dépend du domaine définitif est différé (voir `docs/seo/audit/2026-12-19-etat-initial.md` §5) |
| 2026-12-19 | Catalogue EchoRoam réel synchronisé ; paiement MePAYE production configuré, webhook vérifié ; wallet EchoRoam à 0 USD | Aucune commande réelle à passer dans le cadre SEO ; catalogue et prix publics réels (EUR) |
| 2026-12-19 | D-004 et D-005 ci-dessus **remplacées** sur le fait (paiement/fournisseur désormais réels en production temporaire) | L'historique D-004/D-005 reste une trace du 2026-12-18, à ne plus citer comme état actuel |
| 2026-12-19 | Audit `/seo` lancé : état initial lecture seule (rôle coordinateur-seo exécuté via le fichier de définition), puis backlog priorisé | Rapports dans `docs/seo/audit/` ; agents spécialistes à exécuter séquentiellement, technique d'abord |

## Accès et outils disponibles (sans secrets)

| Outil | Disponible ? | Note |
|---|---|---|
| Search Console | non | Aucun domaine définitif ni propriété ; non consultée le 2026-12-19 |
| Analytics | non | Aucun outil installé ; aucun traceur constaté dans le code ni le HTML réel le 2026-12-19 |
| Logs serveur | partiellement | Journaux JSON de l'application (`src/lib/logger.js`) ; logs hébergés Cloudflare **non consultés** par la mission SEO du 2026-12-19 |
| CMS | non | Contenu géré en base (Durable Object en production temporaire) et dans les vues du code |
| Hébergement | partiellement | Cloudflare Workers + Durable Object sur `treksim.treksim.workers.dev` (temporaire) ; dashboard hébergeur non consulté par la mission SEO ; domaine définitif absent |
| Dépôt Git | non vérifié par la mission SEO | À confirmer par le propriétaire (inchangé) |

## Limites

- Aucun travail SEO n'a été réalisé dans `/saas` (pas d'audit, pas de recherche de mots-clés, pas de contenu, pas de maillage, pas de suivi). *[Complété le 2026-12-19 : l'audit `/seo` (hors `/saas`) a démarré — état initial et backlog dans `docs/seo/audit/` ; aucun code ni service externe n'a été modifié par cette étape.]*
- Toute action externe (publication, indexabilité, Search Console, analytics) reste soumise à autorisation explicite du propriétaire.
- Le produit n'est pas prêt pour une mise en ligne : voir `docs/saas/checklist-readiness.md` et `docs/saas/registre-risques.md`. *[Précisé le 2026-12-19 : le site est en ligne sur l'URL temporaire workers.dev ; la mise en ligne sur le domaine définitif, la finalisation juridique (placeholders toujours présents) et la recharge du wallet EchoRoam restent des préalables au lancement]*
