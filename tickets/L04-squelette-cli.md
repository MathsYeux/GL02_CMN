## Contexte

Pour que chacun puisse brancher sa commande sans se marcher dessus (et sans conflits Git dans `bin/cli.js`), la CLI est déclarée dès le départ. Chaque commande vit dans son propre fichier.

Dépend de : {{L01}}

## Travail à faire

- [ ] `bin/cli.js` : crée le `program` Caporal, nom `adom`, version tirée du `package.json`, puis appelle `enregistrer(program)` de chaque fichier de `src/cli/commandes/`
- [ ] Un fichier par commande, qui exporte `enregistrer(program)` et dont l'action lève pour l'instant `new Error('Non implémenté')` :

| Fichier | Commande | Ticket |
|---|---|---|
| `conflits.js` | `conflits <dossier> --semaine <n> [--annee <a>] [--json]` | {{L05}} |
| `planning-domicile.js` | `planning-domicile <dossier> <beneficiaire> --semaine <n> [--complet] [--intervenant <nom>]` | {{M01}} |
| `planning-intervenant.js` | `planning-intervenant <dossier> <intervenant> --semaine <n> [--annee <a>] [--complet] [--liste]` | {{M02}} |
| `modifier.js` | `modifier <dossier> <beneficiaire> --semaine <n> --jour <j> --debut <hh:mm> --fin <hh:mm> (--intervention "<Profession (I. Nom)>" \| --vider) [--en-tant-que <nom>] [--forcer]` | {{M03}} |
| `importer.js` | `importer <fichier> <dossier> [--intervenant <nom>] [--semaine <n>] [--annee <a>] [--ecraser]` | {{M04}} |
| `exporter.js` | `exporter <dossier> <intervenant> --semaine <n> [--annee <a>] [--plateforme <p>] [-o <fichier>]` | {{E02}} |
| `stats-jour.js` | `stats-jour <dossier> <beneficiaire> --semaine <n> [--graphique <fichier.svg>]` | {{E03}} / {{E04}} |
| `stats-semaine.js` | `stats-semaine <dossier> --semaine <n> [--par total\|domicile\|intervenant] [--graphique <fichier.svg>]` | {{E03}} / {{E04}} |

- [ ] Validateurs communs dans `src/cli/options.js` : `--semaine` entier de 1 à 53, `--annee` entier sur 4 chiffres (par défaut `anneeParDefaut`), `--jour` parmi `JOURS`
- [ ] Gestion d'erreur centrale : une `ErreurAdom` affiche `Erreur : <message>` en rouge et renvoie le code de sortie 1 ; toute autre erreur affiche la pile (bug)
- [ ] Une description en français et au moins un exemple dans l'aide de chaque commande

## Critères d'acceptation

- `node bin/cli.js --help` liste les 8 commandes
- `node bin/cli.js conflits data --semaine 99` affiche une erreur de validation propre
- ajouter une commande ne demande de toucher que son propre fichier
