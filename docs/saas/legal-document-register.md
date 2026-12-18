# Registre des documents juridiques

> Mise à jour : 2026-12-18. **Tous les documents sont des brouillons de travail** contenant des placeholders visibles (`[[À CONFIRMER : …]]`). Aucun n'a été validé par un professionnel du droit ni publié comme version contractuelle définitive.
>
> Réécriture du 2026-12-18 : style court et opérationnel inspiré de numerovirtuelsms.com (pages pratiques, phrases directes, listes « En bref »), avec des formulations originales adaptées au service eSIM de TrekSIM. Les textes ne sont pas copiés du site de référence. Les deux placeholders prioritaires à remplacer par le propriétaire sont `[[À CONFIRMER : nom de l'entreprise]]` et `[[À CONFIRMER : e-mail du support]]`.

## Vue d'ensemble

| Document | Version / date | Langue | Marchés | Emplacement / URL | Statut | Validé par | Date validation |
|---|---|---|---|---|---|---|---|
| Mentions légales | brouillon 2026-12-18 | FR | à confirmer (H-001) | `app/legal/mentions-legales.md` — `GET /legal/mentions-legales` | brouillon | — | — |
| Conditions générales de vente | brouillon 2026-12-18 (`TERMS_VERSION`) | FR | à confirmer | `app/legal/cgv.md` — `GET /legal/cgv` | brouillon | — | — |
| Conditions d'utilisation (CGU) | — | — | — | Non distinctes : CGV + politique d'usage acceptable | non applicable en l'état | — | — |
| Politique de confidentialité | brouillon 2026-12-18 | FR | à confirmer | `app/legal/confidentialite.md` — `GET /legal/confidentialite` | brouillon | — | — |
| Politique cookies / consentement | brouillon 2026-12-18 | FR | à confirmer | `app/legal/cookies.md` — `GET /legal/cookies` | brouillon | — | — |
| Remboursement / annulation | brouillon 2026-12-18 | FR | à confirmer | `app/legal/remboursement.md` — `GET /legal/remboursement` | brouillon | — | — |
| Politique d'usage acceptable | brouillon 2026-12-18 | FR | à confirmer | `app/legal/usage-acceptable.md` — `GET /legal/usage-acceptable` | brouillon | — | — |
| Suppression / export des données | à rédiger | — | — | Droit mentionné dans la politique de confidentialité ; suppression sur demande auprès du support, pas de procédure outillée | à faire | — | — |
| DPA / sous-traitance | brouillon 2026-12-18 | FR | à confirmer | `app/legal/dpa.md` — route technique `/legal/dpa` définie mais non liée dans le footer (document B2B) | brouillon | — | — |

**Volume** : 358 lignes de Markdown ; **55 occurrences** de `[[À CONFIRMER : …]]` (30 formulations distinctes) réparties ainsi :
mentions légales 11, CGV 11, confidentialité 12, cookies 1, remboursement 5, usage acceptable 2, DPA 13.
Dont 15 occurrences des deux placeholders prioritaires : `nom de l'entreprise` (4) et `e-mail du support` (11).

## Faits vérifiés et sources

| Fait | Valeur / source | Source (URL, date) | Document(s) concerné(s) |
|---|---|---|---|
| Identité de l'éditeur | `[[À CONFIRMER]]` — nom d'entreprise à fournir par le propriétaire | — | Tous |
| Adresse / immatriculation / pays | `[[À CONFIRMER]]` — à fournir avec l'identité | — | Mentions légales, CGV, confidentialité, DPA |
| Hébergeur | Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (site actuellement déployé sur Vercel) | `docs/saas/deploiement-vercel.md` | Mentions légales, confidentialité, DPA |
| Contact | `[[À CONFIRMER : e-mail du support]]` — adresse à fournir par le propriétaire (variables `SUPPORT_EMAIL`, `LEGAL_CONTACT_EMAIL` disponibles) | `.env.example` | Tous |
| Sous-traitants | `[[À CONFIRMER]]` : paiement (Stripe et/ou autre), fournisseur eSIM (Airalo et/ou autre), hébergeur, service d'e-mail | `architecture.md` | Confidentialité, DPA |
| Transferts hors juridiction | `[[À CONFIRMER]]` — dépend du choix d'hébergeur et de prestataires | — | Confidentialité, DPA |
| Durées de conservation | `[[À CONFIRMER]]` — aucun délai validé | — | Confidentialité |
| Cookies / traceurs | Cookies techniques uniquement : session `treksim_session` (HttpOnly, 30 j par défaut), CSRF `treksim_csrf` (double-submit) ; aucun analytics | `src/config.js`, `src/app.js` | Cookies, Confidentialité |
| Base légale | `[[À CONFIRMER]]` — rédaction à valider | `legal/confidentialite.md` | Confidentialité |
| Fonctionnalités du service | Commande eSIM, paiement unique, livraison QR/LPA, support, compte optionnel | `architecture.md` ; code testé | CGV, Remboursement |
| Version des conditions acceptées | `TERMS_VERSION = '2026-12-18'` | `src/config.js` | CGV |
| Droit de rétractation / contenu numérique | `[[À CONFIRMER]]` — rédaction prudentielle, à faire valider | `legal/cgv.md`, `legal/remboursement.md` | CGV, Remboursement |
| DPO | `[[À CONFIRMER]]` — aucun DPO désigné | — | Confidentialité, DPA |

## Champs à confirmer (placeholders)

| Placeholder (regroupé) | Pourquoi ce fait est requis | Document(s) | Propriétaire | Échéance |
|---|---|---|---|---|
| Dénomination légale, forme juridique, capital | Identification de l'éditeur | Mentions légales, CGV | Propriétaire | avant revue juridique |
| RCS/SIREN/numéro d'entreprise, ville, TVA intracom. | Identification et mentions obligatoires | Mentions légales, CGV | Propriétaire | avant revue juridique |
| Adresse complète, e-mail professionnel (contact, réclamation, droits) | Contact légal et droits des personnes | Tous | Propriétaire | avant revue juridique |
| Responsable de la publication | Mentions légales | Mentions légales | Propriétaire | avant revue juridique |
| Hébergeur (nom, raison sociale, adresse, téléphone, pays/région des serveurs) | Mentions légales et confidentialité | Mentions légales, Confidentialité, DPA | Propriétaire | après choix hébergement |
| Prestataires de paiement et fournisseur eSIM, service d'e-mail | Sous-traitance et transferts | CGV, Confidentialité, DPA | Propriétaire | après choix des comptes |
| Durées de conservation et de suppression par catégorie | Obligation d'information | Confidentialité, DPA | Propriétaire + juriste | avant revue juridique |
| DPO (nom/contact ou mention « non désigné ») | Information et DPA | Confidentialité, DPA | Propriétaire | avant revue juridique |
| Autorité de contrôle compétente, droit applicable, juridictions, médiateur | Conformité consommation et RGPD | Mentions légales, CGV, Remboursement | Juriste | revue juridique |
| Régime TVA, mentions TTC/HT, prix | Information précontractuelle | CGV | Propriétaire + comptable | avant lancement |
| Modalités de rétractation, référence légale, formulaire type | Conformité droit de rétractation (eSIM/contenu numérique) | CGV, Remboursement | Juriste | revue juridique |
| Règle applicable aux mineurs | Conditions d'accès au service | Confidentialité/CGV | Juriste | revue juridique |
| Durées/délais de remboursement et de mise à disposition | Promesses contractuelles | CGV, Remboursement | Propriétaire | avant lancement |
| Garanties, encadrement des transferts, évaluation d'impact, mécanisme de consentement | Conformité RGPD | Confidentialité, DPA, Cookies | Juriste | revue juridique |
| Seuils d'usage raisonnable par offre | Politique d'usage | Usage acceptable | Propriétaire | avant lancement |
| Plafond de responsabilité, délais de notification, audit, politique de sécurité, langues/version faisant foi | Clauses B2B / DPA | CGV, DPA | Propriétaire + juridique | après choix de la clientèle B2B (souvent non applicable en B2C) |

## Points nécessitant validation humaine/juridique

| Point | Risque | Recommandation | Responsable | Statut |
|---|---|---|---|---|
| Identité et pays d'établissement inconnus | Textes inadaptés au droit applicable, mentions obligatoires manquantes | Définir pays d'établissement et structure juridique avant tout lancement | Propriétaire | ouvert |
| Droit de rétractation pour un eSIM (contenu numérique / service exécuté immédiatement) | Réclamations, sanctions, remboursements indus | Faire qualifier le service et rédiger l'exception/accord préalable exprès | Juriste | ouvert |
| Qualification du fournisseur eSIM (sous-traitant vs autre) et transferts hors UE (Airalo/US, Stripe) | Non-conformité RGPD chapitre V | Cartographier les flux réels après choix fournisseurs, documenter les garanties | Juriste / propriétaire | ouvert |
| Cookies et mesure d'audience futures | Consentement requis si traceurs non essentiels | Maintenir l'absence de traceurs ou ajouter une CMP conforme | Propriétaire | surveillé |
| Mentions prix, TVA et facturation | Information précontractuelle inexacte | Valider régime TVA et mentions avec un comptable | Propriétaire / comptable | ouvert |
| Médiateur de la consommation | Obligation d'information et de recours | Adhérer au médiateur compétent et publier ses coordonnées | Propriétaire | ouvert |
| DPA B2B (souvent non applicable en B2C) | Document inutile ou incomplet | Ne publier que si une offre B2B est lancée | Propriétaire | en attente |
| Durées de conservation | Conservation excessive ou insuffisante | Fixer une politique par catégorie (commandes, tickets, journaux, sessions) | Propriétaire / juriste | ouvert |
| Textes présentés comme validés | Pratique commerciale trompeuse | Ne pas retirer les placeholders avant validation ; mention « brouillon » côté interne | Agent / propriétaire | maîtrisé (non publié) |

> Ces textes ne constituent pas un avis juridique certifié. L'approbation de mise en ligne est distincte et relève du propriétaire.

## Cohérence code ↔ textes (vérifiée par lecture le 2026-12-18)

| Traitement réel (fichier/config) | Décrit dans | Vérifié le | Écart |
|---|---|---|---|
| Compte client : e-mail, mot de passe haché scrypt, rôle, dates (`users`) | Confidentialité (données collectées) | 2026-12-18 | OK pour le principe ; base légale et durées à confirmer |
| Sessions : hash de jeton, IP hashée SHA-256, user-agent tronqué, expiration 30 j (`sessions`) | Confidentialité, Cookies | 2026-12-18 | OK ; durée exacte à confirmer |
| Cookies `treksim_session` (HttpOnly, SameSite=Lax, Secure en prod) et `treksim_csrf` | Cookies | 2026-12-18 | OK — nécessaire au fonctionnement, pas de traceur |
| Aucune bannière de consentement | Cookies | 2026-12-18 | OK en l'état (cookies techniques uniquement) ; à revoir si analytics |
| Commandes : e-mail, offre, montant, devise, référence, token de suivi, provider (`orders`) | Confidentialité, CGV | 2026-12-18 | OK ; durée de conservation à confirmer |
| Paiements et événements webhook chez Stripe (ou fixture en démo) | Confidentialité, CGV, DPA | 2026-12-18 | Prestataire réel non choisi → placeholder ; Stripe non configuré |
| Livraison eSIM chiffrée AES-256-GCM ; instructions et LPA (`esims`) | Confidentialité, DPA | 2026-12-18 | OK ; fournisseur réel et localisation à confirmer |
| Tickets de support : e-mail, message, statut, priorité (`support_tickets`) | Confidentialité | 2026-12-18 | OK ; durée à confirmer |
| Journal d'audit sans secrets (`audit_logs`) | Confidentialité | 2026-12-18 | OK ; durée à confirmer |
| Journaux serveur JSON (méthode, chemin, statut, latence, erreurs sans secrets) | Confidentialité | 2026-12-18 | OK ; durée et hébergement des logs à confirmer |
| Aucun e-mail transactionnel envoyé, aucune newsletter | Confidentialité, Cookies | 2026-12-18 | OK — cohérent avec l'absence de consentement marketing |
| Liens footer vers 6 documents (`/legal/mentions-legales`, `/legal/cgv`, `/legal/confidentialite`, `/legal/cookies`, `/legal/remboursement`, `/legal/usage-acceptable`) ; DPA non lié | Mentions légales, CGV | 2026-12-18 | Écart volontaire : DPA = document B2B, à lier si besoin ; page `/legal/dpa` reste accessible par URL directe |
| Case d'acceptation des CGV au checkout et à l'inscription (`terms_required`, `TERMS_VERSION`) | CGV | 2026-12-18 | OK ; version des CGV à gérer lors des mises à jour |
| Aucune limite d'âge ni vérification d'âge | Confidentialité (règle mineurs) | 2026-12-18 | Non implémenté ; règle à définir (placeholder) |
| Remboursement : flux admin tracé, pas de formulaire public dédié | Remboursement | 2026-12-18 | Le texte décrit une demande par e-mail/support ; le support est le canal existant, à confirmer |
| Transferts hors juridiction : hébergement et sous-traitants non choisis | Confidentialité, DPA | 2026-12-18 | Non déterminé (placeholders) |
| Aucun profilage, aucune publicité, aucun analytics | Confidentialité, Cookies | 2026-12-18 | OK |
