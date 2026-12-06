## Contexte

SPF04 et SPF05 demandent de pouvoir **modifier** un planning, avec deux règles :
- un intervenant ne modifie que ses propres créneaux ou des créneaux libres (« cases grisées ») ;
- une modification ne doit pas créer de chevauchement. Les notifications du CDC sont remplacées par un refus explicite (cf. {{L09}}).

Comme le planning d'un intervenant est calculé à partir des domiciles, modifier le `.pla` du domicile suffit à « mettre à jour tous les plannings personnalisés ».

Dépend de : {{L03}}, {{L05}} (utilise `verifierCreneau`)

## Commande

```
adom modifier <dossier> <beneficiaire> --semaine <n> --jour <j> --debut <hh:mm> --fin <hh:mm>
              (--intervention "Infirmière (C. Smith)" | --vider) [--en-tant-que <nom>] [--forcer]
```

## Travail à faire

`src/modification/` :
- [ ] `modifierCreneaux(planning, { jour, debut, fin, intervention }) -> PlanningDomicile` : fonction **pure** (renvoie une copie, ne touche pas au fichier). `intervention = null` pour vider. `fin` exclusive : `--debut 09:00 --fin 10:00` modifie les créneaux 18 et 19.
- [ ] Validations, chacune avec un message clair :
  - `--debut` < `--fin`, horaires alignés sur des demi-heures (`heureVersIndex` de {{L03}})
  - `--intervention` au format `<Profession> (<I>. <Nom>)` (réutiliser la regex du parseur plutôt que d'en réécrire une)
  - `--intervention` et `--vider` mutuellement exclusifs, l'un des deux obligatoire
- [ ] `--en-tant-que <nom>` (mode intervenant) : refus si l'un des créneaux visés est occupé par **un autre** intervenant ; l'intervention ajoutée doit porter son propre nom. Sans l'option, on est en mode chef de secteur (pas de restriction).
- [ ] Contrôle des conflits avec `verifierCreneau` sur les **autres** domiciles de la semaine. S'il y a un conflit : afficher le rapport (`formaterRapport`) et refuser, sauf avec `--forcer`.
- [ ] Écriture : sauvegarde `<fichier>.bak` puis `ecrirePla`. Afficher un résumé (`Modifié : lundi 09h00-10h00 chez M. Jack → Infirmière (C. Smith)`).
- [ ] Brancher la commande et la documenter

## Critères d'acceptation

- une modification refusée ne touche à aucun fichier
- le fichier modifié se relit avec `lirePla` et `planning-domicile` affiche le changement
