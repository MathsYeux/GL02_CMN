## Contexte

**SPF04** : afficher le planning hebdomadaire d'un domicile pour les chefs de secteur. Le CDC prévoit aussi une vue intervenant, où les créneaux des autres apparaissent « grisés » avec seulement le type d'intervention. On la simule avec l'option `--intervenant`. La connexion par identifiants est hors périmètre (cf. {{L09}}).

Dépend de : {{L03}}, {{L04}}

## Commande

```
adom planning-domicile <dossier> <beneficiaire> --semaine <n> [--complet] [--intervenant <nom>]
```

## Travail à faire

`src/vues/domicile.js` :
- [ ] `formaterPlanningDomicile(planning, { complet = false, intervenant = null }) -> string`
  - en-tête : `Planning semaine 22 — M. Jack — 12, rue des Lilas, 10000 Tiloint`
  - tableau : une colonne d'heures (`06h30`) puis 7 colonnes de jours ; cellule = `Infirmière (C. Smith)` tronquée proprement avec `…` si besoin
  - par défaut, on masque les lignes vides sur les 7 jours ; `--complet` affiche les 48 lignes
  - avec `--intervenant` : ses créneaux en clair, ceux des autres `occupé (Infirmière)`, les créneaux libres `·`
  - pas de dépendance externe pour le tableau : `padEnd` suffit (attention aux caractères accentués : on compte en caractères, pas en octets)
- [ ] Brancher la commande dans `src/cli/commandes/planning-domicile.js` via `chargerDossier` et `trouverDomicile` ({{L03}})
- [ ] Si l'intervenant de `--intervenant` n'intervient pas dans ce domicile, l'afficher dans un message d'information (ce n'est pas une erreur)
- [ ] Signaler les `anomalies` du planning sous le tableau (avertissement, pas une erreur)
- [ ] Documenter la commande (aide Caporal et paragraphe dans le README)

## Exemple attendu (extrait)

```
Planning semaine 22 — M. Jack — 12, rue des Lilas, 10000 Tiloint
       | lundi              | mardi | mercredi           | …
06h30  | Infirmière (C. Sm… | ·     | Infirmière (C. Sm… |
12h00  | Cheffe cuisinière… | …
```

## Critères d'acceptation

- lisible dans un terminal de 120 colonnes
- les cas d'erreur (domicile inconnu, semaine absente) affichent le message de l'erreur et sortent avec le code 1
- une PR avec des captures de sortie sur `data/test/`
