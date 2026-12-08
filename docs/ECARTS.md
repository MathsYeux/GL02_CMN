# Écarts avec le cahier des charges

Ce document recense chaque point où le logiciel s'écarte du cahier des charges (CDC) rédigé par le groupe Octide (v3.0), avec la raison de cet écart. Pour chacun : **ce que demande le CDC** (avec la section concernée), **ce que nous faisons**, **pourquoi**, et son **statut**.

Le CDC présente lui-même ce projet comme un outil **en ligne de commande**, « dans le cadre de ce projet », dans la perspective d'une intégration future à un portail Internet départemental (§2.3). Plusieurs exigences des §5.1 décrivent pourtant une application multi-utilisateurs (connexion, notifications, base de données) : c'est la source de la plupart des écarts ci-dessous.

Statuts :
- ✅ **implémenté** : le comportement décrit est en place et couvert par les tests ; une **réserve** signale ce qui n'a pas pu être vérifié en conditions réelles ;
- ⛔ **hors périmètre** : volontairement non réalisé.

Version finale (ticket L09) : chaque écart a été relu en le confrontant au code livré ; les commandes, options, fonctions et messages cités existent tous dans le logiciel. Les numéros E1 à E18 sont fixes, car les commits et les autres documents y font référence.

---

## Récapitulatif

| # | Exigence du CDC | Ce que nous faisons | Statut |
|---|---|---|---|
| [E1](#e1--format-des-fichiers-pla-et-ics) | Formats `.pla` et `.ics` (§5.2) | Grammaires corrigées, détaillées dans [FORMATS.md](FORMATS.md) | ✅ |
| [E2](#e2--année-des-plannings) | Plannings repérés par un numéro de semaine (§5.2) | Option `--annee`, avec une valeur par défaut | ✅ |
| [E3](#e3--connexion-comptes-et-accès-restreint) | Connexion par identifiants, accès restreint (SPF04, SPF05) | Pas de comptes : un outil local, utilisé par le chef de secteur | ⛔ |
| [E4](#e4--base-de-données-des-bénéficiaires-et-données-médicales) | Base des bénéficiaires, données médicales (SPF05) | Seules les données des fichiers `.pla` sont utilisées | ⛔ |
| [E5](#e5--sécurité-des-données) | Données sécurisées (SPNF04) | Aucune donnée stockée hors des fichiers de l'utilisateur | ⛔ |
| [E6](#e6--notifications) | Notifications aux intervenants et chefs de secteur (SPF04, SPF05) | Rapport de la commande `conflits`, refus des modifications en conflit | ✅ |
| [E7](#e7--cases-grisées-et-vue-dun-intervenant) | « Cases grisées » non modifiables (SPF04, SPF05) | Options `--intervenant` et `--en-tant-que` | ✅ |
| [E8](#e8--plannings-personnalisés-par-intervenant) | Fichiers de planning personnalisés par intervenant (SPF04, SPF05) | Planning d'un intervenant calculé à partir des domiciles | ✅ |
| [E9](#e9--définition-dun-conflit) | Conflits « overlaps » (SPF01) | Deux types de conflits définis précisément, créneaux fusionnés | ✅ |
| [E10](#e10--temps-de-trajet) | Prise en compte du temps de trajet (SPF05) | Non pris en compte | ⛔ |
| [E11](#e11--surcharge-dun-même-type-dintervention) | Détection d'une « surcharge d'un même type d'intervention » (SPF04, SPF05) | Non détectée automatiquement | ⛔ |
| [E12](#e12--export-vers-une-plateforme-précise) | Format adapté à chaque plateforme d'agenda (SPF02) | Un seul format, iCalendar, et un message pour une plateforme inconnue | ✅ (réserve) |
| [E13](#e13--import-dun-planning-externe) | Import d'un emploi du temps externe au format `.pla` (SPF03) | `.pla` et `.ics` acceptés ; un `.ics` devient des indisponibilités | ✅ |
| [E14](#e14--visualisations-statistiques) | Visualisations statistiques exportées (SPF06) | Tableau texte et graphique SVG (Vega-Lite) | ✅ |
| [E15](#e15--données-manquantes) | Message « Données manquantes » (SPF06) | Cellules incomplètes lues comme anomalies | ✅ |
| [E16](#e16--compatibilité-planinfo) | Compatibilité avec PlanInfo (SPNF01) | Format reconstruit d'après le CDC, sans fichier réel | ✅ (réserve) |
| [E17](#e17--langage-et-version) | JavaScript (SPNF02) | Node.js 26 LTS | ✅ |
| [E18](#e18--ergonomie) | Interface ergonomique (SPNF03) | Aide en français, messages clairs, affichage adapté au terminal | ✅ |

---

## Formats et données

### E1 — Format des fichiers `.pla` et `.ics`

- **CDC (§5.2)** : grammaires ABNF des fichiers `.pla` et iCalendar.
- **Ce que nous faisons** : les grammaires sont corrigées et documentées dans [FORMATS.md](FORMATS.md), dont la section *Écarts avec le CDC* détaille chaque différence (F1 à F5 pour `.pla`, I1 à I6 pour `.ics`). Les principales :
  - **F1** : le CDC décrit à la fois une grille (ligne d'en-tête `lundi;…;dimanche`, tableau de l'annexe) et 7 blocs de 48 lignes (règle `planning_interventions`). Nous avons retenu la grille de 48 lignes × 7 colonnes ;
  - **I1 à I4** : l'heure sur 2 chiffres, le retour à la ligne manquant après `UID`, la coquille `" :"` et la ligne libre « Planning de la semaine n° » rendraient le fichier iCalendar invalide. Nous suivons la RFC 5545.
- **Pourquoi** : le CDC se contredit sur `.pla`, et un `.ics` généré à la lettre ne s'importerait dans aucun agenda.
- **Statut** : ✅ pour `.pla` (lecture, écriture) et pour `.ics` (génération, E02 ; lecture, M04), avec un test d'aller-retour export → import.

### E2 — Année des plannings

- **CDC (§5.2)** : un fichier `.pla` ne porte qu'un numéro de semaine sur 2 chiffres, dans son nom.
- **Ce que nous faisons** : option `--annee` sur les commandes qui ont besoin de dates réelles. Par défaut, c'est l'année en cours si le lundi de la semaine est déjà arrivé, l'année précédente sinon.
- **Précisions** : le CDC ne définit pas non plus la semaine ni le fuseau horaire. Nous retenons la **semaine ISO 8601** (du lundi au dimanche ; la semaine 1 est celle qui contient le 4 janvier, certaines années ont 53 semaines) et l'**heure de Paris** : les heures d'un `.pla` sont des heures locales, les heures UTC d'un agenda importé sont converties en heure de Paris (été comme hiver), et l'export écrit des heures locales sans fuseau.
- **Pourquoi** : un agenda iCalendar a besoin de dates complètes (SPF02, SPF03). Sans année, la semaine 22 ne correspond à aucune date précise.
- **Statut** : ✅ la règle est implémentée, testée et utilisée par `exporter` (E02), `importer` et, dès qu'un agenda a été importé, par `conflits`, `planning-intervenant` et `modifier` (M04). Sans agenda importé, ces commandes n'ont pas besoin de l'année.

### E15 — Données manquantes

- **CDC (SPF06, gestion des erreurs)** : en cas de données manquantes dans un fichier, afficher « Données manquantes dans le fichier, veuillez le vérifier et le compléter. »
- **Ce que nous faisons** : une cellule à moitié remplie (profession sans intervenant, ou l'inverse) n'est pas une erreur de format. Elle est lue comme une **anomalie**, avec sa ligne. Les commandes d'affichage la signalent en avertissement, `conflits` l'ignore en le signalant, et les statistiques affichent le message exact du CDC, suivi du fichier et de la ligne concernés. `stats-jour` ne vérifie que le domicile demandé, `stats-semaine` tous ceux de la semaine : une case incomplète chez un bénéficiaire ne bloque pas les statistiques d'un autre.
- **Pourquoi** : le CDC distingue un format invalide (SPF01) d'une donnée manquante (SPF06). Rejeter tout le fichier empêcherait de consulter le reste du planning.
- **Statut** : ✅ lecture des anomalies, avertissements et message de SPF06 (E03).

---

## Utilisateurs, accès et sécurité

### E3 — Connexion, comptes et accès restreint

- **CDC (SPF04 et SPF05, traitements 1 et 5)** : l'intervenant se connecte avec ses identifiants ; les plannings complets ne sont visibles que par les chefs de secteur, « avec un accès restreint ».
- **Ce que nous faisons** : aucun compte, aucune connexion. L'outil est utilisé par le chef de secteur sur les fichiers auxquels il a déjà accès. La vue d'un intervenant est simulée par une option (voir E7).
- **Pourquoi** : le CDC lui-même fixe pour ce projet une interface en ligne de commande (§2.3). La gestion d'identités relève du futur portail départemental, qui dispose de sa propre authentification.
- **Statut** : ⛔ hors périmètre.

### E4 — Base de données des bénéficiaires et données médicales

- **CDC (SPF05, préconditions)** : les bénéficiaires sont enregistrés dans une base de données (nom, adresse, téléphone, données médicales), avec un accès selon le rôle.
- **Ce que nous faisons** : seules les informations présentes dans les fichiers `.pla` sont utilisées (civilité, nom, adresse). Aucune base de données.
- **Pourquoi** : le format `.pla` ne contient pas ces données, et stocker des données médicales imposerait des obligations (RGPD, hébergement de données de santé) sans commune mesure avec ce projet.
- **Statut** : ⛔ hors périmètre.

### E5 — Sécurité des données

- **CDC (SPNF04)** : « Les données utilisées et stockées sur le logiciel seront sécurisées. »
- **Ce que nous faisons** : le logiciel ne stocke rien de son côté. Il lit et écrit uniquement les fichiers que l'utilisateur lui désigne, et n'envoie aucune donnée sur le réseau. La sécurité repose sur les droits d'accès du poste et des dossiers de l'utilisateur.
- **Pourquoi** : sans serveur ni base de données (E3, E4), il n'y a pas de données propres au logiciel à protéger. Le chiffrement et le contrôle d'accès relèveront du portail.
- **Statut** : ⛔ hors périmètre (exigence sans objet pour un outil local).

### E6 — Notifications

- **CDC (SPF04 et SPF05, gestion des erreurs)** : en cas de surcharge ou d'*overlap*, le système envoie une notification aux intervenants concernés, ou informe directement les chefs de secteur.
- **Ce que nous faisons** :
  - la commande `conflits` produit un rapport (texte ou JSON) et sort avec le **code 2** s'il y a au moins un conflit, ce qui permet de l'automatiser (tâche planifiée, script, futur portail) ;
  - la commande `modifier` refuse toute modification qui créerait un conflit, en affichant le rapport, sauf si on force avec `--forcer`.
- **Pourquoi** : sans comptes ni messagerie (E3), il n'y a personne à notifier. Le chef de secteur, seul utilisateur, est informé directement par l'outil.
- **Statut** : ✅ rapport et code de sortie (L05), refus des modifications en conflit avec le rapport, sauf `--forcer` (M03).

### E7 — Cases grisées et vue d'un intervenant

- **CDC (SPF04 et SPF05, postconditions)** : l'intervenant voit les créneaux déjà occupés par d'autres en « cases grisées », avec seulement le type de service, et ne peut modifier que les siens.
- **Ce que nous faisons** :
  - `planning-domicile … --intervenant "C. Smith"` affiche ses créneaux en clair et ceux des autres sous la forme `occupé (Infirmière)`, sans le nom de l'autre intervenant ;
  - `modifier … --en-tant-que "C. Smith"` refuse de modifier un créneau occupé par un autre intervenant.
- **Pourquoi** : c'est la traduction en ligne de commande des cases grisées, sans authentification (E3).
- **Statut** : ✅ affichage (M01) et restriction des modifications (M03). Un refus indique seulement le type de l'intervention occupant le créneau, jamais le nom de l'autre intervenant.

### E8 — Plannings personnalisés par intervenant

- **CDC (SPF04 et SPF05, entrées, sorties et traitement 4)** : des fichiers de planning « personnalisés par intervenant », dont toute modification doit entraîner la « mise à jour de tous les plannings personnalisés ».
- **Ce que nous faisons** : il n'existe qu'un seul type de fichier, le planning d'un domicile (`.pla`), qui est la **source unique de vérité**. Le planning d'un intervenant est **calculé** à la demande à partir de tous les domiciles de la semaine (`planning-intervenant`).
- **Pourquoi** : le CDC ne définit aucun format pour un fichier par intervenant. Surtout, deux copies des mêmes données finissent toujours par diverger. Une modification du domicile est donc visible immédiatement dans le planning de chaque intervenant, ce qui garantit la cohérence demandée sans mécanisme de mise à jour.
- **Statut** : ✅ `planning-intervenant` (M02), en grille ou en liste avec les adresses, et `modifier` (M03) : une modification du fichier d'un domicile apparaît immédiatement dans le planning de chaque intervenant.

---

## Fonctionnalités

### E9 — Définition d'un conflit

- **CDC (SPF01)** : détecter les « conflits entre plusieurs plannings, les overlaps », y compris quand on crée ou modifie un planning sur un créneau déjà occupé.
- **Ce que nous faisons** : deux types de conflits.
  - **Chevauchement** : un même intervenant planifié dans deux domiciles ou plus sur le même créneau. Une case `.pla` ne contenant qu'une intervention, il ne peut pas y avoir de conflit à l'intérieur d'un même domicile.
  - **Indisponibilité** : un intervenant planifié pendant un créneau de son agenda externe importé (SPF03).

  Les créneaux consécutifs en conflit forment un seul conflit, limité à la partie commune. Le rapport reprend la forme de l'exemple du CDC (« Conflit détecté : Jour : … / Horaire : … / Intervenant : … / Bénéficiaires : … / Type : … »). La vérification avant modification passe par la fonction `verifierCreneau`.
- **Format du rapport** : il suit l'exemple du CDC, à deux détails près : les horaires sont écrits `09h00-10h00` (et non `9h-10h`), puisque les créneaux font 30 minutes, et le libellé s'accorde (`Bénéficiaire` ou `Bénéficiaires`). `--json` donne le même rapport pour un autre programme, et le code de sortie vaut 2 s'il y a au moins un conflit.
- **Pourquoi** : le CDC ne définit pas formellement un conflit. Ces deux cas sont ceux que permettent les données disponibles.
- **Statut** : ✅ chevauchements et rapport (L05), vérifiés sur le jeu de test, et indisponibilités issues des agendas importés (M04).

### E10 — Temps de trajet

- **CDC (SPF05, préconditions)** : assurer la cohérence des interventions, « prise en compte du temps de trajet entre les lieux d'intervention ».
- **Ce que nous faisons** : deux interventions consécutives dans deux domiciles différents ne sont pas signalées.
- **Pourquoi** : le calcul d'un temps de trajet demande un service de géolocalisation (accès réseau, coût) ou une table de distances que le CDC ne fournit pas. Avec des créneaux de 30 minutes, un temps fixe arbitraire produirait de nombreux faux conflits.
- **Statut** : ⛔ non réalisé (décision d'équipe).

### E11 — Surcharge d'un même type d'intervention

- **CDC (SPF04 et SPF05, gestion des erreurs n° 1)** : une « surcharge d'un même type d'intervention » perçue par un intervenant doit pouvoir être signalée aux autres.
- **Ce que nous faisons** : pas de détection automatique. Le planning du domicile affiche toutes les interventions avec leur type, ce qui permet au chef de secteur de la repérer.
- **Pourquoi** : le CDC ne précise pas à partir de quand il y a surcharge, et ce signalement suppose des notifications (E6).
- **Statut** : ⛔ non réalisé.

### E12 — Export vers une plateforme précise

- **CDC (SPF02)** : l'utilisateur indique sa plateforme (Thunderbird, Zimbra, Google Calendar…) et reçoit un fichier dans un format compatible. Si le format demandé est trop spécifique, export générique iCalendar avec un message.
- **Ce que nous faisons** : un seul format, **iCalendar (`.ics`)**, quelle que soit la valeur de `--plateforme`. Pour une plateforme non reconnue, le même fichier est produit, avec le message de repli prévu par le CDC (gestion des erreurs 2a). Le planning exporté est celui de l'intervenant dans les fichiers `.pla` : il n'y a pas d'« agenda professionnel sur le système » (E3).
- **Pourquoi** : Google Calendar, Thunderbird et Zimbra importent tous nativement l'iCalendar, que le CDC désigne lui-même comme format standard (§2.3). Un format par plateforme n'apporterait rien.
- **Statut** : ✅ commande `exporter` (E02) ; fichiers conformes à la RFC 5545 (lignes repliées à 75 octets) et relus à l'identique par l'import. **Réserve** : vérifiés avec un lecteur iCalendar et par l'aller-retour export → import, mais pas encore par un import dans Google Calendar, Thunderbird ou Zimbra.

### E13 — Import d'un planning externe

- **CDC (SPF03)** : un intervenant externe importe son emploi du temps hors Adom « dans un format standard (.pla) », ou en iCalendar s'il ne peut pas produire ce format.
- **Ce que nous faisons** : la commande `importer` accepte les deux formats.
  - Un **`.pla`** (planning d'un domicile, par exemple venant de PlanInfo) est validé, contrôlé contre la semaine demandée (« semaines incompatibles », SPF01), puis ajouté au dossier des plannings.
  - Un **`.ics`** (agenda d'un intervenant) est rattaché à l'intervenant désigné. Ses événements deviennent des **indisponibilités**, prises en compte par la détection des conflits (E9) et affichées dans son planning.
  - C'est le chef de secteur qui lance `importer`, à partir du fichier que lui transmet l'intervenant : sans comptes (E3), l'intervenant ne l'importe pas lui-même. Un agenda déjà importé n'est remplacé qu'avec `--ecraser`.
- **Pourquoi** : le `.pla` décrit le planning d'un domicile, pas l'agenda d'une personne. Les agendas des libéraux sont presque toujours exportables en iCalendar.
- **Statut** : ✅ commande `importer` (M04). Les agendas sont rangés dans `<dossier>/externes/<intervenant>.ics` ; les heures UTC sont converties en heure de Paris, été comme hiver. **Limite** : les événements répétés (`RRULE`, ex. « tous les mardis ») ne sont lus qu'à leur première date ; l'intervenant doit exporter son agenda en événements simples, ce que proposent la plupart des agendas.

### E14 — Visualisations statistiques

- **CDC (SPF06)** : générer et exporter des visualisations, pour le nombre d'intervenants par jour chez un bénéficiaire et le nombre d'interventions dans la semaine. Le type de statistique est choisi par l'utilisateur.
- **Ce que nous faisons** : deux commandes, `stats-jour` et `stats-semaine` (cette dernière avec `--par total|domicile|intervenant`). Elles affichent un tableau texte et, avec `--graphique fichier.svg`, exportent un diagramme en barres généré par Vega-Lite. Une **intervention** est une suite de créneaux consécutifs du même intervenant, le même jour, chez le même bénéficiaire.
- **Pourquoi** : le SVG s'ouvre dans tout navigateur et s'insère dans un rapport d'activité. Le CDC ne définit pas ce qu'est une intervention : compter des créneaux de 30 minutes gonflerait artificiellement les chiffres.
- **Statut** : ✅ calculs et tableaux texte (`stats-jour`, `stats-semaine`, E03), chiffres vérifiés sur le jeu de test, et graphiques SVG avec `--graphique` (E04).

---

## Exigences non fonctionnelles

### E16 — Compatibilité PlanInfo

- **CDC (SPNF01)** : être compatible avec PlanInfo pour importer ses fichiers.
- **Ce que nous faisons** : le format `.pla` est implémenté d'après la grammaire et l'annexe du CDC (E1), et le fichier de référence `data/reference/22_Dom_Jack.pla` reproduit l'annexe. La lecture tolère les variantes probables d'un fichier exporté ou retouché dans un tableur : fins de ligne Windows ou Unix, BOM, cases vides, `;` final.
- **Pourquoi** : aucun fichier réel produit par PlanInfo n'était disponible.
- **Statut** : ✅ avec une **réserve** : la compatibilité est garantie avec le format décrit par le CDC, pas vérifiée sur un vrai fichier PlanInfo.

### E17 — Langage et version

- **CDC (SPNF02)** : développement en JavaScript, sans version imposée.
- **Ce que nous faisons** : Node.js **26**, modules ES, avec Caporal (interface), Jasmine (tests) et Vega-Lite (graphiques).
- **Pourquoi** : Node 26 est la version *Active LTS* depuis octobre 2026, la plus récente branche recommandée pour la production, avec un support de sécurité jusqu'en avril 2029.
- **Statut** : ✅.

### E18 — Ergonomie

- **CDC (SPNF03)** : une interface ergonomique et simple d'utilisation.
- **Ce que nous faisons** : pour une interface en ligne de commande, cela se traduit ainsi :
  - une aide en français pour chaque commande, avec des exemples (`adom <commande> --help`) ;
  - des messages d'erreur en français, qui indiquent le fichier, la ligne et la correction attendue, sans pile d'appels technique ; les erreurs de saisie de Caporal sont traduites ;
  - une recherche des noms insensible à la casse et aux accents (« jack », « M. JACK »), et une proposition de la commande la plus proche en cas de faute de frappe ;
  - des tableaux qui s'adaptent à la largeur du terminal, avec le nom des intervenants toujours visible ;
  - une sortie JSON et des codes de sortie documentés, pour l'automatisation et le futur portail.
- **Pourquoi** : le CDC fixe la ligne de commande comme interface du projet (§2.3).
- **Statut** : ✅ pour les commandes existantes ; à maintenir sur les suivantes.
