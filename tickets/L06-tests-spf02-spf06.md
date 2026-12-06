## Contexte

Les tests unitaires sont centralisés chez le lead. Ce ticket couvre le travail de Nanmegni : export iCalendar et statistiques.

Dépend de : {{E02}}, {{E03}}, {{E04}}

## Travail à faire

`spec/export/` (SPF02) :
- [ ] un bloc d'intervention donne un `VEVENT` avec les bons `DTSTART`/`DTEND` (semaine 22 de 2026 : lundi 06h30 → `20260525T063000`)
- [ ] intervention qui finit à minuit (dernier créneau)
- [ ] échappement RFC 5545 de `,` `;` `\` et des retours à la ligne dans `LOCATION`/`DESCRIPTION`
- [ ] lignes terminées par CRLF, `BEGIN`/`END` équilibrés, `UID` uniques et stables d'un export à l'autre
- [ ] `--plateforme google|thunderbird|zimbra` : sortie identique ; plateforme inconnue : sortie identique **et** message de repli (CDC SPF02, 2a)
- [ ] intervenant introuvable : `ErreurIntrouvable`

`spec/stats/` (SPF06) :
- [ ] `intervenantsParJour` : intervenants distincts (un intervenant venu 2 fois dans la journée ne compte qu'une fois), jours toujours dans l'ordre lundi → dimanche, journée vide à 0
- [ ] `interventionsParSemaine` en `total`, `domicile` et `intervenant`, comparé aux valeurs attendues de `data/test/README.md`
- [ ] données manquantes : message exact « Données manquantes dans le fichier, veuillez le vérifier et le compléter. »
- [ ] spec Vega-Lite : type `bar`, champs et titres attendus, ordre des jours imposé (on ne compare pas le SVG lui-même)

## Critères d'acceptation

- tous les tests passent en CI
- les bugs trouvés sont remontés en tickets assignés à Nanmegni, avec le test qui échoue
