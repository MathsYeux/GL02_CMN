## Contexte

Le CDC (§5.2) se contredit sur la structure d'un `.pla` :
- l'en-tête `lundi;mardi;…;dimanche` et le tableau de l'annexe décrivent une **grille** (48 lignes de créneaux × 7 colonnes de jours) ;
- la règle ABNF `planning_interventions = 7 jour` avec `jour = 48 (créneau ';' CRLF)` décrit au contraire **7 blocs de 48 lignes**.

L'ABNF `.ics` contient aussi des erreurs (heure sur 2 chiffres, `CRLF` manquant après `UID`, `" :"` sur `DESCRIPTION`, ligne « Planning de la semaine n° » non conforme à la RFC 5545).

Aucun fichier `.pla` réel n'est disponible : il faut définir le format retenu et produire un fichier de référence. **Ce ticket bloque {{L03}} et {{E01}}.**

## Objectif

Fixer définitivement les formats `.pla` et `.ics` utilisés par le projet, les documenter dans `docs/FORMATS.md` et produire `data/reference/22_Dom_Jack.pla`.

## Format .pla proposé (à valider)

Grille, parce que c'est cohérent avec l'en-tête du CDC et l'annexe et que le fichier reste lisible et éditable dans un tableur.

```
M. Jack - - 12, rue des Lilas, 10000 Tiloint
lundi;mardi;mercredi;jeudi;vendredi;samedi;dimanche
vide;vide;vide;vide;vide;vide;vide          <- ligne 3 du fichier = créneau 0 (00h00-00h30)
...
Infirmière (C. Smith);vide;Infirmière (C. Smith);vide;vide;vide;vide   <- ligne 16 = créneau 13 (06h30-07h00)
...                                         <- 48 lignes de créneaux au total (lignes 3 à 50)
```

- Nom de fichier : `<semaine sur 2 chiffres>_Dom_<nom bénéficiaire>.pla`. La semaine **n'existe que dans le nom du fichier**.
- Ligne 1 : `<civilité> <nom> - - <adresse>`, l'adresse suivant la règle `adresse` du CDC
- Ligne 2 : en-tête des jours, fixe
- Lignes 3 à 50 : créneau *i* = de `00h00 + 30 min × i` à `+30 min`, 7 cellules séparées par `;`. Un `;` final est toléré.
- Cellule : `vide` ou `<profession> (<initiale>. <Nom>)`
- Encodage UTF-8, fins de ligne CRLF ou LF acceptées en lecture, CRLF en écriture (comme dans le CDC)

## Travail à faire

- [ ] Valider ou ajuster le format ci-dessus
- [ ] `docs/FORMATS.md` :
  - ABNF `.pla` corrigée, qui remplace `planning_interventions` par `48 ligne_creneau`, `ligne_creneau = creneau 6(";" creneau) [";"] CRLF`
  - ABNF `.ics` alignée sur la RFC 5545 pour ce que **nous générons** : `DTSTART`/`DTEND` au format `AAAAMMJJTHHMMSS` en heure locale flottante, `DTSTAMP` en UTC (`…Z`), `X-WR-CALNAME` à la place de la ligne « Planning de la semaine n° », échappement de `,` `;` `\` et des retours à la ligne
  - sous-ensemble `.ics` **accepté en import** : `VEVENT` avec `DTSTART`/`DTEND` en heure locale, UTC ou `TZID` ; lignes repliées
  - correspondance index de créneau ↔ heure (0 = 00h00, 13 = 06h30, 47 = 23h30)
- [ ] `data/reference/22_Dom_Jack.pla` qui reproduit l'annexe du CDC
- [ ] Lister chaque écart dans une section « Écarts » (réutilisée par {{L09}})

## Critères d'acceptation

- `docs/FORMATS.md` relu par Nathan
- le fichier de référence respecte exactement la grammaire documentée (50 lignes, 7 cellules par ligne)
