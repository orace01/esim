# Instructions pour Claude Code — créer le skill projet `/saas`

## Objectif et résultat attendu

Tu dois créer dans le dépôt courant un skill de projet Claude Code nommé `/saas`. Ce skill accompagnera la transformation d’une idée en produit numérique réellement lançable : compréhension du besoin, étude des utilisateurs et du marché, analyse de solutions comparables, stratégie produit, identité visuelle, architecture, développement complet, back-office, sécurité, tests, intégrations, déploiement et préparation au lancement.

Le propriétaire doit pouvoir démarrer le parcours en lançant `/saas`, fournir une seule fois les informations importantes dans un questionnaire initial exhaustif, puis laisser le skill avancer de façon proactive sans questions de routine. Le skill doit expliciter ses hypothèses, enregistrer les décisions, choisir des valeurs par défaut raisonnables lorsque l’information manque et poursuivre tous les travaux indépendants. Cette préférence ne vaut jamais autorisation implicite de dépenser de l’argent, d’effectuer un paiement réel, d’accéder à un compte, de modifier une production, de publier un domaine, de supprimer des données ou d’accepter une action externe à fort impact. Ces opérations restent soumises aux autorisations et confirmations nécessaires.

Le livrable à créer est un skill Claude Code de dépôt, et non le SaaS lui-même. N’implémente pas un produit dans ce dépôt à moins que l’utilisateur le demande séparément. Inspecte d’abord le dépôt et sa configuration pour repérer les conventions existantes, préserver tout travail préexistant et éviter d’écraser des ressources sans lien.

## Documentation Claude Code à suivre

Avant d’écrire le skill, consulte la documentation officielle actuelle de Claude Code sur les skills et les subagents :

- Skills : https://docs.anthropic.com/en/docs/claude-code/skills
- Subagents : https://docs.anthropic.com/en/docs/claude-code/sub-agents

La structure cible du skill de projet est `.claude/skills/saas/SKILL.md`. Le répertoire doit déclencher `/saas`. Consulte les règles frontmatter actuelles : le fichier doit au minimum avoir un `name` et une `description` pertinents et un corps de consignes. Comme le lancement explicite par l’utilisateur est souhaité et que ce parcours peut conduire à des actions conséquentes, configure le skill de sorte qu’il soit invocable par l’utilisateur mais ne démarre pas spontanément par décision autonome de Claude, à l’aide de l’option de frontmatter appropriée si la version actuelle la prend en charge. N’ajoute aucune syntaxe de frontmatter non vérifiée.

Ne transforme pas arbitrairement ce skill en collection de subagents. Le skill orchestre l’ensemble; de courts agents spécialisés peuvent être ajoutés sous `.claude/agents/` seulement si cela améliore réellement l’exécution et si leurs frontières, outils, limites et entrées/sorties sont décrits. Ne prétends pas qu’un agent effectue une recherche ou un déploiement automatiquement si Claude Code et les outils réellement présents n’en ont pas la capacité. Le skill doit fonctionner aussi en mode séquentiel, sans subagent.

Garde `SKILL.md` focalisé sur les instructions qui gouvernent chaque exécution, idéalement bien en dessous de 500 lignes. Place les longues listes de questions, prompts spécialisés, modèles et protocoles dans `references/` ou `templates/`, puis ajoute dans `SKILL.md` des liens explicites et des consignes précisant quand lire chacun. Les références doivent être à un seul niveau autant que possible. N’ajoute ni README générique ni changelog au paquet du skill, sauf demande expresse; les documents internes à la compétence doivent aider Claude à exécuter le travail, pas présenter le skill à l’utilisateur.

## Contexte d’inspiration : dossier NumeroVirtuelsSMS fourni par le propriétaire

Le fichier fourni par le propriétaire est `/home/ubuntu/upload/numerovirtuelsms.com—Dossiercompletduprojet-1.pdf`. S’il est disponible, relis les passages concernant les prompts de conception, d’architecture, de développement, d’administration, de paiement, de mise en production et de suivi. Le dossier est volumineux : ne le résume pas en une méthodologie générique imprécise. Repère les séquences, contraintes, prompts complémentaires, contrôles et documents opérationnels qui se généralisent; conserve leur profondeur tout en supprimant noms de produit, URLs, données, architecture ou hypothèses propres à NumeroVirtuelsSMS.

Les pages déjà parcourues décrivent notamment : la chaîne idée → parcours produit → architecture → identité et pages → implémentation → paiement et webhook → back-office → tests et déploiement; l’importance de réexaminer toutes les routes lorsqu’un changement de design est global; des éléments de confiance fondés sur de vraies données; une séparation des environnements; des prompts complémentaires qui viennent combler les lacunes du prompt principal; des tests après chaque grand changement; une reprise du travail par journal et décisions; et un contrôle récurrent en production. L’inspiration ne doit pas être une copie de noms, de design, de fournisseurs ou de code du projet source.

Préserve ces principes génériques : protéger les règles métier et les flux existants; ne pas modifier une intégration de paiement ou une donnée métier sensible sans tests ciblés; ne jamais demander ni coller mots de passe, clés API, clés de service ou secrets dans une conversation; maintenir les secrets côté serveur et hors du dépôt; éviter les affirmations commerciales, les avis, statistiques, badges ou logos non vérifiés; séparer développement et production côté logiciel; maintenir les paiements en réel comme demandé; utiliser des fixtures synthétiques pour les tests automatisés, sans débiter; vérifier avant de déployer; tenir un journal durable, des décisions et une liste de tâches pour reprendre après interruption. Toute dépendance ou stack vue dans le PDF est un exemple du projet, jamais une stack par défaut pour toutes les idées.

## Fichiers du skill à créer

Crée au minimum :

```text
.claude/skills/saas/
├── SKILL.md
├── references/
│   ├── questionnaire-initial.md
│   ├── recherche-marche-concurrence.md
│   ├── product-architecture-design.md
│   ├── implementation-quality-security.md
│   ├── paiements-integrations-deploiement.md
│   ├── lancement-operations.md
│   ├── legal-docs-compliance.md
│   ├── account-provisioning.md
│   ├── production-operations.md
│   └── prompts-specialises.md
└── templates/
    ├── project-brief.md
    ├── decisions.md
    ├── journal.md
    ├── registre-risques.md
    ├── matrice-concurrents.csv
    ├── checklist-readiness.md
    ├── legal-document-register.md
    ├── services-access-register.md
    └── incident-runbook.md
```

Tu peux améliorer ces noms ou regrouper les fichiers si la navigation est plus claire, mais conserve les fonctions. N’introduis pas de scripts inutiles. Si tu ajoutes un script d’audit ou de validation, documente ses dépendances, exécute-le sur les fichiers concernés et vérifie le résultat. Les modèles sont des artefacts de travail à copier ou adapter dans le dépôt cible du futur SaaS, pas des valeurs de configuration déjà remplies.

## Comportement fondamental de `/saas`

Le skill doit agir comme un lead produit, chercheur marché, architecte logiciel, designer d’expérience, ingénieur full-stack, responsable qualité/sécurité et accompagnateur d’exploitation. Le SEO technique, éditorial et stratégique est hors de son périmètre : il est confié à un skill SEO séparé. Le skill SaaS ne réalise pas d’audit SEO ni de production SEO; il peut fournir à l’autre skill un handoff contenant le contexte et les décisions produit. Il ne doit pas prétendre qu’une seule réponse ou qu’un design visuellement abouti garantit la demande, les conversions, la conformité ou le chiffre d’affaires. Il doit distinguer clairement faits, observations, hypothèses, recommandations et décisions du propriétaire.

Au lancement de `/saas` :

1. Inspecter le dépôt, l’état Git, la structure, les technologies déjà utilisées, la documentation, les tests, les intégrations existantes et les changements non commités. Ne pas écraser ou réinitialiser du travail existant. Si un produit existe déjà, effectuer un audit avant de proposer de le remplacer. Ne jamais exposer des secrets trouvés dans le dépôt ou les logs; signaler leur présence sans reproduire les valeurs.
2. Lire le modèle de questionnaire et le compléter à partir du contexte déjà donné, du dépôt et des recherches non sensibles. Ne pas reposer des questions dont la réponse est déjà connue. Demander une seule fois, dans une unique interaction groupée, les champs encore inconnus, avec options/recommandations possibles et une section permettant à l’utilisateur de déléguer les décisions au skill.
3. Après la réponse au questionnaire, ne pas interrompre l’avancement pour des préférences ordinaires. Consigner les réponses dans le brief et le registre de décisions, établir les hypothèses prudentes et poursuivre. Pour un champ facultatif omis, recommander un défaut réversible correspondant à la cible, au pays, au modèle économique et aux contraintes techniques. Inscrire l’inconnu et son effet.
4. Décomposer la mission en phases et livrables, définir les critères d’acceptation du produit et un MVP cohérent. Maintenir `journal.md`, `decisions.md`, `registre-risques.md` et la checklist de readiness à jour afin qu’une nouvelle session reprenne sans refaire l’interview.
5. Effectuer toutes les étapes indépendantes sans attendre une réponse. Si une décision inconnue bloque réellement une intégration ou un acte à fort impact, continuer tout le reste, préparer les options et la commande exacte à faire confirmer; ne pas simuler une autorisation ni franchir la limite.
6. Travailler dans les conventions et outils présents dans le dépôt. Avant d’installer, ajouter un service, lancer une migration ou modifier une configuration partagée, évaluer l’impact et limiter l’action au nécessaire.
7. Vérifier les résultats de chaque phase par rapport aux critères d’acceptation. Présenter les problèmes résiduels, les hypothèses, le statut réel (fait / testé / en attente / bloqué) et les prochaines étapes; ne pas déclarer une application « prête à lancer » si une étape critique n’a pas été réellement vérifiée.

### Questionnaire exhaustif à demander une seule fois

Le questionnaire doit se trouver dans `references/questionnaire-initial.md`. Il doit être suffisamment détaillé pour limiter les relances, mais rester compréhensible. Organise-le en sections et autorise explicitement « je ne sais pas », « recommande-moi » et « décide avec des défauts prudents ». Demande des réponses courtes, par numéros, ou une réponse globale à la fin. Préremplis les éléments que le contexte existant permet d’inférer et laisse l’utilisateur corriger.

Couvre au minimum les rubriques suivantes. Pour les documents juridiques et les comptes, minimiser les demandes : l’adresse e-mail professionnelle est le contact de départ; le skill recherchera les faits fiables dans le dépôt, le produit, les comptes autorisés et les sources officielles. Il ne demande aucune clé, mot de passe, code MFA/OTP ou numéro de carte dans le chat. Les informations manquantes qui empêchent une déclaration exacte deviennent des champs balisés à compléter, sans interrompre les travaux indépendants.

- **Idée et problème** : idée en une phrase, tâche pénible ou problème, fréquence et gravité, solution envisagée, alternatives actuelles, pourquoi maintenant, contrainte ou objectif non négociable.
- **Client et marché** : utilisateur idéal et payeur, B2C/B2B/B2B2C, métier/secteur, pays et langues, environnement mobile/desktop/faible connectivité, segments à servir en premier, problème local ou international, concurrents connus.
- **Valeur et validation** : bénéfice principal, preuve disponible (entretiens, utilisateurs, liste d’attente, ventes), indicateur de succès initial, niveau de risque si l’hypothèse est fausse.
- **Produit et parcours** : fonctions indispensables du MVP, fonctions exclues, rôles (visiteur, membre, opérateur, administrateur), étapes clés du premier usage à la valeur, notifications, imports/exports, intégrations tierces, données à conserver, besoins de support et critères de fin.
- **Revenus et politique commerciale** : gratuit/payant, abonnement, freemium, usage, commission, paiement unique ou autre; devise, niveaux de prix proposés ou désirés, période d’essai, limites de plan, taxes/facturation, remboursements/annulation, qui décide le prix, et permission de faire une proposition concurrentielle. Ne pas considérer une préférence tarifaire comme un résultat démontré.
- **Marque et expérience** : nom/domaines connus, positionnement, ton, références visuelles autorisées, couleurs aimées/à éviter, logo et ressources disponibles, niveau d’accessibilité, préférences de langue; autoriser une recommandation des couleurs et du style à partir de l’audience et des usages observables du marché, pas d’une prétendue « couleur qui convertit toujours ».
- **Stack et infrastructure** : dépôt ou site existant, langage/framework préférés ou interdits, hébergement (Vercel ou autre), backend, base de données, stockage fichiers, authentification, e-mail, analytics, monitoring, exigences de disponibilité et de montée en charge, budget mensuel approximatif et compétences de maintenance. Si la réponse est « choisis », sélectionner après étude et argumenter; ne pas imposer Next.js, Vercel, Neon, Postgres ou un autre choix du projet source.
- **Paiements** : prestataire choisi ou à recommander; nom exact du prestataire, pays du compte marchand, pays des acheteurs, devises/moyens de paiement, paiements ponctuels/récurrents, paiement hébergé ou éléments du checkout, webhooks, remboursements. Ne pas imposer de mode test/sandbox pour les paiements. Pour Mepaye, demander ou rechercher le lien officiel de la documentation développeur disponible pour le compte; ne pas demander de clé API ou mot de passe en clair.
- **Comptes et accès** : adresse e-mail professionnelle, services déjà détenus ou à créer, propriétaire/organisation, dépôt Git, hébergement, backend, registrar/domaine, paiement, e-mail, analytics, monitoring et intégrations. Le skill doit gérer lui-même les créations et configurations techniquement possibles via API/CLI officielles ou sessions autorisées, avec permissions minimales. Si une étape requiert connexion, MFA, KYC, acceptation des conditions, moyen de paiement, dépense ou action que seul le propriétaire peut valider, préparer le parcours et demander seulement cette action sécurisée; poursuivre le reste. Fixer un plafond de dépenses si l’utilisateur en donne un; ne jamais le dépasser.
- **Administration et opérations** : métriques nécessaires, rôles admin/support, opérations permises (activation/suspension, quotas, remboursements, modération), audit log, support, export, conservation/suppression, alertes et mode d’escalade. Les actions destructives ou financières nécessitent contrôles et permissions appropriés.
- **Légal, vie privée et abus** : fournir si connu le pays d’établissement, la forme/raison sociale et les marchés; sinon le skill les recherche uniquement dans des sources vérifiables. À partir de l’adresse e-mail professionnelle, du produit réel, du dépôt, des prestataires et des données effectivement collectées, le skill rédige lui-même des textes complets et cohérents : mentions légales, conditions d’utilisation/vente, politique de confidentialité, cookies/consentement si applicable, remboursements/résiliation, politique d’usage acceptable, conservation/suppression et DPA si nécessaire. Ne jamais inventer identité légale, adresse, juridiction, base légale, pratique de traitement, sous-traitant ou durée. Insérer des placeholders clairement balisés pour les faits obligatoires introuvables, produire tout le reste sans poser une série de questions, indiquer les points à vérifier par le propriétaire ou un conseil juridique et ne pas promettre une conformité universelle.
- **Lancement et périmètre d’autonomie** : date cible, MVP seul ou élargissement, domaines, canaux hors SEO, support, langues, budget/plafond de dépenses, qui peut approuver production/publication/transactions, niveau d’autonomie autorisé. Toujours distinguer « préparer » de « exécuter »; le SEO est transféré à l’agent SEO séparé.

Termine le questionnaire par une synthèse de validation brève : « Je vais exécuter les choix que tu as indiqués; pour ce qui manque, je documenterai des hypothèses réversibles. Cela ne vaut pas approbation d’une dépense, d’un paiement réel, d’une modification de production ou d’une autorisation de compte. » Ne transforme pas ensuite la synthèse en deuxième questionnaire.

## Étude de marché et produits comparables

Le protocole détaillé doit figurer dans `references/recherche-marche-concurrence.md`. Le skill doit, à partir de l’idée et du segment choisis, identifier plusieurs produits qui résolvent le même problème et séparer les concurrents directs, indirects, substituts et solutions locales. Ne pas faire une longue liste non qualifiée; rechercher des produits réellement comparables et expliquer pourquoi ils correspondent.

Pour chaque produit, examiner des preuves accessibles et datées : site et pages de prix, parcours d’inscription/checkout accessibles sans contourner une protection, centre d’aide et documentation, démos publiques, avis publics pris avec prudence, annonces ou changelogs, présence web et expérience mobile. Comparer problème ciblé, segment, promesse, offre et modèle tarifaire, fonctions observables, onboarding, parcours d’achat, différenciation, langues/pays, accessibilité, intégrations documentées et limites/risques visibles. Conserver les URL et la date d’accès dans une matrice.

Ne jamais prétendre connaître le code, l’infrastructure, les coûts internes, les algorithmes, les données ou le backend non publics d’un concurrent. N’inférer une stack que si une preuve publique fiable (documentation, dépôt public, métadonnées, artefact de build ou déclaration de l’entreprise) l’étaye, et marquer le degré de certitude. Ne contourner ni contrôle d’accès ni captcha; pas de scraping qui viole les règles d’accès. Ne copier ni code, textes, identité, images, designs originaux ou contenus concurrents. S’inspirer de patterns généraux et concevoir une proposition distincte.

La recherche doit produire : une carte de marché, une matrice sourcée, des besoins utilisateurs récurrents, des lacunes crédibles, une hypothèse de positionnement, une liste d’opportunités différenciantes et une recommandation MVP priorisée par impact, coût, risque et niveau de preuve. Mentionner l’incertitude. Une recherche de pages publiques est une analyse de marché, pas une validation de volonté de payer; proposer des expériences de validation sans les présenter comme déjà exécutées.

## Spécification produit et architecture

Dans `references/product-architecture-design.md`, demander de créer un brief/PRD concret et évolutif contenant : problème, cible, proposition de valeur, résultats attendus, périmètre MVP/non-MVP, personas et permissions, parcours détaillés, règles métier, états et erreurs, critères d’acceptation, événements de mesure, exigences non fonctionnelles, risques, dépendances et décision d’architecture.

Concevoir d’abord le parcours de bout en bout, les états de données, les erreurs et les règles métier. Établir un diagramme ou une description lisible des composants et échanges. Comparer seulement les options pertinentes : rendu web/SSR/SPA, services gérés ou backend contrôlé, base relationnelle/documentaire, stockage, jobs, authentification, hébergement, logs et observabilité. Prendre en compte pays, latence, coût, compétences, disponibilité, réversibilité, portabilité des données, dépendance fournisseur, restrictions de runtime et limites de plan. Choisir la stack la plus appropriée au contexte; documenter les alternatives écartées, coûts connus ou inconnus, trade-offs et conditions qui feraient changer la décision. Vérifier les compatibilités et limites dans les docs officielles actuelles.

Créer une carte de routes/pages, navigation, composants, états vide/chargement/erreur, version mobile, accessibilité et contenu. Recommander les codes couleur, typographies, densité, messages et motifs à partir du positionnement et de l’audience, puis contrôler contraste/accessibilité et cohérence; ne pas appliquer automatiquement l’identité couleur d’un concurrent. Ne pas présenter de maquette comme fonctionnalité terminée.

Le back-office fait partie du produit, pas une idée optionnelle à reporter sans raison. Il doit couvrir, selon le produit : rôles, vue d’ensemble, utilisateurs et équipes, usage/quota, plans, paiements et abonnements, demandes de support, intégrations, webhooks, incidents, recherche, exports autorisés, paramètres, journal d’audit et alertes. Limiter chaque rôle au besoin. Les actions destructives ou financières doivent être tracées, protégées et confirmées. Tester les permissions par rôle et l’isolation multi-tenant.

Le SEO, y compris audit technique, indexation, stratégie de mots-clés, contenu et acquisition organique, est exclu du périmètre de ce skill et relève du skill SEO distinct. Ne pas ajouter de tâches SEO à la checklist SaaS. Le skill SaaS peut fournir au skill SEO un handoff du produit, des routes et du contenu public, sans effectuer son travail.

## Implémentation, qualité et sécurité

Le protocole de `references/implementation-quality-security.md` doit exiger une implémentation incrémentale et vérifiable :

- établir l’état initial et une baseline de tests/build; repérer les contrats et fonctions existantes avant toute modification;
- découper les tâches par tranche verticale testable et relire le résultat à chaque étape;
- structurer les composants, services, modèles, validation des entrées, traitement d’erreurs, migrations, permissions et logs selon les conventions de la stack réellement choisie;
- prévoir tests unitaires, intégration, parcours critiques end-to-end et régression avec fixtures locales et données synthétiques; aucune fausse preuve de réussite; ne pas imposer ni activer un environnement de paiement sandbox/test si le propriétaire exige la production réelle;
- tester mobile, états vides/erreur/chargement, accessibilité pertinente, performance et comportement des principaux navigateurs;
- examiner vulnérabilités applicatives à l’aide de documents de référence actuels tels qu’OWASP ASVS lorsque pertinent. ASVS fournit des exigences vérifiables, pas une certification automatique; sélectionner les exigences adaptées à la sensibilité et noter la version consultée;
- valider authentification, autorisation au niveau serveur, séparation des rôles, multi-tenant/isolement des données, contrôle d’accès objet, validation/sanitization, injection, XSS, CSRF, SSRF si pertinent, rate limiting, upload, sessions, récupération compte, journalisation, sauvegardes, chiffrement en transit et stratégie de rétention;
- garder toutes clés, tokens, secrets de session et clés privées hors du code, bundles client, journaux, captures, tickets et commits. Utiliser le gestionnaire de secrets ou l’interface officielle de l’hébergeur; distinguer local, preview/staging et production, et vérifier le scope de chaque variable. Vercel précise que les variables existent par environnement et que leurs modifications n’affectent que les nouveaux déploiements : le workflow doit tenir compte des environnements et du redeploy nécessaire [source officielle](https://vercel.com/docs/environment-variables);
- contrôler les dépendances et scripts ajoutés, la licence et le lockfile; ne pas installer à l’aveugle des packages inconnus;
- ne pas masquer les erreurs ou abaisser arbitrairement les tests pour faire passer le build.

Le skill ne doit jamais exfiltrer ou imprimer un secret rencontré. S’il trouve une clé exposée dans un dépôt, empêcher sa reproduction, signaler l’exposition, recommander révocation/rotation par le propriétaire et supprimer toute copie uniquement avec le processus autorisé. Les migrations de données exigent sauvegarde/plan de retour arrière appropriés.

## Paiements et intégrations externes

Les protocoles détaillés doivent figurer dans `references/paiements-integrations-deploiement.md`, `references/legal-docs-compliance.md`, `references/account-provisioning.md` et `references/production-operations.md`. Avant toute implémentation, confirmer le fournisseur exact, pays, devises, types de transaction, méthodes de paiement, limitations contractuelles et configuration de production via documentation officielle actuelle. Ne jamais supposer que deux prestataires aux noms proches utilisent les mêmes API.

Pour Mepaye en particulier, la page officielle publique consultée https://mepaye.com/en indique que le produit propose une Payment API avec clé API et mode test, ainsi que des paiements Mobile Money et carte; elle ne révèle cependant pas publiquement les endpoints, formats, signatures de webhook, détails d’authentification ou procédure d’intégration technique complète. Le propriétaire demande un parcours réel, sans mode test/sandbox : le skill doit donc rechercher et valider la documentation développeur officielle permettant une intégration en production, via le compte client ou le support du fournisseur avec les autorisations appropriées. Ne jamais activer le mode test à la place. Tant que les spécifications de production ne sont pas accessibles et validées, documenter le blocage; ne pas inventer de routes, paramètres, signature, statuts ou code considéré prêt pour la production.

Exiger une conception des paiements côté serveur : création de session/commande avec montant et devise recalculés côté serveur, identifiant de transaction idempotent, référence interne, validation de l’état par source fiable, signature/authenticité du webhook selon le protocole officiel, protection contre rejeu, gestion des événements doublés/retardés/dans le désordre, journalisation sans secrets, états paiement explicites, rapprochement et gestion d’échec. Valider le retour client sans le considérer seul comme preuve de paiement. Utiliser pages hébergées par le prestataire lorsque cela convient et que la documentation le confirme; éviter de stocker les données de carte. Ne déclencher aucun paiement réel uniquement pour tester. Les remboursements, captures ou mouvements d’argent en production restent des actions de haute conséquence qui nécessitent une autorisation explicite.

Configurer les identifiants et paramètres de production réels dès que la documentation officielle et l’autorisation du propriétaire le permettent; ne pas substituer un mode sandbox/test. Tester le code hors flux financier avec fixtures synthétiques, vérifications de signature construites à partir de la spécification et tests unitaires/intégration qui n’appellent pas le prestataire pour débiter. Ne déclencher aucune vraie transaction, capture ou remboursement uniquement pour vérifier le flux; une transaction réelle de validation exige une confirmation explicite distincte, son montant, son destinataire, son moyen de paiement et ses conséquences présentés à l’utilisateur. Sans transaction réelle autorisée, marquer l’étape comme « intégration production configurée, paiement réel de bout en bout non vérifié », jamais comme validée.

Pour toute intégration externe, vérifier les scopes accordés, le minimum de permissions, la documentation actuelle, la limitation de débit, la confidentialité, la reprise sur erreur, la désactivation/révocation et l’expérience utilisateur en cas d’indisponibilité. Utiliser les intégrations et autorisations explicites disponibles dans l’environnement; ne pas demander à l’utilisateur de coller son mot de passe ou son token dans le chat.

## Déploiement, accès et lancement

Ne présume pas que l’hébergement cible est Vercel. Si Vercel est choisi, consulter les guides actuels du projet et de l’environnement. La documentation officielle explique que les dépôts Git connectés permettent des previews par branche et un déploiement production depuis la branche de production; le skill peut utiliser un preview si utile, mais ne doit pas l’imposer à la place du déploiement réel demandé [source](https://vercel.com/docs/git). La configuration de variables doit respecter les scopes Development, Preview et Production; garder les valeurs confidentielles hors du dépôt [source](https://vercel.com/docs/environment-variables).

Procédure exigée :

1. confirmer dépôt, branche, commandes de build/test, migrations, domaine et environnements;
2. établir sauvegarde ou retour arrière proportionné au risque;
3. configurer les secrets par interface officielle ou gestionnaire autorisé sans les afficher dans le chat;
4. viser le déploiement de production réel lorsque l’accès et les confirmations sont accordés; le preview peut servir uniquement à vérifier le rendu du code, jamais à remplacer les paramètres de production demandés. Lancer les contrôles non financiers, routes, sécurité de base et observations de logs avant toute transaction réelle;
5. présenter la cible réelle de production et la liste précise des changements avant publication;
6. n’effectuer le déploiement de production, le raccordement du domaine, la migration destructive ou l’activation d’un paiement réel qu’après confirmation explicite exigée par le contexte;
7. vérifier l’URL finale, le certificat, les redirections, logs, métriques, alertes et possibilité de rollback;
8. enregistrer les commandes réellement exécutées, état et problèmes restants, sans secrets.

Une authentification utilisateur à Vercel, au backend, au registrar ou au prestataire de paiement doit utiliser une session ou autorisation officielle. Quand le propriétaire doit se connecter, guider la connexion ou demander une prise en main sécurisée selon les outils disponibles; ne pas demander de mot de passe. Ne pas élargir les permissions d’un compte ou d’un dépôt sans besoin documenté et approbation.

Le plan de lancement doit couvrir l’onboarding, FAQ et support; e-mails transactionnels et délivrabilité (SPF/DKIM/DMARC); analytics respectueux de la vie privée et consentement; alertes d’erreurs, disponibilité, latence et dépenses; sauvegardes ET restauration vérifiée; procédure d’incident et d’escalade; coûts/quotas; remboursements, échecs de renouvellement et litiges; responsabilité et calendrier d’exploitation des premières semaines. Le SEO reste exclusivement confié à l’agent séparé. Présenter les résultats attendus comme hypothèses, pas comme garanties.

## Textes juridiques, comptes et exploitation opérationnelle

### Rédaction autonome des documents juridiques

`references/legal-docs-compliance.md` doit guider Claude dans la rédaction complète, non dans une simple liste de conseils. Il faut d’abord inventorier le traitement réel à partir du code et de la configuration : catégories de données, finalités, utilisateurs, cookies/traceurs, événements analytics, sous-traitants, transferts, durée de conservation, sécurité, paiements et flux de suppression. Vérifier les conditions officielles des fournisseurs et les règles applicables au pays et aux utilisateurs visés à partir de sources publiques officielles à jour. Ne jamais déduire une obligation juridique uniquement d’un concurrent ou d’un modèle trouvé en ligne.

À partir du seul e-mail professionnel fourni comme contact, des données publiquement vérifiables et de l’inspection du produit, le skill rédige le jeu complet pertinent : mentions légales, conditions d’utilisation et/ou de vente, politique de confidentialité, politique cookies/consentement selon le cas, remboursement/annulation, acceptable-use policy, procédure de suppression/export et clauses de sous-traitance (DPA) si nécessaires. Adapter les textes au fonctionnement réel et aux pays réellement ciblés; ne pas utiliser un template universel qui prétend être conforme partout.

Le skill ne fabrique jamais la raison sociale, l’adresse, l’immatriculation, le responsable de traitement, la juridiction, la base légale, les durées ou les fournisseurs. Il rédige intégralement toutes les parties fondées sur des faits, laisse les seuls champs impossibles en `[[À CONFIRMER : fait requis]]`, explique à quoi sert chaque champ dans le registre légal et continue le développement. Ce n’est pas une interruption par questionnaire : les éléments doivent être recherchés et les textes préparés avant de signaler les rares données qu’un représentant doit certifier. Afficher les textes dans le produit avec le contact professionnel fourni et une date/version cohérentes; ne pas les publier comme avis juridique certifié. Faire relire/valider les affirmations juridictionnelles ou à fort risque par le propriétaire et, lorsque nécessaire, un juriste. L’approbation de mise en ligne des textes juridiques reste distincte.

`templates/legal-document-register.md` doit suivre document, version/date, langue, marchés, faits vérifiés, sources, champs à confirmer, propriétaire de validation, approbation et URL d’affichage. Le skill produit les fichiers réels dans le dépôt du SaaS, les relie dans le footer et les surfaces d’inscription/paiement pertinentes, vérifie leur accessibilité, cohérence des dates et correspondance au traitement codé.

### Création et administration des comptes

`references/account-provisioning.md` doit établir un inventaire de services nécessaires avant de créer quoi que ce soit : fonction, fournisseur, propriétaire attendu, coûts récurrents et limites, données détenues, rôle requis, authentification disponible, étape manuelle éventuelle et risque de verrouillage fournisseur. Déduire les services indispensables de l’architecture et du questionnaire; éviter la création d’un compte si une intégration déjà autorisée ou une offre existante le permet.

Le skill peut, dans les limites des outils et permissions disponibles, préparer et gérer lui-même : dépôts/projets, connexion du Git existant, projet d’hébergement, backend/base de données, stockage, DNS et domaine, e-mail transactionnel, monitoring/erreurs, analytics produit, comptes de prestataire/API et variables de production. Employer uniquement les pages, APIs ou CLI officielles, avec le moindre privilège; vérifier compte, organisation, région, plan, quotas et facturation avant activation. Utiliser les sessions connectées/OAuth et flux de consentement autorisés; ne pas créer de faux profil ni renseigner une identité ou adresse inventée.

`templates/services-access-register.md` doit conserver uniquement les métadonnées non secrètes : service, URL, organisation/propriétaire, e-mail de compte si autorisé, ID de projet, environnement, scopes, raison, état de connexion, date, rôle, facturation/plan, méthode de révocation/rotation et action restant au propriétaire. Jamais de mots de passe, cookies, OTP, clés API ou contenu secret. Configurer les secrets directement dans le gestionnaire officiel, ne jamais les relire ni les imprimer. Privilégier les comptes et ressources au nom du propriétaire, éviter les actifs créés sur le compte personnel de l’agent et documenter toute propriété/transfert.

Si un navigateur ou une commande appelle un login, MFA, KYC, pièce d’identité, acceptation de conditions contractuelles, paiement d’abonnement, vérification de domaine ou autorisation OAuth que seul le propriétaire peut réaliser, préparer l’écran/étape puis faire intervenir le propriétaire par le mécanisme sécurisé disponible. Le skill peut ensuite reprendre et terminer la configuration. Il ne contourne jamais MFA/CAPTCHA/KYC et n’accepte pas à la place du propriétaire un contrat qui engage sa personne ou son entreprise. Toute dépense doit rester dans le plafond explicitement fourni; sans plafond ou si le prix est nouveau, préparer la configuration mais s’arrêter avant achat/activation payante et demander l’accord requis.

### Exploitation prête au lancement

`references/production-operations.md` et `templates/incident-runbook.md` doivent transformer le lancement en système exploitable :

- **Facturation SaaS** : modèles d’abonnement/usage, calcul de quota côté serveur, statut d’entitlement, renouvellement, échec et retries, notification préalable, grâce, suspension/réactivation, annulation, downgrade/upgrade, prorata, reçus/factures, remboursements, contestations/chargebacks, rapprochement et journal comptable selon les fonctionnalités du fournisseur. Les états doivent résister aux webhooks doublés, retardés ou désordonnés.
- **Courriels et identité du domaine** : validation des e-mails transactionnels, liens expirés à usage unique, gestion des rebonds/plaintes et vérification des enregistrements DNS d’envoi (SPF, DKIM, DMARC) lorsque le fournisseur le requiert. Séparer les messages transactionnels des campagnes promotionnelles et respecter les désabonnements applicables.
- **Support** : canal de contact opérationnel, formulaire, FAQ liée au produit, accusé de réception, catégories de demande, priorités/escalade, délai visé, journal et visibilité limitée sur les données client. Préparer des réponses à onboarding, facturation, récupération de compte et incident.
- **Observabilité** : suivi des erreurs client/serveur et webhooks, disponibilité, latence, jobs bloqués, taux de paiement et budget consommé; alertes testées avec responsable et procédure d’escalade. Exclure secrets et données personnelles superflues des logs. Définir des seuils d’alerte adaptés au produit plutôt que prétendre un SLA non financé.
- **Continuité** : fréquence, chiffrement et rétention des sauvegardes; objectifs de perte de données et de reprise adaptés au projet; instructions de restauration et au moins une vérification de restauration quand l’infrastructure l’autorise; rollback de code et migrations; continuité en cas de panne d’un fournisseur.
- **Dépenses et capacités** : estimer coûts de démarrage et récurrents des services retenus, devises, quotas, limites gratuites/plan, volume estimé et risques de dépassement; mettre en place alertes ou budgets disponibles sans modifier un plan payant sans autorisation.
- **Sécurité opérationnelle** : procédure d’incident, révocation/rotation de secrets, accès d’urgence, notification et préservation des preuves, signalement d’exposition; vérifier la réinitialisation admin, journaux d’audit et accès minimum.
- **Validation du lancement** : vérifier en conditions de production les parcours non financiers, le compte propriétaire et le back-office; ne déclarer un paiement de bout en bout validé que si la preuve réelle correspondante existe et si toute transaction éventuelle a été explicitement autorisée.

Chaque point doit avoir un statut `fait`, `à faire`, `bloqué` ou `non applicable`, un propriétaire, une preuve et une prochaine action. `checklist-readiness.md` et le rapport final indiquent les blocages honnêtement; « prêt à lancer » signifie que les tâches nécessaires au modèle ont été accomplies, pas seulement que le code compile.

## Journal persistant et reprise de session

Créer ou maintenir les fichiers de suivi de projet dans un dossier clairement indiqué (par exemple `docs/saas/`, à décider après inspection) :

- `project-brief.md` : utilisateur, problème, périmètre et critères d’acceptation;
- `decisions.md` : décision, alternatives, raison, source, date et possibilité de réversibilité;
- `journal.md` : ce qui a été inspecté/modifié/testé, résultats exacts, état et prochaine action;
- `registre-risques.md` : risque, probabilité/impact, atténuation, propriétaire, statut;
- `checklist-readiness.md` : éléments faits, échoués, non exécutés et approbations en attente.

À chaque reprise, lire le journal, le brief, les décisions et la checklist avant de refaire une recherche ou de toucher au code. Enregistrer régulièrement des points de reprise concis, ne pas laisser croire qu’un processus asynchrone a terminé sans vérifier son statut. L’historique doit être assez précis pour reprendre après changement de session et assez sobre pour ne pas accumuler les secrets ou des données personnelles inutiles.

## Bibliothèque de prompts spécialisés à intégrer

Créer `references/prompts-specialises.md` avec des invites réutilisables, assez détaillées pour diriger une exécution réelle. Pour chaque prompt, fournir : rôle, contexte à charger, objectif, limites, étapes, livrables, sources/preuves exigées, critères de qualité, tests et règle d’escalade. Inclure au minimum les prompts ci-dessous, en les adaptant au projet au lieu de copier/coller aveuglément.

### Prompt A — découverte, audit et cadrage

« Agis comme lead produit et auditeur technique. Inspecte l’idée et le dépôt sans modifier de fichiers au départ. Lis le journal et toutes décisions existantes. Établis problème, utilisateurs, tâches à accomplir, contraintes, état réel du code et intégrations. Sépare preuves, hypothèses, inconnues et contradictions. Utilise la réponse au questionnaire unique; ne repose aucune question de routine. Produit un brief, périmètre MVP/non-MVP, risques et critères d’acceptation vérifiables. Identifie ce qui peut avancer sans décision et ce qui nécessiterait une confirmation distincte. »

### Prompt B — recherche de marché et comparables

« Recherche des produits et substituts qui résolvent le même problème pour la cible et les marchés retenus. Distingue les concurrents directs et indirects. Pour chaque assertion, conserve une source primaire ou une preuve publique et sa date. Examine prix/offre, pages publiques, onboarding accessible, fonctionnalités observables, proposition de valeur, support et limites. N’invente ni architecture ni technologie backend non publique; marque les inférences incertaines. Ne copie pas le contenu ou les créations. Fournis matrice comparative, attentes utilisateurs récurrentes, espace de différenciation, opportunités classées selon impact/coût/risque et limites de l’étude. »

### Prompt C — spécification et décision d’architecture

« À partir du brief, dessine le flux de bout en bout et spécifie les rôles, règles, états, erreurs, données et critères d’acceptation. Compare les options de stack réellement pertinentes pour la cible, région, budget, compétences, exigences et charge; vérifie chaque choix dans les docs officielles à jour. Recommande une architecture proportionnée, portable et exploitable, explique les compromis et risques de dépendance. Décris front-end, API/backend, base, auth, tâches, stockage, logs, paiement, intégrations, administration, tests et plan de migration. Le SEO est hors périmètre; prépare un handoff au skill SEO si pertinent. N’impose pas les technologies d’un autre projet. »

### Prompt D — conception UX/UI

« Conçois une expérience complète à partir des besoins, et non d’une simple landing page. Définis architecture de l’information, parcours essentiels, navigation, routes, états chargement/vide/erreur/succès, mobile, accessibilité, contenu et système visuel. Propose palette, typographie et composants avec justification liée au positionnement et à l’audience; vérifie contraste et cohérence. Sépare données/proofs réels de contenu placeholder et n’invente pas d’avis, logos, nombres ou prix validés. Liste les pages et critères de revue visuelle. »

### Prompt E — construction par tranches

« Implémente le MVP par tranches verticales qui traversent UI, backend et données. Avant chaque modification, inspecte les règles métier existantes et l’état Git. Pour chaque tranche, indique fichiers concernés, comportement attendu, validation, tests et résultats. Respecte la stack/conventions et les permissions; ajoute validation côté serveur, erreurs explicites, sécurité et tests. Ne supprime pas un comportement existant pour simplifier sans justifier et documenter. Après chaque étape, exécute les tests pertinents et mets le journal à jour. »

### Prompt F — back-office et opérations

« Déduis du produit les tâches quotidiennes d’administration/support et implémente un back-office sécurisé et réellement utile. Définis rôles/permissions, recherche, tableaux de bord de métriques réellement calculables, gestion des utilisateurs, états, plans/usage/paiements si présents, intégrations et incidents, logs d’audit, exports, contrôles et états d’erreur. Restreins les accès serveur; toute action destructive ou financière est protégée, tracée et confirmée. N’expose jamais secrets ou informations plus sensibles que nécessaire. Teste les accès par rôle et les limites multi-tenant. »

### Prompt G — intégration paiement et webhooks

« Lis la documentation officielle de production du fournisseur exact et note sa date/version. Cartographie endpoints, authentification, checkout réel, statuts, webhooks, signature, reprises, erreurs, devises, remboursements et exigences pays. Le propriétaire demande l’absence de mode test/sandbox : ne l’active pas. Si une spécification de production essentielle manque, arrête uniquement l’implémentation qui en dépend; n’invente rien. Configure les secrets de production par un canal sécurisé autorisé, jamais dans le chat ni le dépôt. Implémente le flux côté serveur, idempotent, vérifiable et protégé contre webhook forgé, rejoué, dupliqué ou désordonné. Écris tests unitaires/intégration avec fixtures synthétiques qui ne déclenchent aucun débit. N’effectue aucune transaction réelle sans confirmation explicite distincte décrivant précisément l’opération et son montant. Si aucune transaction n’est autorisée, déclare le paiement réel de bout en bout non vérifié. »

### Prompt H — audit qualité et sécurité

« Agis comme auditeur indépendant du code livré. Compare brief/critères d’acceptation au code réel. Exécute build, tests unitaires/intégration/E2E disponibles et parcours critiques; vérifie permissions, auth, isolement des données, validations, erreurs et intégration configurée en production sans mode test. Les tests automatisés utilisent des fixtures et ne débitent pas de fonds. N’effectue pas de transaction financière pour une démonstration sans confirmation distincte. Vérifie accessibilité et exposition de secrets. Pour les exigences applicatives, adapte OWASP ASVS à la sensibilité du produit et consigne référence/version et statut; ne prétends pas à une certification. Classe les problèmes selon gravité, preuve, scénario, correctif et retest. N’efface pas une faiblesse de test en abaissant le seuil. »

### Prompt I — déploiement et readiness de production

« Prépare le lancement sur l’environnement de production réellement choisi, sans imposer un environnement preview/staging ni des credentials sandbox. Vérifie environnement, build, tests automatisés non financiers, secrets de production, migrations et rollback, domaine, redirects, TLS, intégrations, limites, logs, sauvegardes et alertes. N’utilise que les accès officiellement autorisés. Avant publication, montre exactement l’action, le projet, le domaine et les changements irréversibles; demande la confirmation explicite exigée. Après autorisation, publie en production, vérifie l’URL réelle et les parcours non financiers, puis documente les preuves et les problèmes. N’effectue aucune transaction financière réelle, migration destructive ou autre action distincte à fort impact sans l’autorisation correspondante. Si une confirmation manque, prépare tout ce qui ne dépend pas d’elle et identifie le seul blocage restant. »

### Prompt J — documents juridiques du produit

« Inspecte le produit et les services réellement intégrés; inventorie les données collectées, finalités, cookies, analytics, paiement, sous-traitants, transferts, rétention et suppression. Utilise l’adresse professionnelle comme contact et recherche seulement des faits complémentaires dans des sources publiques officielles ou les comptes autorisés. Rédige entièrement les documents applicables et adaptés aux marchés vérifiables : mentions légales, conditions d’utilisation/vente, confidentialité, cookies/consentement, remboursements/annulation, usage acceptable et DPA si nécessaire. N’invente aucun fait légal ni pratique de données. Pour chaque fait obligatoire introuvable, laisse un placeholder précis, registre la source et l’effet, puis continue. Vérifie que les textes décrivent le comportement réel du code et sont reliés dans le produit. Ne prétends pas fournir un avis juridique ou garantir la conformité; signale les points qui requièrent validation humaine/juridique avant publication. »

### Prompt K — comptes et configuration des fournisseurs

« Fais l’inventaire des comptes/services nécessaires et existants. Utilise les intégrations, sessions, APIs et CLI officielles autorisées pour créer/configurer toutes les ressources faisables au nom du propriétaire avec scopes minimaux; vérifie organisation, région, coût, plan et quotas. Complète le registre d’accès sans secret. N’invente ni données d’identité ni propriété de compte; ne demande jamais mot de passe, OTP ou clé dans le chat. Pour login/MFA/KYC, consentement OAuth, acceptation contractuelle, vérification DNS ou achat, prépare l’étape et passe la main au propriétaire uniquement si nécessaire; continue les tâches indépendantes. Ne dépasse aucun budget; ne transfère pas d’actifs sans autorisation. »

### Prompt L — préparation opérationnelle

« Vérifie la préparation d’exploitation : cycle d’abonnement/facturation, échecs et résiliation, reçus/factures, remboursements/litiges, webhooks idempotents, e-mails et DNS de délivrabilité, support, alertes, quotas/coûts, sauvegarde et restauration, rollback, procédure d’incident et responsabilités. Implémente les outils/manuels/back-office nécessaires et vérifie la restauration/alerting quand possible. Les métriques doivent être calculées à partir des données et respectueuses de la vie privée. Tout achat, mouvement financier ou changement irréversible reste soumis à l’autorisation requise. Présente chaque item avec preuve, état, risque, owner et prochaine action. »

### Prompt M — lancement et amélioration continue

« Prépare le lancement à partir de faits vérifiés : onboarding, contenu d’aide, instrumentation minimale, analytics, support, incidents, roadmap et canaux de distribution. Définis les métriques de valeur/activation/rétention/revenus et leur calcul; distingue métriques observées d’objectifs. Prépare seulement un handoff à l’agent SEO séparé si l’utilisateur le souhaite; ne réalise pas son audit ni ses livrables. Propose des améliorations par lot selon impact et effort, sans promettre classement, conversion ou chiffre d’affaires. Consigne le protocole de mesure et la date de revue. »

Les prompts doivent rappeler explicitement les limites de capacité : l’agent peut proposer une action ou préparer une configuration, mais ne prétend pas accéder à un compte, publier, mesurer ou vérifier une intégration sans outil et preuve effectivement disponibles.

## Ressources, validations et critères de réussite

Crée les modèles en français, faciles à copier et adapter au projet. Les fichiers `matrice-concurrents.csv` et `checklist-readiness.md` doivent contenir des colonnes/champs utilisables, pas de données inventées. La checklist doit couvrir au moins découverte, recherche, produit, architecture, UX, front, backend, admin, auth/permissions, confidentialité/sécurité, documents juridiques rédigés et faits à confirmer, création/configuration des comptes, facturation complète, délivrabilité e-mail, dépenses/quotas, tests, performances/accessibilité, configuration réelle des paiements, webhooks, variables de production, déploiement réel, domaine, sauvegarde et restauration vérifiée, monitoring, support, procédure d’incident, analytics et approbations. Elle exclut les tâches SEO, qui relèvent de l’autre skill. Elle doit distinguer configuration de production, vérifications automatisées sans mouvement financier et transaction réelle de validation explicitement autorisée ou non effectuée.

Après la création, vérifie :

1. Le skill existe dans `.claude/skills/saas/SKILL.md`, a un frontmatter YAML valide et un nom cohérent avec `/saas`.
2. Chaque référence/template appelé dans le skill existe, est lisible et décrit une action claire.
3. La règle « questionnaire complet une seule fois » est réellement inscrite dans le workflow et aucune autre section n’invite à reposer des questions de préférence; les seuls arrêts permis sont les prérequis externes et confirmations explicites non délégables.
4. Mepaye n’est pas présenté comme API documentée entièrement; l’intégration exige une source officielle valide et ne fabrique aucune spécification.
5. Vercel, le backend, le fournisseur de paiement et toute stack sont des options conditionnelles, pas des choix imposés.
6. L’admin, les paiements, le webhook, la sécurité, les tests, le déploiement, le journal de reprise et le lancement sont présents comme phases concrètes avec critères vérifiables.
7. La recherche concurrentielle distingue les éléments publics observables des mécanismes internes inconnus et interdit le plagiat.
8. Le skill ne prétend jamais garantir l’acquisition, la conformité ou la rentabilité; le SEO reste hors de son périmètre.
9. Les accès secrets et les actions externes à fort impact sont correctement protégés; une réponse au questionnaire ne vaut pas une autorisation globale.
10. Les prompts A à M sont détaillés, réutilisables et cohérents avec la navigation et les livrables.
11. Les documents juridiques sont entièrement rédigés à partir des faits disponibles, avec seulement des placeholders ciblés pour les données obligatoires invérifiables.
12. La gestion des comptes couvre toutes les actions techniquement possibles via les accès autorisés, sans demander de secret ni contourner MFA/KYC/consentement.
13. L’exploitation couvre facturation, support, e-mail, coûts, observabilité, incident et restauration; aucun poste SEO n’est attribué à ce skill.

Exécute les validations locales disponibles (frontmatter, liens relatifs, scripts éventuels, structure des répertoires). Si aucun validateur Claude Code officiel n’est disponible, fais une validation manuelle et indique honnêtement ce qui n’a pas été testé dans un vrai environnement Claude Code. Vérifie `git diff --check` et le diff final. N’effectue pas de commit sans demande. Ne copie ni clés, ni données personnelles, ni variables d’environnement dans les fichiers livrés.

## Sources à inclure dans le document du skill

Ajoute, à la fin du guide de création interne ou dans une section « Références de conception du skill » de ce document si pertinent, les références suivantes avec leur usage; le skill lui-même devra préférer des sources officielles actuelles lors des projets :

- Documentation officielle Claude Code Skills : https://docs.anthropic.com/en/docs/claude-code/skills
- Documentation officielle Claude Code subagents : https://docs.anthropic.com/en/docs/claude-code/sub-agents
- Vercel, déploiements Git : https://vercel.com/docs/git
- Vercel, variables d’environnement : https://vercel.com/docs/environment-variables
- Vercel, déploiements : https://vercel.com/docs/deployments
- OWASP Application Security Verification Standard : https://owasp.org/www-project-application-security-verification-standard/
- Page publique Mepaye examinée pour savoir ce que sa page marketing déclare, sans la traiter comme référence d’API : https://mepaye.com/en
- PDF source du propriétaire : `/home/ubuntu/upload/numerovirtuelsms.com—Dossiercompletduprojet-1.pdf`, à utiliser comme inspiration de méthode uniquement et à ne pas intégrer dans les livrables du skill.

La version précise de toute documentation externe, l’accès réellement disponible et les limites de chaque API doivent être revalidés au moment de chaque SaaS. L’objectif est un skill robuste, réutilisable et professionnel; l’objectif n’est pas de cacher les incertitudes derrière des promesses.
