# Formats de données

Ce document fixe les formats lus et écrits par le logiciel. Il remplace la section 5.2 du cahier des charges (CDC) du groupe Octide là où celle-ci est contradictoire ou incomplète ; chaque différence est listée dans la section [Écarts avec le CDC](#écarts-avec-le-cdc). Les écarts sur le reste du CDC (fonctionnalités, périmètre) sont dans [ECARTS.md](ECARTS.md).

Les grammaires suivent la notation ABNF (RFC 5234). Les fichiers sont encodés en **UTF-8** : les règles `LETTRE` et `CAR-TEXTE` incluent donc les caractères accentués.

Les grammaires décrivent le format **écrit** par le logiciel. En lecture, le parseur accepte quelques variantes, listées au [§1.7](#17-lecture-tolérante). Ce document a été relu en le confrontant au comportement réel du parseur et de l'export (ticket L02).

---

## 1. Fichier de planning de domicile (`.pla`)

Un fichier `.pla` décrit le planning **d'un domicile (bénéficiaire) pour une semaine** : 7 jours × 48 créneaux de 30 minutes.

### 1.1 Nom du fichier

```abnf
nom-fichier      = semaine "_Dom_" nom-court ".pla"
semaine          = 2DIGIT                 ; numéro de semaine ISO 8601, de 01 à 53
nom-court        = 1*(LETTRE / DIGIT / "-" / "_")
```

Exemple : `22_Dom_Jack.pla`. **La semaine n'est présente que dans le nom du fichier.** `nom-court` sert seulement à nommer le fichier ; le nom du bénéficiaire qui fait foi est celui de l'en-tête. Un fichier dont le nom ne suit pas ce motif est ignoré lors du chargement d'un dossier.

### 1.2 Contenu

Le fichier est une **grille** : une ligne par créneau, une colonne par jour, comme le tableau de l'annexe du CDC.

```abnf
fichier-pla      = ligne-entete ligne-jours 48ligne-creneau *FIN-LIGNE

ligne-entete     = beneficiaire SP "- -" SP adresse FIN-LIGNE
beneficiaire     = civilite SP nom-personne
civilite         = "M." / "Mme"
nom-personne     = 1*(LETTRE / SP / "-" / "'")

adresse          = numero "," SP voie "," SP code-postal SP ville
numero           = 1*4DIGIT [SP "bis"]
voie             = 1*(CAR-TEXTE / SP)     ; ex. « rue des Lilas » (sans virgule)
code-postal      = 5DIGIT
ville            = 1*(CAR-TEXTE / SP)

ligne-jours      = "lundi;mardi;mercredi;jeudi;vendredi;samedi;dimanche" [";"] FIN-LIGNE

ligne-creneau    = cellule 6(";" cellule) [";"] FIN-LIGNE
cellule          = "vide" / "" / intervention
intervention     = profession SP "(" intervenant ")"
profession       = 1*(CAR-TEXTE / SP)     ; ex. « Infirmière », « Chef cuisinier »
intervenant      = initiale "." SP nom-personne
initiale         = MAJUSCULE

FIN-LIGNE        = CRLF / LF              ; CRLF à l'écriture, les deux acceptés en lecture
CAR-TEXTE        = LETTRE / DIGIT / "." / "-" / "'" / "/" / "&"   ; ni ";" ni "(" ni ")" ni ","
LETTRE           = MAJUSCULE / %x61-7A / lettre-accentuee
MAJUSCULE        = %x41-5A / majuscule-accentuee
```

- La ligne de créneau n° *i* (*i* de 0 à 47, soit la ligne *i* + 3 du fichier) couvre **de `i × 30 min` à `(i + 1) × 30 min`**.
- Une cellule vide peut s'écrire `vide` ou rester vide (pratique quand le fichier est édité dans un tableur). Le logiciel écrit toujours `vide`.
- Un BOM UTF-8 en début de fichier (ajouté par certains tableurs) est ignoré.

### 1.3 Correspondance créneau ↔ heure

| Créneau | Ligne du fichier | Horaire |
|---|---|---|
| 0 | 3 | 00h00 – 00h30 |
| 1 | 4 | 00h30 – 01h00 |
| 13 | 16 | 06h30 – 07h00 |
| 14 | 17 | 07h00 – 07h30 |
| 18 | 21 | 09h00 – 09h30 |
| 24 | 27 | 12h00 – 12h30 |
| 36 | 39 | 18h00 – 18h30 |
| 47 | 50 | 23h30 – 24h00 |

Formule : `créneau = heures × 2 + (minutes === 30 ? 1 : 0)`, `ligne = créneau + 3`.

### 1.4 Exemple

`data/reference/22_Dom_Jack.pla` reproduit l'annexe du CDC (l'adresse, absente de l'annexe, est inventée) :

```
M. Jack - - 12, rue des Lilas, 10000 Tiloint
lundi;mardi;mercredi;jeudi;vendredi;samedi;dimanche
vide;vide;vide;vide;vide;vide;vide                      ← créneau 0 (00h00)
…
vide;Infirmière (C. Smith);vide;vide;vide;vide;vide      ← créneau 14 (07h00)
…
```

### 1.5 Cellules incomplètes (lecture tolérante)

Une cellule qui ressemble à une intervention mais dont une partie manque n'est **pas** une erreur de format : elle est lue comme une intervention incomplète et signalée comme **anomalie** (c'est ce qui permet à SPF06 d'afficher « Données manquantes dans le fichier… »).

| Cellule | Lecture |
|---|---|
| `Infirmière` | profession `Infirmière`, intervenant manquant |
| `Infirmière ()` | profession `Infirmière`, intervenant manquant |
| `(C. Smith)` | profession manquante, intervenant `C. Smith` |

En revanche, un intervenant mal écrit (`Infirmière (Smith)`, `Infirmière (c. smith)`) est une **erreur de format**.

### 1.6 Intervention

Dans tout le logiciel, une **intervention** est une suite de **créneaux consécutifs** du même jour, chez le même bénéficiaire, avec la même profession et le même intervenant. Exemple : C. Smith mardi de 07h00 à 08h30 = **une** intervention de 3 créneaux.

### 1.7 Lecture tolérante

Pour accepter des fichiers produits ou retouchés à la main (tableur, éditeur de texte), le parseur est plus souple que la grammaire du §1.2 sur les points suivants. Le logiciel réécrit toujours le format canonique.

| Élément | Accepté en lecture | Écrit par le logiciel |
|---|---|---|
| Nom du fichier | `_Dom_` et `.pla` sans tenir compte de la casse ; `nom-court` : tout caractère sauf `/` et `\` | inchangé (le fichier n'est jamais renommé) |
| Séparateur de l'en-tête | `- -` entouré d'un ou plusieurs espaces | ` - - ` |
| Nom du bénéficiaire | tout texte jusqu'au séparateur (chiffres compris) | tel que lu |
| Voie et ville | tout caractère sauf la virgule (ex. « rue (bât. B) », « Tiloint Cedex 9 ») | tel que lu |
| Cellule libre | `vide` dans n'importe quelle casse, cellule vide ou ne contenant que des espaces | `vide` |
| Profession | tout caractère sauf `;`, `(` et `)` (virgule comprise) | telle que lue |
| Espace avant `(` | absent ou multiple (`Infirmière(C. Smith)`) | un espace |
| Intervenant | initiale majuscule, point, **un** espace, puis un nom commençant par une lettre (lettres, espaces, `-`, `'`) : `C. van Damme`, `É. D'Arc` | tel que lu |
| Fin de fichier | lignes vides finales, `;` en fin de ligne, BOM UTF-8 | sans |

Restent des **erreurs de format** : un mauvais nombre de lignes ou de cellules, une ligne des jours différente, une civilité autre que `M.` ou `Mme`, un en-tête sans ` - - `, une adresse sans virgules ou avec un numéro de plus de 4 chiffres, et un intervenant mal écrit (`C.Smith`, `CS. Smith`, `c. smith`).

---

## 2. Fichier iCalendar (`.ics`)

Format standard (RFC 5545) importé par Google Calendar, Thunderbird, Zimbra, Outlook…

### 2.1 Fichiers générés (export, SPF02)

```abnf
fichier-ics       = "BEGIN:VCALENDAR" CRLF
                    "VERSION:2.0" CRLF
                    "PRODID:-//Adom//GL02 CMN//FR" CRLF
                    "X-WR-CALNAME:" texte CRLF          ; « Planning de C. Smith - semaine 22 »
                    *evenement
                    "END:VCALENDAR" CRLF

evenement         = "BEGIN:VEVENT" CRLF
                    "UID:" uid CRLF
                    "DTSTAMP:" date-heure-utc CRLF
                    "DTSTART:" date-heure-locale CRLF
                    "DTEND:" date-heure-locale CRLF
                    "SUMMARY:" texte CRLF               ; « Infirmière - M. Jack »
                    "DESCRIPTION:" texte CRLF
                    "LOCATION:" texte CRLF              ; adresse du domicile
                    "END:VEVENT" CRLF

uid               = 1*(ALPHA / DIGIT / "-" / ".") "@adom"
date-heure-locale = date "T" heure                      ; heure locale « flottante » (sans fuseau)
date-heure-utc    = date "T" heure "Z"
date              = 4DIGIT 2DIGIT 2DIGIT                ; AAAAMMJJ
heure             = 2DIGIT 2DIGIT 2DIGIT                ; HHMMSS

texte             = *(caractere-sur / echappement)
echappement       = "\\" / "\;" / "\," / "\n"           ; \ ; , et retour à la ligne échappés
caractere-sur     = tout caractère UTF-8 sauf "\" ";" "," et les caractères de contrôle
CRLF              = %x0D.0A                             ; obligatoire, y compris en dernière ligne
```

- Les lignes de plus de 75 octets sont repliées (CRLF suivi d'un espace), comme le demande la RFC 5545, sans jamais couper un caractère accentué.
- Les heures sont écrites en heure locale sans fuseau : l'agenda les affiche telles quelles, quel que soit son fuseau.
- Le `UID` est construit à partir de l'année, de la semaine, du jour, du premier créneau, de l'intervenant et du bénéficiaire : il est stable d'un export à l'autre, donc un réimport met l'événement à jour au lieu de le dupliquer.

### 2.2 Fichiers acceptés à l'import (SPF03)

Le logiciel lit un sous-ensemble de la RFC 5545, suffisant pour les exports de Google Calendar, Thunderbird et Zimbra :

- dépliage des lignes repliées (ligne qui commence par un espace ou une tabulation) ;
- composants `VEVENT` (les autres composants, dont `VTIMEZONE`, sont ignorés) ;
- `DTSTART`, et `DTEND` ou `DURATION` (semaines, jours, heures, minutes, secondes : `P1W`, `P1D`, `PT1H30M`…), aux formats :
  - `AAAAMMJJTHHMMSS` : heure locale,
  - `AAAAMMJJTHHMMSSZ` : UTC, convertie en heure de Paris,
  - `DTSTART;TZID=Europe/Paris:AAAAMMJJTHHMMSS` : traitée comme une heure locale,
  - `DTSTART;VALUE=DATE:AAAAMMJJ` (ou simplement `AAAAMMJJ`) : journée entière ;
- `SUMMARY` : libellé de l'indisponibilité, échappements retirés (`\,` devient `,`, un retour à la ligne devient un espace).

Un fichier sans `BEGIN:VCALENDAR`, ou un événement sans `DTSTART` lisible, est une erreur de format. Les autres propriétés (`DESCRIPTION`, `RRULE`, `ATTENDEE`…) sont ignorées : **les événements répétés ne sont pris en compte qu'à leur première date**.

Les événements sont ramenés à la grille de 30 minutes : début arrondi à la demi-heure inférieure, fin à la demi-heure supérieure. Un événement à cheval sur plusieurs jours est découpé ; sans `DTEND` ni `DURATION`, une journée entière dure un jour et un événement horaire est ignoré (durée nulle, RFC 5545).

Un agenda importé est rangé dans `<dossier des plannings>/externes/<intervenant>.ics` (ex. `externes/C. Smith.ics`) : le nom du fichier est celui de l'intervenant, et le contenu est conservé tel quel. Ses événements sont relus à chaque commande, pour la semaine demandée.

---

## Écarts avec le CDC

| # | CDC (§5.2) | Retenu | Raison |
|---|---|---|---|
| F1 | `planning_interventions = 7 jour`, `jour = 48 (créneau ";" CRLF)` : 7 blocs de 48 lignes | grille de 48 lignes × 7 colonnes | contradictoire avec la ligne d'en-tête `lundi;…;dimanche` et avec le tableau de l'annexe ; la grille reste lisible et éditable dans un tableur |
| F2 | `adresse = num "," lieu "," code_postal ville` sans espaces ; `lieu` limité à rue / avenue / boulevard / lieu dit / impasse | espaces après les virgules et entre code postal et ville ; type de voie libre | l'exemple du CDC lui-même s'écrit avec des espaces ; « place », « chemin », « allée »… existent |
| F3 | `bénéficiaire = 1 'M.' \| 1 'Mme' WSP nom` | `civilite SP nom-personne` | même sens ; la règle du CDC est ambiguë (l'alternative porte sur tout le reste de la règle) |
| F4 | cellule vide = `vide` | `vide` ou chaîne vide en lecture, `vide` en écriture | tolérance pour l'édition dans un tableur |
| F5 | — | cellules incomplètes lues comme anomalies (§1.5) | permet le message « Données manquantes » de SPF06 |
| I1 | `horaire = 2DIGIT` | `HHMMSS` | exigé par la RFC 5545 |
| I2 | pas de `CRLF` après `UID` | `CRLF` après chaque propriété | erreur de grammaire |
| I3 | `"DESCRIPTION" " :"` | `DESCRIPTION:` | coquille |
| I4 | ligne `intervenant ", " "Planning de la semaine n°" …` dans `VCALENDAR` | propriété `X-WR-CALNAME` | une ligne libre rend le fichier invalide ; `X-WR-CALNAME` est l'extension reconnue par les agendas pour nommer un calendrier |
| I5 | `DTEND` après `LOCATION`, `PRODID = 1*ALPHA` | ordre libre (RFC 5545), `PRODID` au format `-//Organisation//Produit//Langue` | conformité RFC 5545 |
| I6 | pas d'échappement des textes | `\` `;` `,` et retours à la ligne échappés | sinon une adresse contenant des virgules est mal lue |
| A1 | numéro de semaine seul, pas d'année | option `--annee` ; par défaut l'année en cours, ou l'année précédente si le lundi de la semaine n'est pas encore arrivé | une date réelle est nécessaire pour l'iCalendar |
