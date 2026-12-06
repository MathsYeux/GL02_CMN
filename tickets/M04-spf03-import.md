## Contexte

**SPF03** : les intervenants externes (libéraux) doivent pouvoir importer leur emploi du temps hors ADOM pour qu'on en tienne compte dans la planification. Le CDC accepte `.pla` en entrée et iCalendar en repli. Concrètement :
- **`.pla`** : on importe un planning de domicile (par exemple venant de PlanInfo) dans le dossier de données, après validation ;
- **`.ics`** : on importe l'agenda d'un intervenant, dont les événements deviennent des **indisponibilités** prises en compte par les conflits (SPF01) et par son planning (SPF05).

Pas de bibliothèque iCalendar : le parseur est à écrire (sous-ensemble défini dans `docs/FORMATS.md`, {{L02}}).

Dépend de : {{L03}}, {{L05}}

## Commande

```
adom importer <fichier> <dossier> [--intervenant <nom>] [--semaine <n>] [--annee <a>] [--ecraser]
```

## Travail à faire

**Import `.pla`** :
- [ ] Valider avec `lirePla`. Si `--semaine` est fourni et diffère de la semaine du nom de fichier : `ErreurSemaine` (« semaines incompatibles » du CDC SPF01).
- [ ] Copier dans `<dossier>`, en refusant d'écraser un fichier existant sans `--ecraser`
- [ ] Lancer `detecterConflits` sur la semaine après l'import et afficher les conflits éventuels (information, pas un refus)

**Import `.ics`** (`src/import/ics.js`) :
- [ ] `parserIcs(texte) -> [{ debut: Date, fin: Date, resume }]` :
  - dépliage des lignes (une ligne qui commence par un espace ou une tabulation prolonge la précédente)
  - extraction des `VEVENT` ; paramètres de propriété (`DTSTART;TZID=Europe/Paris:…`)
  - formats `AAAAMMJJTHHMMSS` (heure locale), `…Z` (UTC, à convertir en heure de Paris : attention au changement d'heure), `AAAAMMJJ` (journée entière)
  - `.ics` sans `BEGIN:VCALENDAR` : `ErreurFormat`
- [ ] `versIndisponibilites(evenements, semaine, annee, intervenant) -> [{ intervenant, jour, debut, fin, libelle }]` : ne garde que la semaine visée (`lundiSemaineIso`), découpe les événements à cheval sur plusieurs jours, arrondit à la demi-heure (début vers le bas, fin vers le haut)
- [ ] `--intervenant` est obligatoire pour un `.ics`. Le fichier est copié dans `<dossier>/externes/<I>_<Nom>.ics`.
- [ ] `chargerIndisponibilites(dossier, semaine, annee) -> Indisponibilite[]` qui lit tous les `externes/*.ics`
- [ ] Brancher `chargerIndisponibilites` dans les commandes `conflits` ({{L05}}) et `planning-intervenant` ({{M02}}). **Petite modification du code des autres : prévenir avant.**
- [ ] Avertissement si aucun événement ne tombe dans la semaine
- [ ] Documenter la commande

## Pour tester à la main

Exporter un agenda de test depuis Google Calendar ou Thunderbird et l'importer. Tester aussi un `.ics` produit par `exporter` ({{E02}}) : l'aller-retour doit redonner les mêmes créneaux.

## Critères d'acceptation

- un `.ics` exporté de Google Calendar est importé sans erreur
- après l'import, `conflits` signale l'intervenant planifié pendant son indisponibilité externe
