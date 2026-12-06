## Contexte

**SPF05** : le planning hebdomadaire d'un intervenant (utile en particulier aux intervenants extérieurs) et la vue du travail individuel pour les chefs de secteur. Il n'existe pas de fichier « par intervenant » : ce planning est **calculé** à partir de tous les `.pla` de domicile de la semaine. C'est ce qui garantit la cohérence exigée par le CDC (traitement 4).

Dépend de : {{L03}}, {{L04}}

## Commande

```
adom planning-intervenant <dossier> <intervenant> --semaine <n> [--annee <a>] [--complet] [--liste]
```

## Travail à faire

`src/vues/intervenant.js` :
- [ ] `construirePlanningIntervenant(plannings, intervenant, indisponibilites = []) -> grille 7 × 48`. Chaque case vaut `null`, `{ type: 'intervention', profession, beneficiaire, adresse }`, `{ type: 'conflit', beneficiaires: [...] }` ou `{ type: 'externe', libelle }`.
- [ ] `formaterPlanningIntervenant(grille, options) -> string` : même rendu en tableau que {{M01}}. **Mettez en commun** le code de tableau dans `src/vues/tableau.js` plutôt que de le dupliquer (coordonnez-vous sur M01 : M01 et M02 sont à vous, faites-le dans le premier des deux).
- [ ] `--liste` : rendu chronologique avec les adresses, plus pratique pour un intervenant :

```
Lundi
  06h30-08h00  Infirmière chez M. Jack — 12, rue des Lilas, 10000 Tiloint
  09h00-10h00  CONFLIT : M. Jack / Mme Dupont
Mardi
  (aucune intervention)
```

- [ ] Un résumé en pied de page : nombre d'interventions, heures totales, nombre de domiciles différents
- [ ] Intervenant inconnu : `ErreurIntrouvable` avec la liste de `listerIntervenants` ({{L03}})
- [ ] Indisponibilités externes : le paramètre est prévu dès maintenant, mais il sera alimenté une fois {{M04}} fait (dernière case de M04)
- [ ] Brancher la commande et la documenter (aide et README)

## Critères d'acceptation

- sur `data/test/`, le planning d'un intervenant présent chez plusieurs domiciles est complet et ses conflits sont visibles
- code de tableau partagé avec {{M01}}
