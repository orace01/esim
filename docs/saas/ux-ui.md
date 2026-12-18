# UX/UI — TrekSIM (MVP)

> Spécification et état implémenté au 2026-12-18. Inspirations publiques consultées (dont yesim.app/fr) : aucun logo, texte, visuel ni actif tiers repris.
> Les captures E2E de contrôle sont générées hors dépôt par `tests/e2e.py` (option `E2E_SCREENSHOTS=1`) et ne sont pas versionnées.

## 1. Positionnement et intention visuelle

- **Ton** : outil de voyage fiable, lisible, sans surcharge promotionnelle ; français, EUR.
- **Inspiration visuelle** (consultée le 2026-12-18, sans reprise de logo, de marque, de textes ni d'actifs) : la page publique `https://yesim.app/fr/` — fond hors-blanc chaud, en-tête translucide à pilules, hero en dégradé pastel avec grand titre centré et recherche en pilule, grandes feuilles blanches arrondies, cartes aérées, boutons et onglets en pilules, pied de page sombre.
- **Palette** (variables CSS `public/styles.css`) :
  - fond `#f6f5f4`, surfaces `#ffffff` / `#faf8f5`, encre `#0b0b0e`, texte secondaire `#746a60`, taupe `#90806f`, lignes `#e7e2dc`, surface douce `#f0ece7` ;
  - marque orange `#ff6a2b` / sombre `#d94e12` / clair `#fff1e8` ;
  - accent `#ff6a2b` (icônes, accents) ; succès `#146c43` ; danger `#b42318` ; information `#eef3fb` ; avertissement `#fff4e0`.
  - Les actions principales utilisent l'encre `#0b0b0e` sur fond blanc (contraste élevé) ; l'orange est réservé aux accents graphiques.
- **Typographie** : pile `"Inter", "Helvetica Neue", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif` (Inter non chargée depuis un CDN : repli système local, aucune requête tierce), titres `clamp()` responsives à interlettrage serré, interlignage 1.55.
- **Composants** : grandes feuilles blanches arrondies (20–28 px) sur fond chaud, cartes de destination 20 px avec flèche ronde, hero en dégradé pêche/lavande, recherche en pilule avec suggestions de destinations, badges et boutons en pilules, tableaux scrollables, formulaires étiquetés, encarts d'alerte. Le bandeau de démonstration et les mentions de brouillon juridique restent visibles.
- **Recherche « Où allez-vous ? »** : champ pilule dans le hero, suggestions instantanées sous le champ (nom, code pays, région, prix d'entrée, nombre d'offres), navigation clavier (`↑`/`↓`, `Entrée`, `Échap`), fermeture au clic extérieur ; recherche insensible aux accents et disponible sur nom français, nom anglais, slug, code pays ou région ; repli sur `/destinations?q=` si aucune suggestion n'est retenue.
- **Catalogue et filtres** : 196 destinations de démonstration (pays et territoires, couverture alignée sur la liste publique de yesim.app/fr au 2026-12-18 ; offres et prix synthétiques) dont 12 populaires ; 8 régions (Europe 50, Asie 32, Afrique 41, Moyen-Orient 12, Amérique du Nord 12, Amérique du Sud 13, Caraïbes 27, Océanie 9). L'accueil présente les destinations populaires et des puces de région ; `/destinations` propose recherche, puces de région avec compteurs, tri (populaires, A→Z, prix croissant) et réinitialisation. Les produits « Mondiaux » et « Villes » de la référence ne sont pas repris (pas d'offres correspondantes).

## 2. Carte des routes et pages

### Public (indexable)
| Route | Page | Rôle |
|---|---|---|
| `GET /` | Accueil | Proposition de valeur, hero, recherche de destination avec suggestions, destinations populaires, comment ça marche, FAQ, bandeau CTA |
| `GET /destinations` | Liste des destinations | Recherche `?q=` (nom FR/EN, slug, code pays, région, insensible aux accents), filtre `?region=`, tri `?tri=az|prix` et compteurs par région |
| `GET /esim/:slug` | Destination et offres | Forfaits de la destination, prix, CTA commander |
| `GET /contact` | Aide / contact | FAQ courte + formulaire de support (pré-remplissage `?ref=`) |
| `GET /legal/:slug` | Document juridique | 6 documents rendus depuis Markdown (mentions légales, CGV, confidentialité, cookies, remboursement, usage acceptable) |
| `GET /robots.txt` | Directives robots | Exclut `/admin`, `/compte`, `/order`, `/commande`, `/demo-paiement`, `/api/` |

> `/legal/dpa` est défini dans le routeur (`LEGAL_DOCS`) mais n'est pas lié depuis le footer ; document B2B destiné à validation.

### Parcours d'achat (noindex)
| Route | Page | Rôle |
|---|---|---|
| `GET /commande?offre=SKU` | Checkout | Récapitulatif offre, e-mail, case CGV obligatoire, création de commande |
| `POST /commande` | Traitement | Valide, crée la commande au **prix serveur**, redirige vers le paiement |
| `GET/POST /demo-paiement/:ref` | Paiement de démonstration | **Développement uniquement** (`fixture`) ; confirmer ou annuler |
| `GET /order/:token` | Suivi et livraison | Statut, paiement, QR code + LPA + instructions si `provisioned` |

### Compte (noindex)
| Route | Page | Rôle |
|---|---|---|
| `GET/POST /inscription` | Création de compte | E-mail + mot de passe (10–128 caractères), CGV |
| `GET/POST /connexion` | Connexion | Redirection interne sûre (`next`) |
| `POST /deconnexion` | Déconnexion | Détruit la session |
| `GET /compte` | Espace client | Liste de ses commandes, accès au détail |
| `GET /compte/commandes/:id` | Détail commande | Livraison QR/LPA si provisionnée |

### Back-office
Voir `docs/saas/back-office.md` (`/admin`, `/admin/commandes`, `/admin/catalogue`, `/admin/utilisateurs`, `/admin/support`, `/admin/audit`).

### Technique
`GET /healthz`, `GET /api/orders/:id/status`, `POST /api/webhooks/stripe`.

## 3. Étapes du parcours principal

1. **Découvrir** : accueil ou `/destinations` → destination.
2. **Choisir** : `/esim/:slug` liste les forfaits avec volume, durée, prix EUR.
3. **Commander** : `/commande?offre=…` ; e-mail + case CGV ; création de la commande.
4. **Payer** : fournisseur de paiement (démo en local, Stripe Checkout en prod cible).
5. **Recevoir** : `/order/:token` ; le QR/LPA n'apparaît que lorsque la commande est `provisioned`.
6. **Suivre / Aide** : lien vers `/contact?ref=…` ; le compte optionnel retrouve les commandes.

## 4. États, messages et erreurs

| État | Rendu |
|---|---|
| Offre indisponible | Page d'erreur 404 « Offre introuvable » + retour catalogue |
| Paiement annulé | Retour destination ou checkout avec message « Paiement interrompu. Aucune somme n’a été débitée. » |
| Paiement en attente | Page commande : statut `pending_payment` |
| Paiement échoué / commande annulée | Statut explicite, aucune livraison |
| Paiement confirmé, provisioning en cours | Statut `paid`/`provisioning`, message d'attente |
| Provisioning réussi | QR code, LPA, ICCID, instructions copiables |
| Provisioning échoué | Statut `provision_failed`, message d'excuse + renvoi vers le support avec référence |
| Lien de suivi invalide | Page 404 « Commande introuvable » |
| Formulaire invalide | Messages ciblés (e-mail invalide, CGV non acceptée, mots de passe) |
| Accès admin sans droit | 403 ou redirection connexion avec `next` |

Le JS client (`public/app.js`) gère uniquement : suggestions de la recherche « Où allez-vous ? » (combobox clavier/souris), confirmation explicite du remboursement par saisie de la référence de commande, copie du LPA/QR, menu mobile, masquage/affichage d'accessoires.

## 5. Responsive et accessibilité

- Mise en page max 1120 px, grilles `hero`, `checkout`, `admin` repliées sur une colonne sous ~900 px ; la page commande utilise un conteneur large pour que le bloc QR/LPA et le détail restent lisibles sur mobile.
- Cibles tactiles ≥ 44 px pour les actions principales ; menus repliables sur mobile.
- Sémantique : en-tête/pied de page `<header>/<nav>/<main>/<footer>`, titres hiérarchisés, étiquettes `<label for>` sur les champs, `aria-current`/`aria-label` sur la navigation, `role="alert"` pour les messages d'erreur pertinents ; recherche « Où allez-vous ? » en `role="combobox"` avec `aria-controls`, `aria-expanded`, `aria-activedescendant` et options `role="option"`.
- Focus clavier visible via styles d'anneau ; pas de piège de focus ; lien d'évitement non implémenté (à ajouter).
- Contrastes : palette foncée sur clair ; à revérifier avec un outil d'audit (non mesuré ici).
- **Non vérifié** : audit lecteur d'écran, zoom 200 %, `prefers-reduced-motion`. Aucun score Lighthouse/Axe n'a été mesuré.

## 6. Microcopy et confiance

- Aucune preuve sociale inventée : pas de faux avis, pas de faux compteurs.
- Prix affichés en euros avec la mention TTC (régime TVA à confirmer).
- Note de couverture catalogue : « Couverture et réseaux locaux indicatifs — à vérifier avec le fournisseur avant la mise en vente réelle. »
- Mentions « démonstration » sur le catalogue et le paiement de démo ; les documents juridiques affichent leurs placeholders `[[À CONFIRMER : …]]` tant qu'ils ne sont pas validés.
- Textes d'aide honnêtes en cas d'échec de livraison, sans promesse de délai non tenue.

## 7. Contenus à ne pas publier en l'état

- Les 7 documents juridiques sont des **brouillons** avec placeholders.
- Les destinations et offres par défaut sont **synthétiques** (`is_demo=1`) et doivent être remplacées par un catalogue fournisseur réel avant ouverture au public.
- Les mentions d'acceptation des CGV pointent vers `/legal/cgv` (version `TERMS_VERSION = 2026-12-18`), qui doit être validée par un professionnel du droit.
