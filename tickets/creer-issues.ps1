#Requires -Version 5.1
<#
.SYNOPSIS
  Crée les labels et les issues GitHub du projet GL02_CMN à partir des fichiers .md de ce dossier.
.DESCRIPTION
  Passe 1 : crée chaque issue (ou retrouve son numéro si une issue du même titre existe déjà).
  Passe 2 : remplace les références {{L03}} par #<numéro> et met à jour le contenu des issues.
  Prérequis : GitHub CLI (gh) installée et authentifiée (gh auth login).
.EXAMPLE
  .\creer-issues.ps1 -DryRun
.EXAMPLE
  .\creer-issues.ps1 -Repo MathsYeux/GL02_CMN
#>
param(
  [string]$Repo = 'MathsYeux/GL02_CMN',
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$utf8SansBom = New-Object System.Text.UTF8Encoding $false
$dossier = $PSScriptRoot

$lead   = 'MathsYeux'
$moyen  = 'nathVL'
$facile = 'Nanmegni-nyami-orlin-cabrel'

$labels = @(
  @{ Nom = 'lead';          Couleur = '5319e7'; Desc = 'Travail du lead dev' },
  @{ Nom = 'niveau:moyen';  Couleur = 'fbca04'; Desc = 'Difficulté moyenne' },
  @{ Nom = 'niveau:facile'; Couleur = '0e8a16'; Desc = 'Ticket guidé, bon premier ticket' },
  @{ Nom = 'socle';         Couleur = '1d76db'; Desc = 'Base technique commune' },
  @{ Nom = 'SPF01';         Couleur = 'c5def5'; Desc = 'Conflits' },
  @{ Nom = 'SPF02';         Couleur = 'c5def5'; Desc = 'Export iCalendar' },
  @{ Nom = 'SPF03';         Couleur = 'c5def5'; Desc = 'Import' },
  @{ Nom = 'SPF04';         Couleur = 'c5def5'; Desc = 'Planning par domicile' },
  @{ Nom = 'SPF05';         Couleur = 'c5def5'; Desc = 'Planning par intervenant' },
  @{ Nom = 'SPF06';         Couleur = 'c5def5'; Desc = 'Statistiques' },
  @{ Nom = 'tests';         Couleur = 'd93f0b'; Desc = 'Tests unitaires / intégration' },
  @{ Nom = 'doc';           Couleur = '0075ca'; Desc = 'Documentation' },
  @{ Nom = 'donnees';       Couleur = 'bfdadc'; Desc = 'Fichiers de données' }
)

# Ordre de création = ordre de lecture conseillé
$tickets = @(
  @{ Id='L01'; Fichier='L01-initialisation-projet.md';        Assigne=$lead;   Labels='lead,socle';                Titre='[L01] Initialiser le projet (Node 26, Jasmine, Caporal, Vega-Lite, CI)' },
  @{ Id='L02'; Fichier='L02-format-pla-et-abnf.md';           Assigne=$lead;   Labels='lead,socle,doc';            Titre='[L02] Définir le format .pla retenu et corriger les ABNF' },
  @{ Id='L03'; Fichier='L03-modele-parseur-utilitaires.md';   Assigne=$lead;   Labels='lead,socle,tests';          Titre='[L03] Modèle de données, parseur/sérialiseur .pla et utilitaires' },
  @{ Id='L04'; Fichier='L04-squelette-cli.md';                Assigne=$lead;   Labels='lead,socle';                Titre='[L04] Squelette de la CLI Caporal (une commande par fichier)' },
  @{ Id='E01'; Fichier='E01-jeu-de-donnees-test.md';          Assigne=$facile; Labels='niveau:facile,donnees';     Titre='[E01] Créer le jeu de données de test (.pla)' },
  @{ Id='L05'; Fichier='L05-spf01-conflits.md';               Assigne=$lead;   Labels='lead,SPF01,tests';          Titre='[L05] SPF01 – Détection des conflits entre plannings' },
  @{ Id='M01'; Fichier='M01-spf04-planning-domicile.md';      Assigne=$moyen;  Labels='niveau:moyen,SPF04';        Titre='[M01] SPF04 – Afficher le planning hebdomadaire d''un domicile' },
  @{ Id='M02'; Fichier='M02-spf05-planning-intervenant.md';   Assigne=$moyen;  Labels='niveau:moyen,SPF05';        Titre='[M02] SPF05 – Afficher le planning hebdomadaire d''un intervenant' },
  @{ Id='M03'; Fichier='M03-modification-creneau.md';         Assigne=$moyen;  Labels='niveau:moyen,SPF04,SPF05';  Titre='[M03] SPF04/SPF05 – Modifier un créneau avec contrôle des conflits' },
  @{ Id='M04'; Fichier='M04-spf03-import.md';                 Assigne=$moyen;  Labels='niveau:moyen,SPF03';        Titre='[M04] SPF03 – Importer un planning externe (.pla / .ics)' },
  @{ Id='E02'; Fichier='E02-spf02-export-icalendar.md';       Assigne=$facile; Labels='niveau:facile,SPF02';       Titre='[E02] SPF02 – Exporter le planning d''un intervenant en iCalendar' },
  @{ Id='E03'; Fichier='E03-spf06-calcul-statistiques.md';    Assigne=$facile; Labels='niveau:facile,SPF06';       Titre='[E03] SPF06 – Calculer les statistiques d''interventions' },
  @{ Id='E04'; Fichier='E04-spf06-visualisation-vegalite.md'; Assigne=$facile; Labels='niveau:facile,SPF06';       Titre='[E04] SPF06 – Générer les graphiques avec Vega-Lite' },
  @{ Id='L06'; Fichier='L06-tests-spf02-spf06.md';            Assigne=$lead;   Labels='lead,tests,SPF02,SPF06';    Titre='[L06] Tests unitaires SPF02 et SPF06' },
  @{ Id='L07'; Fichier='L07-tests-spf03-spf04-spf05.md';      Assigne=$lead;   Labels='lead,tests,SPF03,SPF04,SPF05'; Titre='[L07] Tests unitaires SPF03, SPF04, SPF05 et modification' },
  @{ Id='L08'; Fichier='L08-tests-integration-cli.md';        Assigne=$lead;   Labels='lead,tests';                Titre='[L08] Tests d''intégration de la CLI' },
  @{ Id='L09'; Fichier='L09-ecarts-cdc.md';                   Assigne=$lead;   Labels='lead,doc';                  Titre='[L09] Documenter les écarts au cahier des charges' },
  @{ Id='L10'; Fichier='L10-readme-et-livraison.md';          Assigne=$lead;   Labels='lead,doc';                  Titre='[L10] README utilisateur et livraison v1.0.0' }
)

function Invoke-Gh {
  param([string[]]$Arguments)
  $ErrorActionPreference = 'Continue'   # sinon PowerShell 5.1 transforme la sortie d'erreur de gh en exception
  $sortie = & gh @Arguments 2>&1
  return @{ Code = $LASTEXITCODE; Sortie = ($sortie | Out-String).Trim() }
}

function Write-Corps([string]$texte) {
  $tmp = [System.IO.Path]::GetTempFileName()
  [System.IO.File]::WriteAllText($tmp, $texte, $utf8SansBom)
  return $tmp
}

# --- Vérifications ---------------------------------------------------------
if (-not $DryRun) {
  if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw "GitHub CLI (gh) introuvable : https://cli.github.com/" }
  $auth = Invoke-Gh @('auth', 'status')
  if ($auth.Code -ne 0) { throw "gh n'est pas authentifié : lancez 'gh auth login'." }
}
foreach ($t in $tickets) {
  $chemin = Join-Path $dossier $t.Fichier
  if (-not (Test-Path $chemin)) { throw "Fichier manquant : $($t.Fichier)" }
  $t.Corps = [System.IO.File]::ReadAllText($chemin, [System.Text.Encoding]::UTF8)
}

# --- Labels ----------------------------------------------------------------
Write-Host "== Labels" -ForegroundColor Cyan
foreach ($l in $labels) {
  if ($DryRun) { Write-Host "  [dry-run] label $($l.Nom)"; continue }
  $r = Invoke-Gh @('label', 'create', $l.Nom, '--repo', $Repo, '--color', $l.Couleur, '--description', $l.Desc, '--force')
  if ($r.Code -ne 0) { Write-Warning "Label $($l.Nom) : $($r.Sortie)" } else { Write-Host "  ok  $($l.Nom)" }
}

# --- Passe 1 : création ----------------------------------------------------
Write-Host "== Passe 1 : création des issues" -ForegroundColor Cyan
$existantes = @{}
if (-not $DryRun) {
  $liste = Invoke-Gh @('issue', 'list', '--repo', $Repo, '--state', 'all', '--limit', '500', '--json', 'number,title')
  if ($liste.Code -ne 0) { throw "Impossible de lister les issues : $($liste.Sortie)" }
  foreach ($i in ($liste.Sortie | ConvertFrom-Json)) { $existantes[$i.title] = $i.number }
}

$numeros = @{}
$n = 1
foreach ($t in $tickets) {
  if ($DryRun) {
    $numeros[$t.Id] = "#?$n"; $n++
    Write-Host ("  [dry-run] {0}  -> {1}  [{2}]" -f $t.Titre, $t.Assigne, $t.Labels)
    continue
  }
  if ($existantes.ContainsKey($t.Titre)) {
    $numeros[$t.Id] = $existantes[$t.Titre]
    Write-Host "  existe déjà  #$($existantes[$t.Titre])  $($t.Titre)"
    continue
  }
  $tmp = Write-Corps "Contenu en cours de création…"
  $ghArgs = @('issue', 'create', '--repo', $Repo, '--title', $t.Titre, '--body-file', $tmp, '--label', $t.Labels, '--assignee', $t.Assigne)
  $r = Invoke-Gh $ghArgs
  if ($r.Code -ne 0 -and $r.Sortie -match 'assign|collaborat|not found|could not') {
    Write-Warning "Assignation à $($t.Assigne) impossible (invitation non acceptée ?). Création sans assignation."
    $ghArgs = @('issue', 'create', '--repo', $Repo, '--title', $t.Titre, '--body-file', $tmp, '--label', $t.Labels)
    $r = Invoke-Gh $ghArgs
  }
  Remove-Item $tmp -ErrorAction SilentlyContinue
  if ($r.Code -ne 0) { throw "Échec de création de $($t.Id) : $($r.Sortie)" }
  if ($r.Sortie -match '/issues/(\d+)') { $numeros[$t.Id] = [int]$Matches[1] } else { throw "Numéro introuvable pour $($t.Id) : $($r.Sortie)" }
  Write-Host "  créée  #$($numeros[$t.Id])  $($t.Titre)"
}

# --- Passe 2 : références croisées -----------------------------------------
Write-Host "== Passe 2 : références croisées et contenu" -ForegroundColor Cyan
foreach ($t in $tickets) {
  $corps = [regex]::Replace($t.Corps, '\{\{([LME]\d{2})\}\}', {
    param($m)
    $id = $m.Groups[1].Value
    if ($numeros.ContainsKey($id)) {
      $num = "$($numeros[$id])"
      if ($num.StartsWith('#')) { return "$num ($id)" } else { return "#$num ($id)" }
    }
    return $id
  })
  if ($DryRun) {
    $refs = ([regex]::Matches($t.Corps, '\{\{([LME]\d{2})\}\}') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique) -join ', '
    Write-Host "  [dry-run] $($t.Id) référence : $refs"
    continue
  }
  $tmp = Write-Corps $corps
  $r = Invoke-Gh @('issue', 'edit', "$($numeros[$t.Id])", '--repo', $Repo, '--body-file', $tmp)
  Remove-Item $tmp -ErrorAction SilentlyContinue
  if ($r.Code -ne 0) { Write-Warning "Mise à jour de $($t.Id) : $($r.Sortie)" } else { Write-Host "  ok  #$($numeros[$t.Id])  $($t.Id)" }
}

Write-Host "Terminé." -ForegroundColor Green
