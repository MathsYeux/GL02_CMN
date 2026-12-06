# Tickets GL02_CMN — logiciel de plannings Adom (CDC Octide, sujet A)

18 tickets. Les références `{{L03}}` dans les fichiers sont remplacées par les vrais numéros d'issue (`#4`…) quand le script `creer-issues.ps1` crée les tickets.

## Répartition

| Membre | Rôle | Tickets |
|---|---|---|
| **MathsYeux** | chef de groupe, lead dev | L01 à L10 : socle, SPF01, tous les tests, écarts, livraison, relecture des PR |
| **nathVL** | partie « moyenne » | M01 SPF04, M02 SPF05, M03 modification, M04 SPF03 (import et parseur ics) |
| **Nanmegni-nyami-orlin-cabrel** | partie « simple », tickets très guidés | E01 jeu de données, E02 SPF02 export ics, E03 et E04 SPF06 stats et graphiques |

## Ordre et dépendances

```mermaid
graph LR
  L01 --> L02 --> L03
  L01 --> L04
  L02 --> E01
  L03 & L04 --> L05
  L03 & L04 --> M01 & M02 & E02 & E03
  L05 --> M03 & M04
  E03 --> E04
  E02 & E03 & E04 --> L06
  M01 & M02 & M03 & M04 --> L07
  L06 & L07 --> L08 --> L10
  L02 --> L09 --> L10
```

**Phase 1 — Socle** (bloquant, à faire en premier par le lead) : L01, L02, L04, puis L03. Pendant ce temps, Nanmegni fait **E01** dès que L02 est fusionné, et Nathan lit le CDC, `docs/FORMATS.md` et relit L02.

**Phase 2 — Fonctionnalités** (en parallèle) : L05 ; M01 → M02 → M03 → M04 ; E02 → E03 → E04.

**Phase 3 — Qualité et livraison** : L06, L07 (au fur et à mesure que les PR arrivent), L08, L09, L10.

## Décisions prises (rappel)

- Format `.pla` : choisi par l'équipe (grille 48 × 7 proposée dans L02), fichier de référence à créer
- ABNF `.ics` : corrigée selon la RFC 5545, écarts signalés
- Année : option `--annee`, avec par défaut l'année en cours, ou l'année précédente si la semaine n'est pas encore arrivée
- Connexion, sécurité, base des bénéficiaires, notifications : hors périmètre, justifié dans L09
- Temps de trajet : non géré
- Stack : Node 26 (LTS actif), ESM, Jasmine, @caporal/core, Vega / Vega-Lite 6

## Créer les issues sur GitHub

Prérequis : [GitHub CLI](https://cli.github.com/) installée et `gh auth login` fait. Pour que l'assignation fonctionne, Nathan et Nanmegni doivent avoir **accepté l'invitation de collaborateur** sur le dépôt (sinon le ticket est créé sans assignation et le script le signale).

```powershell
cd <dossier contenant ces fichiers>
.\creer-issues.ps1 -DryRun     # affiche ce qui serait créé, sans rien créer
.\creer-issues.ps1             # crée les labels et les 18 issues
```

Si PowerShell refuse d'exécuter le script : `powershell -ExecutionPolicy Bypass -File .\creer-issues.ps1`.

Le script peut être relancé sans risque : une issue qui existe déjà (même titre) n'est pas recréée, seul son contenu est mis à jour.
