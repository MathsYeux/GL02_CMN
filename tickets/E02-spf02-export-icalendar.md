## Contexte

**SPF02** : un employé veut retrouver ses interventions ADOM dans son agenda personnel (Google Calendar, Thunderbird, Zimbra…). Ces trois applications savent toutes importer un fichier **iCalendar (`.ics`)**, un format texte standard (RFC 5545). On génère donc un seul format. Si l'utilisateur demande une plateforme qu'on ne connaît pas, on produit quand même le `.ics` et on affiche un message, comme le prévoit le CDC (SPF02, gestion d'erreur 2a).

Dépend de : {{L03}} (lecture des fichiers et utilitaires), {{L04}} (la commande est déjà déclarée)

## Avant de commencer

- Branche : `git checkout main && git pull && git checkout -b feat/E02-export-ics`
- Lis la section `.ics` de `docs/FORMATS.md` et ouvre un vrai `.ics` (exporte ton propre agenda Google : Paramètres → Importer et exporter) pour voir à quoi ça ressemble.
- Outils déjà prêts dans {{L03}}, que tu n'as **pas** à recoder :
  - `chargerDossier(dossier, semaine)` : lit tous les plannings de la semaine
  - `regrouperInterventions(planning)` : donne les interventions (blocs de créneaux qui se suivent) avec `jour`, `debut`, `fin`, `profession`, `intervenant`, `beneficiaire`, `adresse`
  - `listerIntervenants(plannings)`
  - `lundiSemaineIso(semaine, annee)` : la date du lundi ; `indexVersHeure(i)` ; `JOURS`

## Commande

```
adom exporter <dossier> <intervenant> --semaine <n> [--annee <a>] [--plateforme google|thunderbird|zimbra] [-o <fichier>]
```

Par défaut, le fichier est écrit dans `sorties/S22_C_Smith.ics` (créer le dossier `sorties/` s'il n'existe pas : `fs.mkdirSync(..., { recursive: true })`).

## Résultat attendu

Pour `C. Smith`, semaine 22 de 2026, lundi 06h30-08h00 chez M. Jack (le lundi de la semaine 22 de 2026 est le 25 mai) :

```
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Adom//GL02 CMN//FR
X-WR-CALNAME:Planning de C. Smith - semaine 22
BEGIN:VEVENT
UID:2026-S22-0-13-c-smith-m-jack@adom
DTSTAMP:20261206T190000Z
DTSTART:20260525T063000
DTEND:20260525T080000
SUMMARY:Infirmière - M. Jack
DESCRIPTION:Intervention Infirmière chez M. Jack
LOCATION:12\, rue des Lilas\, 10000 Tiloint
END:VEVENT
END:VCALENDAR
```

Points d'attention :
- **chaque ligne se termine par `\r\n`** (CRLF), y compris la dernière ; utilise `lignes.join('\r\n') + '\r\n'`
- **échappement** dans les textes : `\` devient `\\`, `,` devient `\,`, `;` devient `\;`, un retour à la ligne devient `\n` (regarde l'adresse ci-dessus)
- `DTSTART`/`DTEND` en heure locale **sans** `Z` ; `DTSTAMP` = maintenant, en UTC **avec** `Z`
- le `UID` doit être unique et identique d'un export à l'autre (année, semaine, jour, créneau de début, intervenant, bénéficiaire), pour qu'un réimport mette à jour l'événement au lieu de le dupliquer
- pour la date : `const d = lundiSemaineIso(22, 2026); d.setDate(d.getDate() + jour);`, puis les heures et minutes à partir de l'index de créneau (`Math.floor(i / 2)` heures, `(i % 2) * 30` minutes). Une fin à 48 = minuit du jour suivant.

## Travail à faire

Dans `src/export/ics.js` :
- [ ] `echapperTexte(texte) -> string`
- [ ] `formaterDateIcs(date) -> '20260525T063000'` et `formaterDateUtc(date) -> '20261206T190000Z'`
- [ ] `genererIcs(interventions, { intervenant, semaine, annee, maintenant = new Date() }) -> string` (le paramètre `maintenant` permet au lead d'écrire des tests reproductibles)

Dans `src/cli/commandes/exporter.js` (le fichier existe déjà, remplace le `Non implémenté`) :
- [ ] charger les plannings, garder les interventions de l'intervenant demandé (sur **tous** les domiciles)
- [ ] intervenant inconnu : lever `ErreurIntrouvable` avec la liste des intervenants connus
- [ ] aucune intervention cette semaine : afficher un message et ne pas créer de fichier
- [ ] plateforme non reconnue : générer quand même et afficher « La plateforme "outlook" n'est pas prise en charge spécifiquement : export au format iCalendar générique, compatible avec la plupart des agendas. »
- [ ] afficher à la fin : `5 interventions exportées dans sorties/S22_C_Smith.ics`

## Comment vérifier ton travail

1. `node bin/cli.js exporter data/test "C. Smith" --semaine 22 --annee 2026`
2. Ouvre le fichier produit et compare-le à l'exemple ci-dessus.
3. Importe-le dans Google Calendar (sur un agenda de test !) ou Thunderbird : les événements doivent apparaître au bon jour, à la bonne heure. Mets une capture d'écran dans ta PR.
4. Bonus : colle le contenu dans un validateur iCalendar en ligne.

## Critères d'acceptation

- le fichier s'importe dans au moins une vraie application d'agenda (capture dans la PR)
- `npm test` passe toujours
- la commande est décrite dans le README (une phrase et un exemple)
