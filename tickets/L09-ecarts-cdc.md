## Contexte

Le CDC du groupe Octide contient des ambiguïtés et des exigences hors de portée d'un outil en ligne de commande. Chaque écart doit être **signalé et justifié** dans le rendu.

Dépend de : {{L02}} (à compléter au fil du projet, à finaliser en fin de projet)

## Travail à faire

`docs/ECARTS.md`, une entrée par écart : **exigence du CDC → ce que nous avons fait → justification**.

- [ ] **Format `.pla`** : contradiction entre l'en-tête et la règle `planning_interventions` ; choix d'une grille 48 × 7 (cf. {{L02}})
- [ ] **ABNF `.ics`** : heure sur 2 chiffres, `CRLF` manquant après `UID`, `" :"` sur `DESCRIPTION`, ligne « Planning de la semaine n° » non conforme → corrigés selon la RFC 5545 (`X-WR-CALNAME`)
- [ ] **Année** : absente des `.pla` (numéro de semaine seul) → option `--annee`, avec par défaut l'année en cours, ou l'année précédente si la semaine n'est pas encore arrivée
- [ ] **SPF04 / SPF05, SPNF04** : connexion par identifiants, base de données des bénéficiaires, contrôle d'accès, données médicales, sécurité → hors périmètre d'une CLI pour ce projet. Les « cases grisées » sont simulées par l'option `--intervenant`/`--en-tant-que` (créneaux des autres masqués, non modifiables).
- [ ] **Notifications** (SPF01, SPF04, SPF05) : remplacées par le rapport de la commande `conflits` (avec un code de sortie exploitable) et le refus de toute modification qui crée un conflit
- [ ] **Mise à jour des plannings personnalisés** (SPF04/05, traitement 4) : automatique, puisque le planning d'un intervenant est calculé à partir des fichiers de domicile, qui sont la source unique de vérité
- [ ] **Temps de trajet** (SPF05) : non pris en compte
- [ ] **SPF02** : un format « spécifique » par plateforme n'est pas nécessaire, car Google Calendar, Thunderbird et Zimbra importent tous l'iCalendar → export `.ics` unique, avec un message de repli pour une plateforme inconnue
- [ ] **SPF03** : le CDC indique `.pla` en entrée mais iCalendar en repli → les deux sont acceptés ; un `.ics` externe devient des indisponibilités de l'intervenant
- [ ] **SPF06** : visualisations produites en SVG via Vega-Lite
- [ ] **SPNF02** : Node 26 LTS, justification reprise du README
- [ ] **SPNF03** (ergonomie) : aide détaillée, messages d'erreur en français, sorties lisibles

## Critères d'acceptation

- relu par Nathan et Nanmegni ; chaque écart renvoie vers la section du CDC concernée
