# Adom — traitement des plannings d'interventions

Outil en ligne de commande pour les chefs de secteur de l'association d'aide au maintien à domicile **Adom**. Il lit les plannings hebdomadaires de PlanInfo (`.pla`), détecte les conflits entre plannings, affiche les plannings par domicile et par intervenant, permet de les modifier, importe et exporte des agendas iCalendar (`.ics`) et produit des statistiques, en texte et en graphique.

Projet GL02 (UTT), sujet A, d'après le cahier des charges du groupe Octide (v3.0). Version **1.0.0**.

## Sommaire

- [Installation](#installation)
- [Démarrage rapide](#démarrage-rapide)
- [Commandes](#commandes)
- [Codes de sortie](#codes-de-sortie)
- [Fichiers de données](#fichiers-de-données)
- [Traçabilité des exigences](#traçabilité-des-exigences)
- [Tests](#tests)
- [Choix techniques](#choix-techniques)
- [Documentation](#documentation)
- [Auteurs](#auteurs)

## Installation

Prérequis : **Node.js 26** ou plus récent ([nodejs.org](https://nodejs.org/)), et npm, fourni avec Node.

```bash
git clone https://github.com/MathsYeux/GL02_CMN.git
cd GL02_CMN
npm install
npm link          # facultatif : rend la commande « adom » disponible partout
```

Sans `npm link`, remplacer `adom` par `node bin/cli.js` dans les exemples ci-dessous.

```bash
adom --help                 # liste des commandes
adom <commande> --help      # aide détaillée d'une commande, avec des exemples
```

## Démarrage rapide

Le dossier `data/test/` contient un jeu de données complet : 5 domiciles en semaine 22 et 2 en semaine 23 (voir `data/test/README.md`). Comme `modifier` et `importer` écrivent dans le dossier des plannings, travaillez sur une **copie** :

```bash
cp -r data/test essai                      # Linux, macOS, Git Bash
Copy-Item -Recurse data/test essai         # Windows PowerShell
```

Puis, par exemple :

```bash
adom conflits essai --semaine 22
adom planning-intervenant essai "C. Smith" --semaine 22 --liste
adom stats-semaine essai --semaine 22 --par intervenant --graphique sorties/interventions.svg
```

Les exemples qui suivent enchaînent ces commandes sur la copie `essai`, dans l'ordre : les sorties montrées sont celles réellement obtenues.

## Commandes

| Commande | Exigence | Rôle |
|---|---|---|
| [`conflits`](#conflits--détecter-les-conflits-spf01) | SPF01 | Détecter les conflits entre les plannings d'une semaine |
| [`planning-domicile`](#planning-domicile--planning-dun-domicile-spf04) | SPF04 | Afficher le planning hebdomadaire d'un domicile |
| [`planning-intervenant`](#planning-intervenant--planning-dun-intervenant-spf05) | SPF05 | Afficher le planning hebdomadaire d'un intervenant, tous domiciles confondus |
| [`importer`](#importer--importer-un-planning-externe-spf03) | SPF03 | Importer un planning de domicile (`.pla`) ou l'agenda d'un intervenant (`.ics`) |
| [`modifier`](#modifier--modifier-un-planning-spf04-spf05) | SPF04, SPF05 | Placer ou libérer des créneaux, en refusant les conflits |
| [`exporter`](#exporter--exporter-vers-un-agenda-spf02) | SPF02 | Exporter le planning d'un intervenant en iCalendar |
| [`stats-jour`, `stats-semaine`](#stats-jour-et-stats-semaine--statistiques-spf06) | SPF06 | Statistiques d'activité, en texte et en graphique SVG |

Toutes les commandes prennent un **dossier de plannings** et une **semaine** (`--semaine`, numéro ISO 8601 de 1 à 53). Les noms de bénéficiaires et d'intervenants sont reconnus sans tenir compte de la casse ni des accents (`dupont`, `M. Dupont`, `c. smith`…). `--annee` n'est utile que lorsque des dates réelles interviennent (agendas `.ics`) ; sans elle, c'est l'année en cours, ou la précédente si la semaine n'est pas encore arrivée.

### `conflits` : détecter les conflits (SPF01)

Un conflit, c'est un intervenant attendu dans deux domiciles en même temps, ou planifié pendant une indisponibilité de son agenda externe importé.

```console
$ adom conflits essai --semaine 22
3 conflits détectés pour la semaine 22 :

Conflit détecté : Jour : lundi / Horaire : 09h00-10h00 / Intervenant : C. Smith / Bénéficiaires : M. Dupont et Mme Martin / Type : chevauchement d'interventions pour un même intervenant
Conflit détecté : Jour : mercredi / Horaire : 10h30-11h00 / Intervenant : S. David / Bénéficiaires : M. Bernard et Mme Martin / Type : chevauchement d'interventions pour un même intervenant
Conflit détecté : Jour : vendredi / Horaire : 14h00-14h30 / Intervenant : L. Petit / Bénéficiaires : M. Bernard et M. Moreau / Type : chevauchement d'interventions pour un même intervenant
```

`--json` donne le même rapport pour un autre programme. Le code de sortie vaut **2** s'il y a au moins un conflit, ce qui permet d'automatiser la vérification (script, tâche planifiée).

### `planning-domicile` : planning d'un domicile (SPF04)

```console
$ adom planning-domicile essai Dupont --semaine 22
Planning semaine 22 — M. Dupont — 10, rue de la Paix, 10000 Troyes
Heure | lundi         | mardi         | mercredi      | jeudi         | vendredi       | samedi         | dimanche
08h00 | ·             | ·             | C. Smith (In… | ·             | ·              | ·              | ·
08h30 | ·             | ·             | C. Smith (In… | ·             | ·              | ·              | M. Picard (In…
09h00 | C. Smith (In… | ·             | ·             | ·             | ·              | K. Robert (Te… | ·
…
```

Chaque case affiche l'intervenant puis sa profession, coupée si la place manque (le tableau s'adapte à la largeur du terminal) ; `·` indique un créneau libre. Seules les lignes occupées sont affichées, sauf avec `--complet` (48 demi-heures). `--intervenant "C. Smith"` donne la vue de cet intervenant : ses créneaux en clair, ceux des autres réduits à `occupé (profession)`.

### `planning-intervenant` : planning d'un intervenant (SPF05)

Le planning d'un intervenant est **calculé** à partir de tous les domiciles de la semaine : il est donc toujours à jour.

```console
$ adom planning-intervenant essai "C. Smith" --semaine 22 --liste
Planning semaine 22 — C. Smith
Lundi
  09h00-10h00  CONFLIT : M. Dupont / Mme Martin
Mardi
  (aucune intervention)
Mercredi
  08h00-09h00  Infirmière chez M. Dupont — 10, rue de la Paix, 10000 Troyes
…
Samedi
  08h30-09h00  Infirmière chez Mme Laurent — 18, impasse des Roses, 10000 Troyes
Dimanche
  (aucune intervention)
Total : 4 interventions (3 h 30) chez 3 domiciles, dont 1 conflit (voir « adom conflits »).
```

Sans `--liste`, la même semaine s'affiche en grille (avec `--complet` pour les 48 demi-heures). Les indisponibilités importées y apparaissent comme `Indisponible (libellé)`.

### `importer` : importer un planning externe (SPF03)

- **Agenda d'un intervenant (`.ics`)**, exporté de Google Calendar, Thunderbird, Zimbra… Il est rangé dans `<dossier>/externes/<intervenant>.ics`, et ses événements deviennent des **indisponibilités**, prises en compte par `conflits`, `planning-intervenant` et `modifier`. Un exemple est fourni dans `data/exemples/` :

  ```console
  $ adom importer data/exemples/agenda_C_Smith.ics essai --intervenant "C. Smith" --semaine 22 --annee 2026
  Agenda de C. Smith importé : essai/externes/C. Smith.ics (2 événements).
  Indisponibilités de la semaine 22 de 2026 :
    mercredi  08h30-09h30  Cabinet libéral
    vendredi  14h00-16h00  Formation

  4 conflits détectés pour la semaine 22 :
  …
  Conflit détecté : Jour : mercredi / Horaire : 08h30-09h00 / Intervenant : C. Smith / Bénéficiaire : M. Dupont / Type : intervention pendant une indisponibilité externe (Cabinet libéral)
  …
  ```

- **Planning de domicile (`.pla`)** : il est vérifié (format, semaine attendue avec `--semaine`), puis copié dans le dossier. Par exemple, `adom importer data/test/23_Dom_Martin.pla essai --semaine 22` est refusé : semaines incompatibles.

Un fichier déjà présent n'est remplacé qu'avec `--ecraser`. Les heures UTC des agendas sont converties en heure de Paris ; les événements répétés (`RRULE`) ne sont lus qu'à leur première date.

### `modifier` : modifier un planning (SPF04, SPF05)

`--intervention "Profession (I. Nom)"` place une intervention sur une plage (l'heure de fin est exclue), `--vider` la libère. Une modification qui créerait un conflit est **refusée**, sans toucher aux fichiers :

```console
$ adom modifier essai Moreau --semaine 22 --annee 2026 --jour lundi --debut 09:00 --fin 10:00 --intervention "Infirmière (C. Smith)"
Erreur : Modification refusée : elle créerait un conflit.
Conflit détecté : Jour : lundi / Horaire : 09h00-10h00 / Intervenant : C. Smith / Bénéficiaires : M. Moreau, M. Dupont et Mme Martin / Type : chevauchement d'interventions pour un même intervenant
Ajoutez --forcer pour l’appliquer quand même.
```

Avec `--en-tant-que`, seuls les créneaux libres et ceux de cet intervenant sont modifiables (les « cases grisées » du cahier des charges) :

```console
$ adom modifier essai Dupont --semaine 22 --annee 2026 --jour mercredi --debut 08:30 --fin 09:00 --vider --en-tant-que "C. Smith"
Modifié : mercredi 08h30-09h00 chez M. Dupont → créneaux libérés
Fichier mis à jour : essai/22_Dom_Dupont.pla (sauvegarde : 22_Dom_Dupont.pla.bak)
```

Le fichier est réécrit après une sauvegarde `<fichier>.bak`. `--forcer` applique une modification malgré un conflit, en l'affichant.

### `exporter` : exporter vers un agenda (SPF02)

```console
$ adom exporter essai "C. Smith" --semaine 22 --annee 2026
4 interventions exportées dans sorties/S22_C_Smith.ics (semaine 22 de 2026)
```

Le fichier `.ics` (un événement par intervention, avec l'adresse du domicile) s'importe dans Google Calendar, Thunderbird, Zimbra ou tout autre agenda. `-o fichier.ics` choisit le fichier de sortie. `--plateforme` est accepté pour information : le format iCalendar convient à tous les agendas, et une plateforme inconnue reçoit le même fichier avec un message.

### `stats-jour` et `stats-semaine` : statistiques (SPF06)

```console
$ adom stats-jour essai Dupont --semaine 22
Intervenants par jour — M. Dupont — semaine 22
lundi      2  C. Smith, M. Leroy
mardi      1  P. Moreau
…

$ adom stats-semaine essai --semaine 22 --par intervenant --graphique sorties/interventions.svg
Interventions par semaine (intervenant) — semaine 22
L. Petit               6
S. David               5
C. Smith               4
…
Graphique enregistré dans sorties/interventions.svg
```

- `stats-jour` : nombre d'intervenants **différents** chaque jour chez un bénéficiaire.
- `stats-semaine` : nombre d'interventions de la semaine, `--par total` (par défaut), `domicile` ou `intervenant`. Une intervention correspond à des créneaux consécutifs du même intervenant, le même jour, chez le même bénéficiaire.
- `--graphique fichier.svg` enregistre aussi un graphique en barres, à ouvrir dans un navigateur ou à insérer dans un rapport.

Si une case d'un planning utilisé est incomplète, la commande s'arrête avec le message du cahier des charges : « Données manquantes dans le fichier, veuillez le vérifier et le compléter. », suivi du fichier et de la ligne.

## Codes de sortie

| Code | Signification |
|---|---|
| 0 | Succès (pour `conflits` : aucun conflit) |
| 1 | Erreur : fichier invalide ou introuvable, saisie incorrecte, modification refusée… Le message, en français, indique la cause et, si besoin, le fichier et la ligne |
| 2 | `conflits` uniquement : au moins un conflit détecté |

## Fichiers de données

| Emplacement | Contenu |
|---|---|
| `<dossier>/<semaine>_Dom_<nom>.pla` | Planning d'un domicile pour une semaine (format : [docs/FORMATS.md](docs/FORMATS.md)) |
| `<dossier>/externes/<intervenant>.ics` | Agendas importés par `importer` |
| `<fichier>.pla.bak` | Sauvegarde faite par `modifier` avant d'écrire |
| `sorties/` | Exports `.ics` par défaut (ignoré par Git) |
| `data/reference/22_Dom_Jack.pla` | Reproduction de l'annexe du cahier des charges |
| `data/test/` | Jeu de test et son « oracle » (`data/test/README.md`), utilisés par les tests |
| `data/exemples/agenda_C_Smith.ics` | Agenda d'exemple pour essayer `importer` |

## Traçabilité des exigences

Pour chaque exigence du cahier des charges : ce qui y répond, où c'est testé, les écarts éventuels (voir [docs/ECARTS.md](docs/ECARTS.md)) et les tickets concernés.

| Exigence | Réponse | Tests | Écarts | Tickets |
|---|---|---|---|---|
| **SPF01** Conflits entre plannings | `conflits` ; refus dans `modifier` | `spec/conflits/`, `spec/cli/conflits.spec.js`, `spec/donnees/jeu-de-test.spec.js`, `spec/integration/` | E6, E9 | L05 |
| **SPF02** Export vers les agendas personnels | `exporter` | `spec/export/ics.spec.js`, `spec/cli/exporter.spec.js` | E12 | E02, L06 |
| **SPF03** Import des plannings externes | `importer` ; indisponibilités dans `conflits`, `planning-intervenant`, `modifier` | `spec/import/ics.spec.js`, `spec/cli/importer.spec.js`, `spec/integration/` | E13 | M04, L07 |
| **SPF04** Planning hebdomadaire par domicile | `planning-domicile`, `modifier` | `spec/vues/domicile.spec.js`, `spec/vues/tableau.spec.js`, `spec/modification/`, `spec/cli/planning-domicile.spec.js`, `spec/cli/modifier.spec.js` | E3, E6, E7, E8, E11 | M01, M03, L07 |
| **SPF05** Planning hebdomadaire par intervenant | `planning-intervenant`, `modifier --en-tant-que` | `spec/vues/intervenant.spec.js`, `spec/cli/planning-intervenant.spec.js`, `spec/cli/modifier.spec.js` | E4, E7, E8, E10 | M02, M03, L07 |
| **SPF06** Visualisations statistiques | `stats-jour`, `stats-semaine`, `--graphique` | `spec/stats/`, `spec/cli/stats.spec.js`, `spec/donnees/jeu-de-test.spec.js` | E14, E15 | E03, E04, L06 |
| **SPNF01** Compatibilité PlanInfo | Lecture et écriture des `.pla`, lecture tolérante | `spec/pla/`, `spec/donnees/jeu-de-test.spec.js` | E1, E16 | L02, L03, E01 |
| **SPNF02** JavaScript | Node.js 26, modules ES | toute la suite, CI GitHub Actions | E17 | L01 |
| **SPNF03** Ergonomie | Aide et messages en français, noms sans casse ni accents, tableaux adaptés au terminal, codes de sortie | `spec/cli/cli.spec.js`, `spec/cli/options.spec.js`, `spec/integration/` | E18 | L04, M01, M02 |
| **SPNF04** Sécurité des données | Hors périmètre d'un outil local : aucune donnée stockée ni envoyée | — | E5 | L09 |

## Tests

```bash
npm test                   # tous les tests (Jasmine)
npm run test:integration   # seulement l'intégration : scénario complet, codes de sortie, exemples du README
npm run couverture         # tests + couverture de code (rapport dans coverage/)
```

279 tests, dont un scénario d'intégration qui enchaîne toutes les commandes sur une copie du jeu de test, et un test qui rejoue chaque exemple de ce README pour vérifier qu'il donne bien la sortie affichée. Les tests ne modifient jamais `data/test/` et passent quel que soit le fuseau horaire de la machine. Ils tournent automatiquement sur GitHub à chaque push et à chaque pull request.

## Choix techniques

- **Node.js 26** : version *Active LTS* depuis octobre 2026, la plus récente branche recommandée pour la production, avec un support de sécurité jusqu'en avril 2029. Le cahier des charges impose JavaScript (SPNF02) sans fixer de version : nous prenons la dernière version stable à support long.
- **Modules ES** (`"type": "module"`) : Vega et Vega-Lite 6 ne sont distribués qu'en ESM.
- **@caporal/core** : déclaration des commandes, options, validation et aide de la CLI.
- **Jasmine** : tests unitaires et d'intégration ; **c8** pour la couverture.
- **Vega / Vega-Lite** : graphiques des statistiques (SPF06), exportés en SVG.
- **Aucune bibliothèque iCalendar** : la génération et la lecture des `.ics` sont écrites pour le projet (sous-ensemble de la RFC 5545 décrit dans [docs/FORMATS.md](docs/FORMATS.md)).

## Documentation

- [docs/FORMATS.md](docs/FORMATS.md) : formats `.pla` et `.ics`, grammaires ABNF corrigées, lecture tolérante
- [docs/ECARTS.md](docs/ECARTS.md) : écarts avec le cahier des charges, leur justification et leur statut
- [CONTRIBUTING.md](CONTRIBUTING.md) : organisation du travail, conventions de code et de tests
- `tickets/` : énoncés des tickets du projet

## Auteurs

Groupe CMN :

- **MathsYeux** (Mathieu Dessaulx) : chef de groupe et lead dev. Socle (formats, parseur, modèle, CLI), détection des conflits, tests, relectures, documentation et livraison ; a également réalisé M02, M03, M04 et E04.
- **nathVL** (Nathan) : planning d'un domicile (M01).
- **Nanmegni-nyami-orlin-cabrel** (Orlin Cabrel Nanmegni Nyami) : jeu de données de test (E01), export iCalendar (E02), calcul des statistiques (E03).
