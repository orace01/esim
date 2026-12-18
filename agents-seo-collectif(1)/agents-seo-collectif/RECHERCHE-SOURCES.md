# Sources documentaires vérifiées pour la collection SEO

**Consultation : 17 décembre 2026.** Les sources Google et web.dev ont été ouvertes avec fetch et leur contenu consulté. Les articles Ahrefs sont des sources pratiques secondaires; toute recommandation normative ou éligibilité de fonctionnalité Google doit être confirmée dans la documentation primaire actuelle. Les consignes et seuils peuvent évoluer : les agents doivent rouvrir les pages canoniques au début d'une mission lorsqu'une décision dépend d'une politique, d'un quota ou d'une fonctionnalité.

## Principes transversaux vérifiés

- Google explique que découvrir, crawler, rendre, indexer et classer sont des étapes distinctes. L’inspection ou la soumission d’une URL n’oblige pas Google à l’indexer.
- Un sitemap aide à découvrir les pages mais ne garantit ni crawl ni indexation. Les liens internes crawlables restent essentiels, et un site de petite taille entièrement lié peut parfois s’en passer.
- `robots.txt` contrôle surtout l’accès au crawl; il ne sécurise pas un contenu et ne garantit pas l’exclusion d’une URL des résultats. Pour exclure une page, appliquer un mécanisme adapté comme `noindex` tout en permettant à Google de lire la directive.
- Pour les canonicals, les redirections permanentes et `rel=canonical` sont des signaux forts, le sitemap un signal plus faible. Les signaux doivent converger.
- Les Core Web Vitals actuellement documentés sont LCP ≤ 2,5 s, INP ≤ 200 ms et CLS ≤ 0,1 au 75e percentile des visites terrain. L’agent technique conserve toute cible interne plus stricte comme objectif du projet, non comme seuil officiel.
- Les fonctions d’IA générative de Google s’appuient sur des systèmes de recherche et qualité existants. Google recommande contenu original, utile et non générique, structure technique claire, crawlabilité et exactitude; il ne promet pas que l’éligibilité implique inclusion ou citation. « GEO » n’est pas une voie séparée permettant de contourner les fondamentaux.
- Le balisage structuré doit décrire fidèlement le contenu visible et ne garantit pas de résultat enrichi. La documentation Google régit les fonctionnalités Search; Schema.org est le vocabulaire plus large.
- Les données de Search Console (clics, impressions, CTR, position) sont spécifiques à la recherche Google; les requêtes rares peuvent ne pas être affichées et les résultats varient par heure, lieu, appareil et historique. La position moyenne n’est pas une position fixe garantie.
- Le test SEO doit éviter le cloaking; Google recommande dans les tests à URL alternatives un canonical vers l’original, une redirection 302 si redirection de test, puis la suppression rapide du dispositif à la fin.
- Le classement local s’appuie principalement sur pertinence, distance et proéminence. Google n’offre pas de moyen de payer ou demander une meilleure position. Un profil Business n’est pas admissible pour une entreprise exclusivement en ligne.
- Les avis Maps doivent refléter une expérience authentique. Les incitations, demandes sélectives d’avis positifs, filtrage des mécontents et contenus factices sont interdits.
- Google précise que son outil de désaveu n’est utile que pour une minorité de sites, surtout en présence d’un volume important de liens artificiels associé à une action manuelle ou à un risque d’action manuelle. Ne jamais automatiser un désaveu.
- L’Indexing API Google est limitée aux pages `JobPosting` et `BroadcastEvent` dans `VideoObject`; ne pas la proposer pour des pages commerciales générales. Search Console, sitemaps et demandes de recrawl suivent leurs propres règles et limites.

## Sources primaires et ouvertes

### Technique, crawl et indexation

1. Google Search Central — bases SEO JavaScript : https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
   *Ouverte; pipeline crawl/rendu/indexation, statut HTTP, liens `a href`, HTML initial vs rendu, `noindex`, soft-404 SPA, canonicals et cache.*
2. Google Search Central — introduction à robots.txt : https://developers.google.com/search/docs/crawling-indexing/robots/intro
   *Ouverte; robots.txt gère le crawl, ne garantit pas qu’une URL soit retirée de l’index et n’est pas un dispositif de sécurité.*
3. Google Search Central — sitemaps : https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
   *Ouverte; outil de découverte, sans garantie d’exploration ou d’indexation; intérêt selon la taille et la qualité du maillage.*
4. Google Search Central — canonicals et méthodes de canonicalisation : https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
   *Ouverte; signaux hiérarchisés redirections > `rel=canonical` > inclusion sitemap; converger, éviter robots/noindex à la place du canonical.*
5. Google Search Central — Core Web Vitals dans Search : https://developers.google.com/search/docs/appearance/core-web-vitals
   *Ouverte; LCP 2,5 s, INP 200 ms, CLS 0,1; mesurer dans Search Console et outils terrain.*
6. web.dev — Web Vitals : https://web.dev/articles/vitals
   *Ouverte; les trois seuils au 75e percentile, segments mobile/ordinateur; différencier RUM/CrUX et labo; envisager une surveillance RUM.*
7. Google Search Central — Indexing API, usage : https://developers.google.com/search/apis/indexing-api/v3/using-api
   *Ouverte; seuls `JobPosting` et `BroadcastEvent` dans un `VideoObject` sont éligibles.*
8. Google Search Central — demander un recrawl : https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl
9. Google Search Central — liste et vérification des crawlers : https://developers.google.com/crawling/docs/crawlers-fetchers/verifying-googlebot
10. Google Search Central — gérer le crawl des URLs à facettes : https://developers.google.com/search/docs/crawling-indexing/crawling-managing-faceted-navigation

### Demande, mots-clés et intention

11. Google Search Console — rapport sur les performances : https://support.google.com/webmasters/answer/7576553?hl=fr
    *Ouvert; segments par requêtes/pages/pays/appareils, confidentialité des requêtes rares, limites d’interprétation des positions et prudence sur les changements concomitants.*
12. Google Search Console — définitions clic/impression/CTR/position : https://support.google.com/webmasters/answer/7042828?hl=fr
    *Ouvert; métriques liées aux éléments Search et attribution aux URL canoniques; position moyenne agrégée.*
13. Ahrefs — recherche de mots-clés : https://ahrefs.com/blog/keyword-research/
    *Ouvert; partir du vocabulaire client, combiner termes semences, GSC, concurrents pertinents et conversations réelles; métriques propriétaire à étiqueter comme estimations.*
14. Ahrefs — intention des mots-clés : https://ahrefs.com/blog/keyword-intent/
    *Ouvert; traiter l’intention comme filtre d’adéquation à l’offre avant volume, distinguer local/branded et accepter les intentions mixtes.*

### Contenu, on-page et GEO

15. Google Search Central — contenus utiles, fiables et people-first : https://developers.google.com/search/docs/fundamentals/creating-helpful-content?hl=fr
16. Google Search Central — optimisation pour les fonctions IA génératives : https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
    *Ouvert; SEO reste pertinent; originalité, non-commodity, exactitude et lisibilité; éviter la création massive de variantes de requêtes; aucune garantie d’affichage.*
17. Google Search Central — IA générative et contenu : https://developers.google.com/search/docs/fundamentals/using-gen-ai-content
18. Google Search Central — introduction aux données structurées : https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data?hl=fr
    *Ouvert; le balisage décrit le contenu; se fier à la documentation Google pour Search plutôt qu’à Schema.org seul; JSON-LD recommandé en général.*
19. Google Search Central — directives générales données structurées : https://developers.google.com/search/docs/appearance/structured-data/sd-policies
    *Ouvert; les données doivent être visibles, exactes, actuelles et pertinentes; erreurs peuvent retirer l’éligibilité à un rich result sans nécessairement changer le ranking web; aucun affichage garanti.*
20. Google — Search Quality Rater Guidelines : https://static.googleusercontent.com/media/guidelines.raterhub.com/en//searchqualityevaluatorguidelines.pdf
21. Schema.org — documentation développeur : https://schema.org/docs/developers.html

### Architecture et liens internes

22. Google Search Central — bonnes pratiques de liens explorables : https://developers.google.com/search/docs/crawling-indexing/links-crawlable
    *Ouvert; éléments HTML `<a>` avec `href`, ancres descriptives et liens internes pour découvrir et contextualiser les pages.*
23. Google Search Central — structure des sites e-commerce : https://developers.google.com/search/docs/specialty/ecommerce/help-google-understand-your-ecommerce-site-structure
24. Ahrefs — liens internes SEO : https://ahrefs.com/blog/internal-links-for-seo/
25. Yoast — maillage interne : https://yoast.com/internal-linking-for-seo-why-and-how/
26. Search Engine Land — guide du maillage interne : https://searchengineland.com/guide/internal-linking

### Autorité, off-page et politiques

27. Google Search Central — politiques anti-spam : https://developers.google.com/search/docs/essentials/spam-policies
    *Ouverte; définit notamment le spam de liens, la manipulation, l’abus de contenu à grande échelle, le bourrage, les doorway pages et le cloaking; liens rémunérés acceptables à condition de qualification `rel=sponsored` ou `nofollow`.*
28. Google Search Central — qualifier les liens sortants : https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links
29. Google Search Console — désavouer des liens : https://support.google.com/webmasters/answer/2648487?hl=fr
    *Ouvert; outil avancé non nécessaire pour la majorité des sites; tenter d’abord la suppression; seuil d’usage : volume substantiel de liens artificiels et action manuelle ou risque associé.*
30. Ahrefs — link building : https://ahrefs.com/fr/seo/link-building
31. Ahrefs — comment obtenir des backlinks : https://ahrefs.com/blog/how-to-get-backlinks/
32. Ahrefs — stratégies de link building : https://ahrefs.com/blog/link-building-strategies/
33. Ahrefs — méthodes white-hat : https://ahrefs.com/blog/white-hat-link-building-techniques/

### SEO local

34. Google Business Profile — améliorer le classement local : https://support.google.com/business/answer/7091?hl=fr
    *Ouvert; facteurs principaux pertinence, distance, proéminence; profil complet et exact; avis et réponses peuvent aider à se démarquer; aucun moyen payant ou sur demande pour améliorer la position.*
35. Google Business Profile — représentation d’une entreprise : https://support.google.com/business/answer/3038177?hl=fr
    *Ouvert; informations exactes, représentation telle que connue dans la réalité, catégories minimales nécessaires, une fiche par établissement.*
36. Google Business Profile — éligibilité : https://support.google.com/business/answer/13763036?hl=fr
    *Ouvert; contact direct avec les clients aux heures d’ouverture; les entreprises uniquement en ligne et les générateurs de leads sont exclus.*
37. Google Maps — contenu interdit et règles d’avis : https://support.google.com/contributionpolicy/answer/7400114?hl=fr
    *Ouvert; expériences réelles seulement; pas d’avis achetés, d’incitations, de filtrage sélectif ni de demande de mots précis.*

### Mesure et amélioration permanente

38. Google — associer données Search Console et Analytics : https://developers.google.com/search/docs/monitor-debug/google-analytics-search-console
    *Ouvert; GSC aide à la mesure de la visibilité, GA4 relie plus utilement trafic organique aux événements et conversions; définitions et périmètres diffèrent.*
39. Google Analytics 4 — rapport Acquisition de trafic : https://support.google.com/analytics/answer/12923437?hl=fr
    *Ouvert; dimensions source/support/session et sessions, engagement, événements clés, revenus dépendent de l’instrumentation.*
40. Google Search Central — tests A/B : https://developers.google.com/search/docs/crawling-indexing/website-testing
    *Ouvert; éviter cloaking, préférer canonical original pour URL alternatives, 302 pour redirections temporaires et retirer le dispositif après l’expérience.*
41. Ahrefs — content decay : https://ahrefs.com/blog/content-decay/
42. SEO Hacker — diagnostiquer le déclin de contenu : https://seo-hacker.com/how-to-fix-content-decay/

## Leçons du PDF NumeroVirtuelSMS à généraliser

Les observations suivantes ont été extraites des sections techniques et SEO du PDF fourni (notamment pp. 40–48, 83–98, 118–143 et 148–161). Elles alimentent les prompts génériques; les chemins, fournisseurs, noms, nombres et configurations du projet source ne sont pas des valeurs par défaut.

- Avant audit, lire les décisions, le journal d’exécution, mappings de mots-clés, briefs, prompts maîtres, inventaires de routes/données et changements déjà exécutés; éviter de refaire le travail.
- Examiner les pages comme reçues par un robot et par un navigateur, surtout les gabarits programmatiques, la génération de metadata, les variantes langues/pays, les données vivantes comme prix/disponibilité et les liens vers les pages transactionnelles.
- Générer les pages par vagues depuis des données de catalogue réelles et seulement pour les combinaisons réellement servies. Chaque page doit apporter des informations distinctes et exactes; mettre en pause, déindexer ou conserver une page indisponible selon l’utilité réelle, sans réponse universelle « jamais 404 ».
- Synchroniser texte visible, metadata, Open Graph, JSON-LD, sitemap et valeur métier; les prix/devises variables par visiteur peuvent contaminer les snippets, le cache et le balisage. Choisir des valeurs stables et représentatives sans cloaking ni information fausse.
- Maintenir par URL un état de changement, dernière modification réelle, soumission/inspection et erreurs; les traitements planifiés doivent être idempotents, sécurisés, limités, reprenables, journalisés et vérifiés, avec secrets uniquement côté serveur.
- Ne pas confondre soumission avec indexation. Les APIs disponibles, éligibilités et quotas sont à valider dans la doc officielle. IndexNow n’est pas une API Google.
- Tester sitemaps segmentés par types d’URL, `lastmod` basé sur changement réel, variantes linguistiques `hreflang` réciproques/canonicals propres, et sortie de sitemap des pages privées ou non indexables.
- Audit du maillage comme graphe réel : catégories et pages de service accessibles par liens HTML, hubs, breadcrumbs visibles, liens vers pages parentes et voisines, pas uniquement par JavaScript, contrôles sur destinations canoniques.
- Contrôler aussi les éléments souvent oubliés : images sociales par gabarit, favicons, qualité des erreurs et termes parasites/données vides, métadonnées dans la langue correcte, pages de conversion, exclusions de routes transactionnelles.
- Vérifier les pages à échelle réelle : sitemap, exemples par type de schéma, échantillons de pages, tests unitaires/intégration/SEO, builds locaux, diff Git et tests de non-régression sur logique métier et présentation.
- Construire une checklist avant/après publication : statut, title/H1, metadata, canonical, robots, schema, liens, contenu qui ne passe pas de données de qualité, rendu, performance et indexabilité attendue.
- Éviter tout scraping déraisonnable des SERP, pages satellites, faux avis, citations/concurrents inventés, cloaking, contenus qui ne passent pas le contrôle qualité et changements d’URL indexées sans migration.

## Source primaire du projet

PDF utilisateur : `/home/ubuntu/upload/numerovirtuelsms.com—Dossiercompletduprojet-1.pdf`. C’est une source de méthodes et de prompts propres au cas; les éléments spécifiques à ce SaaS doivent être adaptés, jamais copiés comme règles universelles.


### Claude Code — mémoire, skills et automatisation

Les agents SEO sont utilisables comme subagents Claude Code et le workflow `/seo` comme skill projet. Ces fonctionnalités sont distinctes d’un apprentissage du modèle. Pour capitaliser entre sessions, le projet doit écrire une mémoire/versioning durable. La mémoire automatique de Claude Code et son comportement peuvent dépendre du type de session; vérifier la documentation de la version installée.

- Skills : https://docs.anthropic.com/en/docs/claude-code/skills
- Sous-agents : https://docs.anthropic.com/en/docs/claude-code/sub-agents
- Mémoire de projet : https://docs.anthropic.com/en/docs/claude-code/memory
- Scheduled Tasks : https://docs.anthropic.com/en/docs/claude-code/routines — la documentation actuelle décrit les cadences récurrentes, les tâches cloud, l’utilisation du compte et les expressions cron personnalisées. Une cadence bimensuelle peut être représentée par `0 */2 * * *` en UTC pour une expression cinq champs, à valider dans le sélecteur effectif.
- Exécution headless/CI : https://docs.anthropic.com/en/docs/claude-code/headless
- Claude Code GitHub Actions : https://docs.anthropic.com/en/docs/claude-code/github-actions

Une tâche programmée doit avoir prompt autonome, accès minimal, limites de réseau, secret géré par l’environnement, fenêtre d’exécution, volume borné, procédure d’arrêt et contrôle d’usage. Les tâches programmées peuvent agir avec l’identité GitHub/connecteurs du propriétaire. Ici, le modèle prévu est lecture seule, et toute évolution durable de mémoire passe par une revue humaine.
