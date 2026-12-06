## Contexte

Suite de {{E03}} : SPF06 demande des **visualisations** (traitements 4 et 5 : générer et exporter). On produit un graphique en barres au format **SVG** (une image qui s'ouvre dans n'importe quel navigateur) avec **Vega-Lite**. Avec Vega-Lite, on décrit le graphique dans un objet JSON (la « spec ») et la bibliothèque le dessine.

Dépend de : {{E03}}

## Avant de commencer

- Branche : `git checkout main && git pull && git checkout -b feat/E04-stats-graphique`
- Joue 10 minutes avec l'éditeur en ligne https://vega.github.io/editor/ : colle la spec ci-dessous dans le panneau de gauche et modifie-la pour comprendre.

```json
{
  "$schema": "https://vega.github.io/schema/vega-lite/v6.json",
  "title": "Intervenants par jour — M. Jack — semaine 22",
  "data": { "values": [
    { "jour": "lundi", "nombre": 3 }, { "jour": "mardi", "nombre": 1 }
  ]},
  "mark": "bar",
  "encoding": {
    "x": { "field": "jour", "type": "nominal", "title": "Jour",
           "sort": ["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"] },
    "y": { "field": "nombre", "type": "quantitative", "title": "Nombre d'intervenants",
           "axis": { "tickMinStep": 1 } }
  }
}
```

> Attention au `sort` : sans lui, Vega-Lite trie les jours par ordre alphabétique (dimanche, jeudi, lundi…).

## Travail à faire

Dans `src/stats/visualisation.js` :
- [ ] `specIntervenantsParJour(resultat, { beneficiaire, semaine })` renvoie la spec ci-dessus, remplie avec le résultat de `intervenantsParJour` ({{E03}})
- [ ] `specInterventionsParSemaine(resultat, { par, semaine })` : barres horizontales (domicile ou intervenant en `y`, nombre en `x`), triées par nombre décroissant (`"sort": "-x"`)
- [ ] `exporterSvg(spec, chemin)` : transformer la spec en SVG et l'écrire. Code de départ :

```js
import * as vl from 'vega-lite';
import * as vega from 'vega';
import { writeFile } from 'node:fs/promises';

export async function exporterSvg(spec, chemin) {
  const specVega = vl.compile(spec).spec;                       // Vega-Lite → Vega
  const vue = new vega.View(vega.parse(specVega), { renderer: 'none' });
  const svg = await vue.toSVG();                                // Vega → texte SVG
  await writeFile(chemin, svg, 'utf8');
}
```

  La fonction est `async` : dans la commande, utilise `await exporterSvg(...)`.
- [ ] Dans `stats-jour.js` et `stats-semaine.js` : si `--graphique <fichier.svg>` est donné, générer le SVG **en plus** de l'affichage texte et écrire `Graphique enregistré dans <fichier>`
- [ ] Si le fichier ne finit pas par `.svg`, afficher une erreur claire

## Comment vérifier ton travail

1. `node bin/cli.js stats-jour data/test "Jack" --semaine 22 --graphique sorties/jack.svg`
2. Ouvre `sorties/jack.svg` dans ton navigateur : titre, axes en français, jours dans l'ordre, et l'échelle n'affiche pas de demi-intervenant (`tickMinStep`).
3. Même chose pour `stats-semaine --par intervenant`.
4. Ajoute les deux images à ta PR.

## Critères d'acceptation

- les deux graphiques s'ouvrent dans un navigateur et sont lisibles
- les chiffres affichés correspondent à ceux de {{E03}}
- `--graphique` est documenté dans le README
