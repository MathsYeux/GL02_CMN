## Contexte

**SPF01** : les chefs de secteur doivent voir les conflits entre plannings sans tout vérifier à la main. Une cellule `.pla` ne contient qu'une seule intervention, donc il ne peut pas y avoir de conflit à l'intérieur d'un domicile. Un conflit, c'est :
1. **le même intervenant chez deux domiciles (ou plus) sur le même créneau** de la même semaine ;
2. **un intervenant planifié pendant une indisponibilité externe** importée via SPF03 ({{M04}}).

Le temps de trajet n'est pas pris en compte (décision d'équipe, documentée dans {{L09}}).

Dépend de : {{L03}}, {{L04}}

## Travail à faire

`src/conflits/` :
- [ ] `detecterConflits(plannings, indisponibilites = []) -> Conflit[]`. Les créneaux contigus en conflit sont fusionnés en un seul conflit.

```js
{ type: 'chevauchement' | 'indisponibilite', jour: 0, debut: 18, fin: 20,
  intervenant: 'C. Smith', beneficiaires: ['M. Jack', 'Mme Dupont'], libelleExterne: null }
```

- [ ] `verifierCreneau(plannings, { beneficiaire, jour, debut, fin, intervenant }, indisponibilites = []) -> Conflit[]` : les conflits que créerait l'ajout de cette intervention (utilisé par {{M03}})
- [ ] `formaterRapport(conflits) -> string`, au format de l'exemple du CDC :

```
Conflit détecté : Jour : lundi / Horaire : 09h00-10h00 / Intervenant : C. Smith / Bénéficiaires : M. Jack et Mme Dupont / Type : chevauchement d'interventions pour un même intervenant
```

- [ ] Commande `conflits` : rapport texte ou `--json`, et « Aucun conflit détecté pour la semaine 22. » s'il n'y en a pas. Code de sortie **0** sans conflit, **2** avec au moins un conflit (pratique pour enchaîner dans un script).
- [ ] Le paramètre `indisponibilites` reste vide tant que {{M04}} n'est pas fusionné. C'est {{M04}} qui le branchera.

## Gestion des erreurs (CDC)

- format invalide : message de l'`ErreurFormat` avec le fichier et la ligne
- semaine incompatible (aucun fichier pour la semaine demandée) : `ErreurSemaine`

## Tests (dans ce ticket)

- [ ] aucun conflit ; un conflit d'un créneau ; conflit sur plusieurs créneaux contigus qui sont fusionnés ; même intervenant chez 3 domiciles ; deux conflits distincts le même jour
- [ ] `verifierCreneau` : créneau libre, créneau en conflit
- [ ] rapport conforme au format ci-dessus
- [ ] sur `data/test/` ({{E01}}) : les conflits listés dans `data/test/README.md` sont exactement ceux détectés

## Critères d'acceptation

- `node bin/cli.js conflits data/test --semaine 22` liste les conflits attendus du jeu de test
