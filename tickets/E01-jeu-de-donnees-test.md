## Contexte

Nous n'avons aucun vrai fichier `.pla` de PlanInfo. Pour développer et tester, il faut un **jeu de données inventé mais réaliste**, dont on connaît à l'avance les résultats attendus (quels conflits, combien d'interventions…). Les tests de toute l'équipe s'en serviront : c'est un ticket important, et un bon moyen de bien comprendre le format avant de coder.

Dépend de : {{L02}} (format défini dans `docs/FORMATS.md` et fichier modèle `data/reference/22_Dom_Jack.pla`)

## Avant de commencer

1. Lis `docs/FORMATS.md` et ouvre `data/reference/22_Dom_Jack.pla` dans VS Code.
2. Crée ta branche : `git checkout main && git pull && git checkout -b feat/E01-jeu-de-donnees`
3. Repère-toi dans le fichier : ligne 1 = bénéficiaire et adresse, ligne 2 = les jours, lignes 3 à 50 = les 48 créneaux d'une demi-heure (ligne 3 = 00h00, ligne 4 = 00h30, … ligne *n* = créneau *n − 3*). Chaque ligne a 7 cases séparées par `;`, de lundi à dimanche.

> Astuce : copie le fichier de référence puis modifie-le. Dans VS Code, `Ctrl+G` permet d'aller à une ligne donnée (par exemple la ligne 21 pour 09h00).

## Travail à faire

Dans `data/test/` :
- [ ] **5 domiciles pour la semaine 22** (par exemple `22_Dom_Dupont.pla`, `22_Dom_Martin.pla`…) et **2 domiciles pour la semaine 23**
- [ ] environ **8 intervenants** différents, réutilisés d'un domicile à l'autre (même orthographe exacte : `C. Smith` partout, jamais `C.Smith`), avec des professions variées (infirmier/infirmière, aide ménagère, jardinier, chef cuisinier, accompagnateur…)
- [ ] des interventions de durées différentes : 30 min, 1 h, 1 h 30
- [ ] **exactement 3 conflits volontaires** en semaine 22 (même intervenant chez deux domiciles au même créneau), dont un qui dure plusieurs créneaux
- [ ] un domicile **sans aucun conflit** et un jour (dimanche par exemple) **complètement vide** chez un domicile

Dans `data/test/invalides/` (fichiers volontairement faux, pour tester les erreurs) :
- [ ] `22_Dom_Court.pla` : seulement 47 lignes de créneaux
- [ ] `22_Dom_Cellules.pla` : une ligne qui n'a que 6 cases
- [ ] `22_Dom_Incomplet.pla` : une case `Infirmière` sans nom d'intervenant (pour le message « Données manquantes » de SPF06)
- [ ] `Dom_SansSemaine.pla` : nom de fichier sans numéro de semaine

- [ ] **`data/test/README.md`** : c'est « l'oracle » des tests. Pour chaque fichier, ce qu'il contient, puis :
  - la liste des 3 conflits (jour, horaire, intervenant, domiciles) ;
  - pour chaque domicile : le nombre d'intervenants différents chaque jour ;
  - le nombre d'interventions de la semaine 22 au total, par domicile et par intervenant (une intervention = des créneaux **qui se suivent**, même intervenant, même jour : 06h30-08h00 compte pour **1** intervention, pas 3) ;
  - pour chaque fichier invalide : l'erreur attendue.

## Comment vérifier ton travail

- Compte les lignes : VS Code affiche le numéro de ligne en bas à droite. Un fichier valide fait **50 lignes**.
- Une fois {{L03}} fusionné : `node -e "import('./src/pla/index.js').then(m => console.log(m.lirePla('data/test/22_Dom_Dupont.pla')))"` doit afficher le planning sans erreur (MathsYeux te donnera la commande exacte si le chemin change).
- Fais relire tes chiffres du README par quelqu'un : une erreur ici fera échouer des tests qui sont justes.

## Critères d'acceptation

- tous les fichiers de `data/test/` (hors `invalides/`) passent le parseur
- les chiffres de `data/test/README.md` sont relus et validés par MathsYeux
- PR ouverte avec `Closes #<numéro de ce ticket>` dans la description
