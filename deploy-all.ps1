# Deploys ALL of NextNStream, from the local folders next to this one, in the safe order:
#   1. the micro-frontends   (nextnstream-mfe-*)    their new files go online, nobody uses them yet
#   2. the registry          (nextnstream-registry) the shell now points to them
#   3. the shell             (nextnstream-shell)    https://nextnstream.web.app
# Each step is the deploy.ps1 of that repository (tests, build, checks, deploy, live checks):
# the first failure stops everything, so a broken project never reaches the next steps.
#
# Usage, in PowerShell, from this folder:
#   .\deploy-all.ps1                                  everything
#   .\deploy-all.ps1 -SkipTests                       everything, without the unit tests
#   .\deploy-all.ps1 -Only contacts, shell            only some projects (still in the safe order)
# Names for -Only: score-manager, observability, cv, contacts, registry, shell
param(
    [switch]$SkipTests,
    [string[]]$Only
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent   # the folder that contains all the NextNStream repositories

# The safe order. To add a micro-frontend: add a line BEFORE registry.
$Projects = @(
    @{ Name = 'score-manager'; Folder = 'nextnstream-mfe-score-manager' },
    @{ Name = 'observability'; Folder = 'nextnstream-mfe-observability' },
    @{ Name = 'cv';            Folder = 'nextnstream-mfe-cv' },
    @{ Name = 'contacts';      Folder = 'nextnstream-mfe-contacts' },
    @{ Name = 'registry';      Folder = 'nextnstream-registry' },
    @{ Name = 'shell';         Folder = 'nextnstream-shell' }
)

if ($Only) {
    $known = $Projects | ForEach-Object { $_.Name }
    foreach ($name in $Only) {
        if ($known -notcontains $name) { throw "Unknown project '$name'. Use: $($known -join ', ')" }
    }
    $Projects = @($Projects | Where-Object { $Only -contains $_.Name })
}

# Check every folder BEFORE deploying anything
foreach ($p in $Projects) {
    $script = Join-Path (Join-Path $Root $p.Folder) 'deploy.ps1'
    if (-not (Test-Path $script)) { throw "$script not found: clone $($p.Folder) next to nextnstream-shell ($Root)" }
}

Write-Host "Deploying from: $Root" -ForegroundColor Yellow
Write-Host "Order: $(($Projects | ForEach-Object { $_.Name }) -join ' -> ')" -ForegroundColor Yellow

$results = @()
$started = Get-Date
foreach ($p in $Projects) {
    $folder = Join-Path $Root $p.Folder
    Write-Host "`n################ $($p.Name)  ($($p.Folder)) ################" -ForegroundColor Magenta
    $stepStart = Get-Date
    Push-Location $folder
    try {
        & (Join-Path $folder 'deploy.ps1') -SkipTests:$SkipTests
        $results += [pscustomobject]@{ Project = $p.Name; Result = 'OK'; Seconds = [int]((Get-Date) - $stepStart).TotalSeconds }
    }
    catch {
        $results += [pscustomobject]@{ Project = $p.Name; Result = 'FAILED'; Seconds = [int]((Get-Date) - $stepStart).TotalSeconds }
        $remaining = $Projects | Select-Object -Skip $results.Count
        foreach ($r in $remaining) { $results += [pscustomobject]@{ Project = $r.Name; Result = 'not run'; Seconds = 0 } }
        Write-Host "`n$($p.Name) FAILED: $($_.Exception.Message)" -ForegroundColor Red
        $results | Format-Table -AutoSize | Out-String | Write-Host
        Write-Host 'The projects deployed before this one are online; the ones after it were not touched.' -ForegroundColor Yellow
        Write-Host "Fix the problem, then resume with: .\deploy-all.ps1 -Only $(($Projects | Select-Object -Skip ($results.Count - $remaining.Count - 1) | ForEach-Object { $_.Name }) -join ', ')" -ForegroundColor Yellow
        exit 1
    }
    finally {
        Pop-Location
    }
}

$results | Format-Table -AutoSize | Out-String | Write-Host
$elapsed = (Get-Date) - $started
Write-Host "All deployed in $([math]::Floor($elapsed.TotalMinutes)) min $($elapsed.Seconds) s" -ForegroundColor Green
Write-Host 'Site: https://nextnstream.web.app'
