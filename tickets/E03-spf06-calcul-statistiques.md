## Contexte

**SPF06** : les chefs de secteur veulent des statistiques pour leurs rapports d'activité :
1. **le nombre d'intervenants différents chaque jour chez un bénéficiaire** ;
2. **le nombre d'interventions dans la semaine** (au total, par domicile ou par intervenant).

Ce ticket ne fait **que les calculs et l'affichage en texte**. Les graphiques viendront dans {{E04}}.

Dépend de : {{L03}}, {{L04}}, et {{E01}} pour vérifier tes résultats (les bons chiffres sont dans `data/test/README.md`)

## Avant de commencer

- Branche : `git checkout main && git pull && git checkout -b feat/E03-stats-calcul`
- Outils déjà prêts ({{L03}}) : `chargerDossier`, `trouverDomicile`, `regrouperInterventions`, `JOURS`, `ErreurDonneesManquantes`
- Rappel : **une intervention = des créneaux qui se suivent, même intervenant, même jour**. `regrouperInterventions` le fait déjà pour toi : 06h30-08h00 donne 1 intervention.

## Commandes

```
adom stats-jour <dossier> <beneficiaire> --semaine <n>
adom stats-semaine <dossier> --semaine <n> [--par total|domicile|intervenant]
```

## Travail à faire

Dans `src/stats/calcul.js` :

- [ ] `intervenantsParJour(planning)` renvoie **toujours les 7 jours dans l'ordre**, même vides :

```js
[
  { jour: 'lundi', nombre: 3, intervenants: ['C. Smith', 'M. Picard', 'S. David'] },
  { jour: 'mardi', nombre: 1, intervenants: ['S. David'] },
  // … jusqu'à dimanche
]
```

  Un intervenant venu deux fois le même jour ne compte qu'**une** fois. Indice : un `Set` évite les doublons (`new Set()`, `.add()`, `.size`).

- [ ] `interventionsParSemaine(plannings, par = 'total')` :
  - `'total'` → `[{ cle: 'Total', nombre: 42 }]`
  - `'domicile'` → `[{ cle: 'M. Jack', nombre: 17 }, …]`
  - `'intervenant'` → `[{ cle: 'C. Smith', nombre: 5 }, …]`
  - trié par `nombre` décroissant, puis par `cle` en ordre alphabétique

- [ ] `verifierDonnees(plannings)` : si un planning a des `anomalies` (par exemple une case `Infirmière` sans nom d'intervenant), lever `new ErreurDonneesManquantes('Données manquantes dans le fichier, veuillez le vérifier et le compléter.')`. Le message est **exactement** celui du CDC ; ajoute à la suite le nom du fichier et la ligne concernée pour aider l'utilisateur.

Dans `src/cli/commandes/stats-jour.js` et `stats-semaine.js` :
- [ ] appeler `verifierDonnees` puis le calcul, et afficher un petit tableau texte :

```
Intervenants par jour — M. Jack — semaine 22
lundi     3  C. Smith, M. Picard, S. David
mardi     1  S. David
…
```

## Comment vérifier ton travail

- Lance les deux commandes sur `data/test` et compare **chaque chiffre** avec `data/test/README.md`.
- Lance `stats-jour` sur `data/test/invalides` avec `22_Dom_Incomplet.pla` : tu dois obtenir le message « Données manquantes… ».

## Critères d'acceptation

- résultats identiques à `data/test/README.md`
- jours toujours dans l'ordre lundi → dimanche
- les deux commandes sont décrites dans le README
