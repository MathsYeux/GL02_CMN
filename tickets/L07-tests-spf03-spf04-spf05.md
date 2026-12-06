## Contexte

Tests unitaires du travail de Nathan : vues, modification et import.

Dépend de : {{M01}}, {{M02}}, {{M03}}, {{M04}}

## Travail à faire

`spec/vues/` (SPF04 / SPF05) :
- [ ] planning domicile : lignes vides masquées par défaut, affichées avec `--complet` ; troncature des cellules longues
- [ ] `--intervenant` : ses propres créneaux en clair, ceux des autres affichés `occupé (<profession>)`
- [ ] planning intervenant : agrégation sur plusieurs domiciles, cellule `CONFLIT` en cas de chevauchement, indisponibilités externes affichées
- [ ] domicile ou intervenant inconnu : `ErreurIntrouvable` qui liste les noms disponibles

`spec/modification/` :
- [ ] ajout sur un créneau libre ; vidage ; plage de plusieurs créneaux
- [ ] refus si conflit avec un autre domicile, accepté avec `--forcer`
- [ ] `--en-tant-que` : refus de modifier le créneau d'un autre intervenant
- [ ] validations : début ≥ fin, heure non alignée sur une demi-heure, jour inconnu, intervention mal formée
- [ ] le fichier réécrit se relit correctement, avec une sauvegarde `.bak`

`spec/import/` (SPF03) :
- [ ] parseur ics : lignes repliées, `DTSTART` en heure locale, en UTC (`Z`, converti en heure de Paris, été comme hiver) et avec `TZID`, événement à cheval sur deux jours, événement hors semaine ignoré, arrondi à la demi-heure
- [ ] **aller-retour** : `exporter` ({{E02}}) puis `importer` redonne les mêmes créneaux
- [ ] import `.pla` : semaine incompatible avec `--semaine` donne une `ErreurSemaine` ; fichier existant refusé sans `--ecraser`
- [ ] les indisponibilités importées sont bien prises en compte par `detecterConflits`

## Critères d'acceptation

- tous les tests passent en CI ; les bugs trouvés deviennent des tickets assignés à Nathan
