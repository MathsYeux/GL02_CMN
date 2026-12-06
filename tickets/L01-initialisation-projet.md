## Contexte

Avant que quiconque ne code, le dépôt doit avoir une structure commune, les dépendances installées et une commande de test qui fonctionne. Ce ticket bloque tous les autres.

## Objectif

Initialiser le projet Node.js avec Jasmine, `@caporal/core` et Vega-Lite, fixer les conventions de travail et mettre en place l'intégration continue.

## Travail à faire

- [ ] `npm init` avec :
  - `"type": "module"` (Vega et Vega-Lite v6 sont distribués en ESM uniquement : on passe tout le projet en ESM)
  - `"engines": { "node": ">=26" }` et un fichier `.nvmrc` contenant `26`
  - `"bin": { "adom": "bin/cli.js" }`
  - scripts : `"test": "jasmine"`, `"start": "node bin/cli.js"`
- [ ] Dépendances : `@caporal/core`, `vega`, `vega-lite` ; dépendance de dev : `jasmine`
- [ ] `npx jasmine init`, puis dans `spec/support/jasmine.json` : `"spec_files": ["**/*.spec.js"]`
- [ ] Import de Caporal en ESM : le paquet est en CommonJS, et l'export nommé `import { program }` **échoue** (vérifié). Il faut écrire `import caporal from '@caporal/core'; const { program } = caporal;`. Vega 6 / Vega-Lite 6 s'importent normalement (`import * as vega from 'vega'`).
- [ ] Arborescence :

```
bin/cli.js
src/pla/            parseur et sérialiseur .pla
src/modele/         modèle de données, utilitaires de temps, erreurs
src/cli/commandes/  un fichier par commande
src/conflits/       SPF01
src/vues/           SPF04 / SPF05
src/import/         SPF03
src/export/         SPF02
src/stats/          SPF06
spec/               tests Jasmine (même arborescence que src/)
data/reference/     fichier(s) .pla de référence
data/test/          jeu de données de test
docs/               FORMATS.md, ECARTS.md
```

- [ ] `.gitignore` (`node_modules/`, `sorties/`, `*.bak`), `.editorconfig` (UTF-8, indentation 2 espaces, LF)
- [ ] `CONTRIBUTING.md` :
  - une branche par ticket : `feat/<ID>-description-courte` (ex. `feat/E02-export-ics`)
  - commits courts à l'impératif (`Ajoute l'export ics`)
  - une PR par ticket, description qui contient `Closes #<numéro>`, relue par MathsYeux avant fusion
  - `npm test` doit passer avant de demander une relecture
  - identifiants du code en français, pour coller au vocabulaire métier du CDC
- [ ] GitHub Actions `.github/workflows/tests.yml` : `npm ci` puis `npm test` sous Node 26 à chaque push et chaque PR
- [ ] Un test d'exemple dans `spec/` qui passe
- [ ] Dans le README, une section « Choix techniques » qui justifie Node 26 : c'est la version Active LTS depuis octobre 2026, la dernière branche stable recommandée pour la production, avec un support de sécurité jusqu'en avril 2029

## Critères d'acceptation

- `npm install` puis `npm test` passent sur une machine propre
- `node bin/cli.js --help` affiche l'aide (même vide)
- la CI est verte sur `main`
