## Contexte

Toutes les fonctionnalités (SPF01 à SPF06) lisent des `.pla`. Ce ticket fournit le socle commun : parseur, sérialiseur, modèle et utilitaires de temps. **Il bloque tous les tickets de fonctionnalité.** Les signatures ci-dessous sont un contrat : les autres tickets s'appuient dessus, donc toute modification doit être annoncée.

Dépend de : {{L01}}, {{L02}}

## Modèle

```js
// PlanningDomicile
{
  fichier: '22_Dom_Jack.pla',
  semaine: 22,
  beneficiaire: { civilite: 'M.', nom: 'Jack' },   // libellé : 'M. Jack'
  adresse: '12, rue des Lilas, 10000 Tiloint',
  grille: [ /* 7 jours */ [ /* 48 créneaux */ null | { profession: 'Infirmière', intervenant: 'C. Smith' } ] ],
  anomalies: [ { jour: 0, creneau: 14, message: 'intervenant manquant' } ]
}

// Intervention : bloc de créneaux contigus d'un même intervenant, le même jour, chez un même bénéficiaire
{ jour: 0, debut: 13, fin: 16, profession: 'Infirmière', intervenant: 'C. Smith',
  beneficiaire: 'M. Jack', adresse: '12, rue des Lilas, 10000 Tiloint' }   // fin exclusive
```

## Travail à faire

`src/pla/` :
- [ ] `parserPla(texte, nomFichier) -> PlanningDomicile`. Lève une `ErreurFormat` avec le numéro de ligne et la raison si le fichier n'est pas conforme.
  - Une cellule incomplète (`Infirmière` sans intervenant, `(C. Smith)` sans profession) **n'est pas** une erreur de format : on crée l'intervention avec `null` et on l'ajoute à `anomalies` (utilisé par SPF06 pour « Données manquantes »).
- [ ] `lirePla(chemin)` qui encapsule `parserPla`
- [ ] `ecrirePla(planning) -> string` : l'aller-retour `parserPla(ecrirePla(p))` doit redonner `p`
- [ ] `chargerDossier(dossier, semaine) -> PlanningDomicile[]` : prend les `NN_Dom_*.pla` dont `NN === semaine`. Lève une `ErreurSemaine` (« Aucun planning pour la semaine 22 dans … ») si aucun fichier ne correspond.
- [ ] `trouverDomicile(plannings, nom)` : recherche insensible à la casse et aux accents ; l'erreur liste les noms disponibles

`src/modele/` :
- [ ] `regrouperInterventions(planning) -> Intervention[]`
- [ ] `listerIntervenants(plannings) -> string[]` (triés, sans doublons)
- [ ] `temps.js` : `JOURS` (`['lundi', …, 'dimanche']`), `indexVersHeure(13) -> '06h30'`, `heureVersIndex('06h30' | '06:30') -> 13` (erreur si l'heure n'est pas alignée sur une demi-heure), `lundiSemaineIso(semaine, annee) -> Date`, `anneeParDefaut(semaine, aujourdHui = new Date())`. Cette dernière renvoie l'année en cours si le lundi de la semaine ISO est déjà arrivé, l'année précédente sinon.
- [ ] `erreurs.js` : `ErreurFormat`, `ErreurSemaine`, `ErreurDonneesManquantes`, `ErreurIntrouvable` (toutes héritent d'une `ErreurAdom`)

## Tests (dans ce ticket)

- [ ] parseur : fichier de référence ; fichier à 47 lignes ; ligne à 6 cellules ; en-tête invalide ; nom de fichier invalide ; CRLF et LF ; cellule incomplète qui donne une anomalie
- [ ] aller-retour `ecrirePla` / `parserPla`
- [ ] `regrouperInterventions` : blocs contigus, coupure entre deux intervenants, bloc qui finit à 23h30
- [ ] `lundiSemaineIso` : semaine 1 de 2026 = 29/12/2025, semaine 22 de 2026 = 25/05/2026, semaine 53 de 2020
- [ ] `anneeParDefaut` avec une date injectée

## Critères d'acceptation

- couverture de tests de `src/pla` et `src/modele` proche de 100 %
- JSDoc sur toutes les fonctions exportées (c'est la doc de référence pour Nathan et Nanmegni)
