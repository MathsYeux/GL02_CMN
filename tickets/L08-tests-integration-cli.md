## Contexte

Les tests unitaires ne garantissent pas que les commandes fonctionnent de bout en bout (options, codes de sortie, fichiers produits).

Dépend de : {{L06}}, {{L07}}

## Travail à faire

- [ ] `spec/integration/cli.spec.js` : lance `node bin/cli.js …` avec `child_process.spawnSync` sur une **copie temporaire** de `data/test/` (`fs.mkdtemp`)
- [ ] un scénario par commande : chemin nominal et un cas d'erreur (code de sortie et message)
- [ ] scénario complet : `importer` un `.ics` externe → `conflits` (code 2) → `modifier` pour résoudre → `conflits` (code 0) → `exporter` → `stats-semaine --graphique`
- [ ] vérifier que `--help` de chaque commande s'affiche sans erreur

## Critères d'acceptation

- la suite d'intégration tourne en CI en moins de 30 secondes
