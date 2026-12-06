## Contexte

Dernière étape : un README utilisable par un chef de secteur et une version taguée.

Dépend de : tous les autres tickets

## Travail à faire

- [ ] README :
  - présentation, prérequis (Node 26), installation (`npm install`, `npm link` pour avoir la commande `adom`)
  - une section par commande, avec un exemple sur `data/test/` et la sortie obtenue
  - format des fichiers (lien vers `docs/FORMATS.md`), écarts (lien vers `docs/ECARTS.md`)
  - lancer les tests ; choix techniques ; auteurs
- [ ] Relecture croisée finale : chaque membre suit le README sur une machine propre, sous Windows **et** sous Linux/macOS si possible (chemins, encodage, CRLF)
- [ ] Vérifier que chaque exigence SPF01 à SPF06 est couverte par une commande, ou justifiée dans `ECARTS.md` (matrice de traçabilité en fin de README)
- [ ] Tag `v1.0.0` et release GitHub

## Critères d'acceptation

- un membre qui n'a pas codé une fonctionnalité arrive à l'utiliser uniquement avec le README
