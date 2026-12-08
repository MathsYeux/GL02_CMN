# Adom — traitement des plannings d'interventions

Outil en ligne de commande pour les chefs de secteur de l'association d'aide au maintien à domicile **Adom** : lecture des plannings PlanInfo (`.pla`), détection des conflits, plannings par domicile et par intervenant, import / export iCalendar et statistiques.

Projet GL02 (UTT), sujet A, d'après le cahier des charges du groupe Octide (v3.0).

> Projet en cours de développement : les commandes sont déclarées, leur implémentation suit les tickets GitHub.

## Installation

Prérequis : Node.js 26 ou plus récent.

```bash
npm install
npm link          # facultatif : rend la commande « adom » disponible partout
```

Sans `npm link`, remplacer `adom` par `node bin/cli.js` dans les exemples.

## Utilisation

```bash
adom --help                 # liste des commandes
adom <commande> --help      # aide détaillée d'une commande
```

| Commande | Exigence | Rôle |
|---|---|---|
| `conflits` | SPF01 | Détecter les chevauchements entre plannings |
| `exporter` | SPF02 | Exporter le planning d'un intervenant en iCalendar (.ics) |
| `importer` | SPF03 | Importer un planning externe (.pla ou .ics) |
| `planning-domicile` | SPF04 | Afficher le planning hebdomadaire d'un domicile |
| `planning-intervenant` | SPF05 | Afficher le planning hebdomadaire d'un intervenant |
| `modifier` | SPF04 / SPF05 | Modifier des créneaux d'un planning |
| `stats-jour` | SPF06 | Nombre d'intervenants par jour chez un bénéficiaire |
| `stats-semaine` | SPF06 | Nombre d'interventions dans la semaine |

Les fichiers de planning d'une semaine sont rangés dans un même dossier, nommés `<semaine>_Dom_<nom>.pla` (ex. `22_Dom_Jack.pla`). Leur format est décrit dans [docs/FORMATS.md](docs/FORMATS.md) ; un exemple se trouve dans `data/reference/`.

### Consulter le planning d’un domicile

`adom planning-domicile data/reference Jack --semaine 22` affiche les demi-heures occupées chez M. Jack sur les sept jours. Ajoutez `--complet` pour voir les 48 demi-heures et `--intervenant "C. Smith"` pour afficher uniquement la profession des autres intervenants. Chaque case affiche l’intervenant puis sa profession (`C. Smith (Infirmière)`), coupée si la place manque ; le tableau s’adapte à la largeur du terminal. Le point médian `·` indique un créneau libre. Les avertissements sous le tableau signalent les données incomplètes.

### Consulter le planning d’un intervenant

`adom planning-intervenant data/test "C. Smith" --semaine 22` affiche la semaine de l’intervenant, tous domiciles confondus : chaque case indique le bénéficiaire et la profession, et un créneau où il est attendu à deux endroits apparaît en `CONFLIT`. `--liste` donne la même semaine jour par jour, avec les adresses ; `--complet` affiche les 48 demi-heures. Un résumé (nombre d’interventions, durée, domiciles) termine l’affichage.

### Exporter le planning d’un intervenant dans son agenda

`adom exporter data/test "C. Smith" --semaine 22 --annee 2026` crée `sorties/S22_C_Smith.ics`, à importer dans Google Calendar, Thunderbird, Zimbra ou tout autre agenda (un événement par intervention, avec l’adresse du domicile). Sans `--annee`, l’année en cours est utilisée, ou la précédente si la semaine n’est pas encore arrivée. `-o fichier.ics` choisit le fichier de sortie ; `--plateforme` est accepté pour information, le format iCalendar convenant à tous les agendas.

### Modifier un planning

`adom modifier data/test Dupont --semaine 22 --jour mardi --debut 18:00 --fin 19:00 --intervention "Aide ménagère (M. Leroy)"` place une intervention sur une plage de créneaux (l’heure de fin est exclue) ; `--vider` libère la plage. Le fichier `.pla` est réécrit après une sauvegarde `<fichier>.bak`. Une modification qui créerait un conflit est refusée avec le rapport du conflit, sauf avec `--forcer`. Avec `--en-tant-que "C. Smith"`, seuls les créneaux libres et ceux de cet intervenant sont modifiables.

### Importer un planning externe

- `adom importer agenda.ics data/test --intervenant "C. Smith" --semaine 22` : importe l’agenda d’un intervenant (export de Google Calendar, Thunderbird, Zimbra…). Il est rangé dans `data/test/externes/` et ses événements deviennent des **indisponibilités**, prises en compte par `conflits`, `planning-intervenant` et `modifier`.
- `adom importer 22_Dom_Martin.pla data/test --semaine 22` : vérifie un planning de domicile (format et semaine attendue) puis le copie dans le dossier.

Un fichier existant n’est remplacé qu’avec `--ecraser`. Après l’import, les conflits de la semaine sont affichés.

### Statistiques d’activité

- `adom stats-jour data/test Dupont --semaine 22` : nombre d’intervenants différents chaque jour chez un bénéficiaire, avec leurs noms.
- `adom stats-semaine data/test --semaine 22 --par intervenant` : nombre d’interventions de la semaine, au total (`--par total`, par défaut), par domicile ou par intervenant. Une intervention correspond à des créneaux consécutifs du même intervenant le même jour.

Si une case d’un planning utilisé est incomplète, la commande s’arrête avec le message « Données manquantes dans le fichier, veuillez le vérifier et le compléter. », suivi du fichier et de la ligne. Avec `--graphique sorties/dupont.svg`, les deux commandes enregistrent aussi un graphique en barres (SVG, à ouvrir dans un navigateur ou à insérer dans un rapport) : jours dans l’ordre pour `stats-jour`, barres triées par nombre pour `stats-semaine`.

## Tests

```bash
npm test               # tous les tests (Jasmine)
npm run test:integration   # seulement le scénario de bout en bout et les codes de sortie
npm run couverture     # tests + couverture de code (rapport dans coverage/)
```

## Choix techniques

- **Node.js 26** : version *Active LTS* depuis octobre 2026, la plus récente branche recommandée pour la production, avec un support de sécurité jusqu'en avril 2029. Le cahier des charges impose JavaScript (SPNF02) sans fixer de version : nous prenons la dernière version stable à support long.
- **Modules ES** (`"type": "module"`) : Vega et Vega-Lite 6 ne sont distribués qu'en ESM.
- **@caporal/core** : déclaration des commandes, options, validation et aide de la CLI.
- **Jasmine** : tests unitaires.
- **Vega / Vega-Lite** : graphiques des statistiques (SPF06), exportés en SVG.

## Documentation

- [docs/FORMATS.md](docs/FORMATS.md) : formats `.pla` et `.ics`, grammaires ABNF corrigées
- [docs/ECARTS.md](docs/ECARTS.md) : écarts avec le cahier des charges, leur justification et leur statut
- [CONTRIBUTING.md](CONTRIBUTING.md) : organisation du travail, conventions

## Auteurs

Groupe CMN : MathsYeux (chef de groupe), nathVL, Nanmegni-nyami-orlin-cabrel.
