# Contexte du dépôt

Ce dépôt est l'espace de travail pour transformer une idée en SaaS lançable. Les skills et agents nécessaires sont installés localement.

## Skills projet

| Skill | Emplacement | Usage |
|---|---|---|
| `/saas` | `.claude/skills/saas/SKILL.md` | Parcours complet idée → SaaS lançable (cadrage, marché, architecture, design, code, back-office, sécurité, paiements, juridique, comptes, déploiement, exploitation). |
| `/seo` | `.claude/skills/seo/SKILL.md` | Orchestration SEO : état initial en lecture seule, délégation aux agents SEO, consolidation, plan. |

Les deux skills sont à invocation explicite (`disable-model-invocation: true`). Pour les charger : demander `/saas` ou `/seo` (ou `@saas` / `@seo` dans OpenCode).

## Agents SEO

Huit subagents sont installés dans `.opencode/agents/` (OpenCode) et `.claude/agents/` (Claude Code) :

- `coordinateur-seo`
- `seo-technique-fondations`
- `seo-strategie-mots-cles`
- `seo-contenu-onpage-geo`
- `seo-maillage-interne`
- `seo-autorite-offpage`
- `seo-local`
- `seo-analyste-pilotage`

Sources de la collection : `agents-seo-collectif(1)/agents-seo-collectif/`.

## Fichiers de suivi

- `docs/saas/` : brief, décisions, journal, risques, checklist readiness, registre légal, registre des accès, runbook incident, matrice concurrents.
- `docs/seo/agent-memory/` : mémoire durable des agents SEO (décisions, apprentissages).
- `docs/seo/handoff-produit.md` : contexte produit transmis au skill SEO.

## Règles

- Ne jamais demander, afficher ni committer de secret (mot de passe, clé API, token, OTP, numéro de carte).
- Aucune dépense, publication, modification de production, transaction réelle ou action externe à fort impact sans autorisation explicite du propriétaire.
- Ne rien inventer : données, chiffres, avis, identité légale, API ou garanties. Distinguer faits, hypothèses, recommandations et décisions.
- Le SEO est hors périmètre de `/saas` et relève de `/seo`.
- Les agents ne s'entraînent pas ; capitaliser via les registres versionnés uniquement.
