# Contribuer

## Mise en route

```bash
git clone https://github.com/MathsYeux/GL02_CMN.git
cd GL02_CMN
npm install
npm test
```

Version de Node : **26** (voir `.nvmrc`). Avec nvm : `nvm install 26 && nvm use 26`.

## Travailler sur un ticket

1. Prendre un ticket qui vous est assigné, dont les dépendances sont fusionnées.
2. Partir d'un `main` à jour et créer une branche par ticket :

   ```bash
   git checkout main
   git pull
   git checkout -b feat/E02-export-ics      # feat/<ID du ticket>-<description-courte>
   ```

3. Faire de petits commits avec un message court à l'impératif : `Ajoute l'échappement des textes ics`.
4. Avant de demander une relecture : `npm test` doit passer.
5. Pousser (`git push -u origin feat/E02-export-ics`) et ouvrir une Pull Request vers `main`.
   - Titre : celui du ticket.
   - Description : ce qui a été fait, comment le tester, captures si utile, et **`Closes #<numéro du ticket>`** pour fermer le ticket automatiquement à la fusion.
6. MathsYeux relit et fusionne. Les corrections demandées se font sur la même branche (de nouveaux commits suffisent).

En cas de doute, demander sur le ticket plutôt que de rester bloqué.

## Conventions de code

- **Identifiants en français**, pour coller au vocabulaire du cahier des charges : `beneficiaire`, `intervenant`, `creneau`…
- Modules ES (`import` / `export`), extension `.js`.
- Une commande de la CLI = un fichier dans `src/cli/commandes/`.
- Les erreurs prévues (fichier invalide, nom inconnu, mauvaise option…) lèvent une sous-classe de `ErreurAdom` (`src/modele/erreurs.js`) : la CLI affiche alors un message propre au lieu d'une pile d'appels.
- Les fonctions de calcul sont **pures** (pas d'affichage, pas d'accès disque) ; l'affichage et les fichiers sont gérés dans les commandes. C'est ce qui les rend faciles à tester.
- JSDoc sur toutes les fonctions exportées.
- Ne pas recoder ce qui existe : voir `src/pla/index.js` et `src/modele/index.js`.

## Tests

- Jasmine, fichiers `spec/**/*.spec.js`, même arborescence que `src/`.
- `npm test` lance tous les tests, `npm run couverture` affiche la couverture (rapport HTML dans `coverage/`).
- `spec/outils/fabrique.js` construit des fichiers `.pla` de test en quelques lignes.
