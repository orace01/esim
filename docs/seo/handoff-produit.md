# Handoff produit vers /seo

> Complété le 2026-12-18 par le skill `/saas`. Contient uniquement des informations produit publiques ; aucun secret.
> Aucun audit, mot-clé, contenu ou recommandation SEO n'a été produit ici : le SEO est hors périmètre de `/saas`.

## Contexte produit

- **Nom** : TrekSIM (nom de travail, non validé ; domaine non réservé)
- **Proposition de valeur** : acheter en français et en euros une eSIM data prépayée pour une destination de voyage, payer en ligne et recevoir un QR code d'installation par un lien de suivi privé.
- **Cible et marchés / langues** : voyageurs B2C francophones ; interface française, prix en EUR ; pays d'établissement et marchés exacts à confirmer (hypothèse H-001).
- **Modèle économique** : vente à l'unité (paiement unique), marge sur coût fournisseur eSIM.
- **Stade** : **MVP développé et testé en local uniquement** — non déployé, paiement réel et fournisseur eSIM réels non configurés, catalogue de démonstration synthétique, documents juridiques en brouillon avec placeholders. **Aucune page publique n'est en ligne.**

## Routes publiques

| Route | Rôle | Priorité | Statut |
|---|---|---|---|
| `GET /` | Page d'accueil : proposition de valeur, recherche de destination, destinations populaires, comment ça marche, FAQ, CTA | haute | implémentée, non déployée |
| `GET /destinations` (`?q=`) | Liste et recherche de toutes les destinations actives | haute | implémentée, non déployée |
| `GET /esim/:slug` | Page destination : forfaits, volumes, durées, prix EUR, CTA commander | haute | implémentée, non déployée |
| `GET /contact` (`?ref=`) | Page d'aide, FAQ courte et formulaire de support | moyenne | implémentée, non déployée |
| `GET /legal/mentions-legales` | Mentions légales (brouillon avec placeholders) | basse | brouillon, noindex non posé |
| `GET /legal/cgv` | Conditions générales de vente (brouillon) | basse | brouillon |
| `GET /legal/confidentialite` | Politique de confidentialité (brouillon) | basse | brouillon |
| `GET /legal/cookies` | Politique cookies (brouillon) | basse | brouillon |
| `GET /legal/remboursement` | Remboursement et annulation (brouillon) | basse | brouillon |
| `GET /legal/usage-acceptable` | Politique d'usage acceptable (brouillon) | basse | brouillon |
| `GET /legal/dpa` | DPA B2B (brouillon, non lié dans le footer) | nulle | brouillon |
| `GET /robots.txt` | Directives : exclut `/admin`, `/compte`, `/order`, `/commande`, `/demo-paiement`, `/api/` | — | implémenté |

### Routes hors index (prévues `noindex`)
- `/commande`, `/order/:token`, `/compte`, `/compte/commandes/:id`, `/inscription`, `/connexion`, `/demo-paiement/:ref`, `/admin/*`, `/api/*`.
- `GET /order/:token` porte déjà `<meta name="robots" content="noindex, nofollow">` ; `/commande` également. Les autres pages privées ne sont pas encore toutes annotées `noindex` (à vérifier côté `/seo`).

### Points techniques utiles pour le SEO (constats, pas de recommandation)
- Rendu **SSR HTML** ; aucune donnée structurée JSON-LD ni balise canonical ni sitemap.xml n'est présente à ce jour.
- Balises `title` et `description` définies par page dans le code.
- Hiérarchie de titres : un `h1` par page ; titres de sections en `h2`/`h3`.
- Langue : attribut `lang="fr"` sur `<html>` (à vérifier dans `layout.js`).
- Le contenu (destinations, descriptions, FAQ) est stocké en base ou dans les vues ; le catalogue actuel est **de démonstration** et les notes de couverture sont explicitement indicatives.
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

## Accès et outils disponibles (sans secrets)

| Outil | Disponible ? | Note |
|---|---|---|
| Search Console | non | Aucun domaine ni propriété |
| Analytics | non | Aucun outil installé ; aucun traceur |
| Logs serveur | partiellement | Journaux JSON de l'application en local uniquement (`src/lib/logger.js`) ; aucun accès hébergé |
| CMS | non | Contenu géré en base SQLite et dans les vues du code |
| Hébergement | non | Application non déployée ; aucun hébergeur ni domaine |
| Dépôt Git | non | Dossier non versionné à ce jour |

## Limites

- Aucun travail SEO n'a été réalisé dans `/saas` (pas d'audit, pas de recherche de mots-clés, pas de contenu, pas de maillage, pas de suivi).
- Toute action externe (publication, indexabilité, Search Console, analytics) reste soumise à autorisation explicite du propriétaire.
- Le produit n'est pas prêt pour une mise en ligne : voir `docs/saas/checklist-readiness.md` et `docs/saas/registre-risques.md`.
