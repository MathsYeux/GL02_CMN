# Oracle de test (`data/test/`)

Ce fichier sert d'oracle de référence pour valider le parseur, la détection de conflits, les statistiques et la gestion d'erreurs sur le jeu de données de test.

---

## Contenu de chaque fichier

### Fichiers valides — Semaine 22

* **`22_Dom_Dupont.pla`** (`M. Dupont`, `10, rue de la Paix, 10000 Troyes`) — **8 interventions** :
  * Lundi : `09h00-10h00` `Infirmière (C. Smith)` (2 créneaux consécutifs = 1 intervention) ; `10h00-10h30` `Aide ménagère (M. Leroy)` (1 intervention)
  * Mardi : `14h00-15h30` `Jardinier (P. Moreau)` (3 créneaux consécutifs = 1 intervention)
  * Mercredi : `08h00-09h00` `Infirmière (C. Smith)` (2 créneaux consécutifs = 1 intervention)
  * Jeudi : `12h00-13h00` `Chef cuisinier (S. David)` (2 créneaux consécutifs = 1 intervention)
  * Vendredi : `16h00-16h30` `Accompagnateur (L. Petit)` (1 intervention)
  * Samedi : `09h00-10h00` `Technicien de surface (K. Robert)` (2 créneaux consécutifs = 1 intervention)
  * Dimanche : `08h30-09h00` `Infirmier (M. Picard)` (1 intervention)

* **`22_Dom_Martin.pla`** (`Mme Martin`, `24, avenue Pasteur, 10000 Troyes`) — **7 interventions** :
  * Lundi : `09h00-10h00` `Infirmière (C. Smith)` (1 intervention)
  * Mardi : `10h00-11h00` `Aide ménagère (J. Didier)` (1 intervention)
  * Mercredi : `10h30-11h00` `Chef cuisinier (S. David)` (1 intervention)
  * Jeudi : `17h00-18h30` `Infirmier (M. Picard)` (1 intervention)
  * Vendredi : `11h00-11h30` `Aide ménagère (M. Leroy)` (1 intervention)
  * Samedi : `14h00-15h00` `Accompagnateur (L. Petit)` (1 intervention)
  * Dimanche : `12h00-12h30` `Chef cuisinier (S. David)` (1 intervention)

* **`22_Dom_Bernard.pla`** (`M. Bernard`, `5, boulevard Gambetta, 10000 Troyes`) — **7 interventions** :
  * Lundi : `10h00-11h00` `Jardinier (P. Moreau)` (1 intervention)
  * Mardi : `08h00-08h30` `Infirmier (M. Picard)` (1 intervention)
  * Mercredi : `10h30-11h00` `Chef cuisinier (S. David)` (1 intervention)
  * Jeudi : `14h00-15h00` `Technicien de surface (K. Robert)` (1 intervention)
  * Vendredi : `14h00-14h30` `Accompagnateur (L. Petit)` (1 intervention)
  * Samedi : `09h00-10h30` `Aide ménagère (J. Didier)` (1 intervention)
  * Dimanche : `11h00-11h30` `Aide ménagère (M. Leroy)` (1 intervention)

* **`22_Dom_Laurent.pla`** (`Mme Laurent`, `18, impasse des Roses, 10000 Troyes`) — **7 interventions** (aucun conflit) :
  * Lundi : `08h00-08h30` `Infirmier (M. Picard)` (1 intervention)
  * Mardi : `12h00-13h00` `Chef cuisinier (S. David)` (1 intervention)
  * Mercredi : `09h00-10h00` `Aide ménagère (J. Didier)` (1 intervention)
  * Jeudi : `15h00-16h30` `Jardinier (P. Moreau)` (1 intervention)
  * Vendredi : `10h00-10h30` `Technicien de surface (K. Robert)` (1 intervention)
  * Samedi : `08h30-09h00` `Infirmière (C. Smith)` (1 intervention)
  * Dimanche : `17h00-18h00` `Accompagnateur (L. Petit)` (1 intervention)

* **`22_Dom_Moreau.pla`** (`M. Moreau`, `3, lieu dit Les Champs, 10000 Troyes`) — **6 interventions** (dimanche vide) :
  * Lundi : `12h00-13h00` `Aide ménagère (M. Leroy)` (1 intervention)
  * Mardi : `11h00-11h30` `Accompagnateur (L. Petit)` (1 intervention)
  * Mercredi : `14h00-15h30` `Technicien de surface (K. Robert)` (1 intervention)
  * Jeudi : `09h00-09h30` `Aide ménagère (J. Didier)` (1 intervention)
  * Vendredi : `14h00-14h30` `Accompagnateur (L. Petit)` (1 intervention)
  * Samedi : `08h00-09h00` `Jardinier (P. Moreau)` (1 intervention)
  * Dimanche : aucun créneau occupé (`vide`)

### Fichiers valides — Semaine 23 (isolés de la semaine 22)

* **`23_Dom_Dupont.pla`** (`M. Dupont`, `10, rue de la Paix, 10000 Troyes`) — **2 interventions** :
  * Lundi : `09h00-10h00` `Infirmière (C. Smith)` (1 intervention)
  * Jeudi : `12h00-12h30` `Chef cuisinier (S. David)` (1 intervention)

* **`23_Dom_Martin.pla`** (`Mme Martin`, `24, avenue Pasteur, 10000 Troyes`) — **2 interventions** :
  * Mardi : `10h00-11h00` `Aide ménagère (M. Leroy)` (1 intervention)
  * Vendredi : `14h00-14h30` `Accompagnateur (L. Petit)` (1 intervention)

### Fichiers invalides (`data/test/invalides/`)

* **`22_Dom_Court.pla`** : en-tête + ligne des jours + **47 lignes de créneaux** au lieu de 48 (49 lignes au total).
* **`22_Dom_Cellules.pla`** : structure à 50 lignes, mais la ligne correspondant à `08h30` (20e ligne du fichier : créneau 17 + 3 lignes d’en-tête) ne contient que **6 cellules** au lieu de 7.
* **`22_Dom_Incomplet.pla`** : structure à 50 lignes, mais contient une valeur d'intervention incomplète (`Infirmière` sans nom d'intervenant entre parenthèses) le lundi à `09h00-09h30`.
* **`Dom_SansSemaine.pla`** : structure à 50 lignes (`vide`), mais nom de fichier sans préfixe de numéro de semaine à 2 chiffres (`SS_Dom_...`).

---

## Liste des 3 conflits (Semaine 22)

1. **Conflit 1** :
   * **Jour** : lundi
   * **Horaire** : `09h00-10h00` (créneaux `09h00-09h30` et `09h30-10h00`)
   * **Intervenant** : `C. Smith` (infirmière)
   * **Domiciles** : `22_Dom_Dupont.pla` et `22_Dom_Martin.pla`
2. **Conflit 2** :
   * **Jour** : mercredi
   * **Horaire** : `10h30-11h00`
   * **Intervenant** : `S. David` (chef cuisinier)
   * **Domiciles** : `22_Dom_Martin.pla` et `22_Dom_Bernard.pla`
3. **Conflit 3** :
   * **Jour** : vendredi
   * **Horaire** : `14h00-14h30`
   * **Intervenant** : `L. Petit` (accompagnateur)
   * **Domiciles** : `22_Dom_Bernard.pla` et `22_Dom_Moreau.pla`

---

## Nombre d'intervenants différents chaque jour par domicile

### Semaine 22

| Domicile | Lundi | Mardi | Mercredi | Jeudi | Vendredi | Samedi | Dimanche |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `22_Dom_Dupont.pla` | 2 | 1 | 1 | 1 | 1 | 1 | 1 |
| `22_Dom_Martin.pla` | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| `22_Dom_Bernard.pla` | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| `22_Dom_Laurent.pla` | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| `22_Dom_Moreau.pla` | 1 | 1 | 1 | 1 | 1 | 1 | 0 |

### Semaine 23

| Domicile | Lundi | Mardi | Mercredi | Jeudi | Vendredi | Samedi | Dimanche |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `23_Dom_Dupont.pla` | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| `23_Dom_Martin.pla` | 0 | 1 | 0 | 0 | 1 | 0 | 0 |

---

## Nombre d'interventions de la semaine 22

*(Règle : des créneaux consécutifs d'un même intervenant sur une même journée comptent pour **1** intervention.)*

### Total de la semaine 22

* **Total général** : **35 interventions**

### Par domicile (Semaine 22)

* `22_Dom_Dupont.pla` : **8**
* `22_Dom_Martin.pla` : **7**
* `22_Dom_Bernard.pla` : **7**
* `22_Dom_Laurent.pla` : **7**
* `22_Dom_Moreau.pla` : **6**

### Par intervenant (Semaine 22)

* `Infirmière (C. Smith)` : **4** (`22_Dom_Dupont.pla` lun & mer, `22_Dom_Martin.pla` lun, `22_Dom_Laurent.pla` sam)
* `Aide ménagère (M. Leroy)` : **4** (`22_Dom_Dupont.pla` lun, `22_Dom_Martin.pla` ven, `22_Dom_Bernard.pla` dim, `22_Dom_Moreau.pla` lun)
* `Jardinier (P. Moreau)` : **4** (`22_Dom_Dupont.pla` mar, `22_Dom_Bernard.pla` lun, `22_Dom_Laurent.pla` jeu, `22_Dom_Moreau.pla` sam)
* `Chef cuisinier (S. David)` : **5** (`22_Dom_Dupont.pla` jeu, `22_Dom_Martin.pla` mer & dim, `22_Dom_Bernard.pla` mer, `22_Dom_Laurent.pla` mar)
* `Accompagnateur (L. Petit)` : **6** (`22_Dom_Dupont.pla` ven, `22_Dom_Martin.pla` sam, `22_Dom_Bernard.pla` ven, `22_Dom_Laurent.pla` dim, `22_Dom_Moreau.pla` mar & ven)
* `Infirmier (M. Picard)` : **4** (`22_Dom_Dupont.pla` dim, `22_Dom_Martin.pla` jeu, `22_Dom_Bernard.pla` mar, `22_Dom_Laurent.pla` lun)
* `Technicien de surface (K. Robert)` : **4** (`22_Dom_Dupont.pla` sam, `22_Dom_Bernard.pla` jeu, `22_Dom_Laurent.pla` ven, `22_Dom_Moreau.pla` mer)
* `Aide ménagère (J. Didier)` : **4** (`22_Dom_Martin.pla` mar, `22_Dom_Bernard.pla` sam, `22_Dom_Laurent.pla` mer, `22_Dom_Moreau.pla` jeu)

---

## Erreur attendue pour chaque fichier invalide

* **`22_Dom_Court.pla`** : erreur de structure / format de fichier `.pla` — nombre de créneaux horaires incorrect (47 créneaux au lieu de 48).
* **`22_Dom_Cellules.pla`** : erreur de structure / format de ligne `.pla` — nombre de colonnes / cellules incorrect sur une ligne de créneau (6 colonnes au lieu de 7).
* **`22_Dom_Incomplet.pla`** : erreur de données incomplètes / mal formatées — libellé d'intervention sans intervenant identifié (`Infirmière` au lieu de `Métier (Nom)`).
* **`Dom_SansSemaine.pla`** : erreur de nommage de fichier — numéro de semaine à 2 chiffres manquant dans le nom du fichier `.pla`.
