# Deploys the NextNStream shell FROM THIS FOLDER (your local code, committed or not) to Firebase Hosting,
# after testing and building it, and checks that the live site serves exactly what was built.
# Usage, in PowerShell:   .\deploy.ps1            (add -SkipTests to skip the unit tests)
# Needs: Node.js 24 and the Firebase CLI (npm install -g firebase-tools), `firebase login` done once.
param([switch]$SkipTests)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$Project = 'score-manager-516407'
$Site    = 'nextnstream'
$Url     = "https://$Site.web.app"

function Invoke-Step([string]$Title, [scriptblock]$Command) {
    Write-Host "`n==> $Title" -ForegroundColor Cyan
    & $Command
    if ($LASTEXITCODE -ne 0) { throw "Step failed: $Title" }
}

# GET a URL without any cache; returns @{ Code; Headers; Body }
function Get-Live([string]$Address) {
    $headersFile = [System.IO.Path]::GetTempFileName()
    $bodyFile = [System.IO.Path]::GetTempFileName()
    try {
        $code = curl.exe -s -H 'Cache-Control: no-cache' -D $headersFile -o $bodyFile -w '%{http_code}' "$Address`?nocache=$(Get-Random)"
        return @{
            Code    = $code
            Headers = Get-Content -Raw $headersFile
            Body    = [System.IO.File]::ReadAllText($bodyFile)
        }
    }
    finally {
        Remove-Item $headersFile, $bodyFile -ErrorAction SilentlyContinue
    }
}

# Same JSON content? (ignores formatting and line endings)
function Test-SameJson([string]$A, [string]$B) {
    try {
        return ((ConvertFrom-Json $A | ConvertTo-Json -Depth 20 -Compress) -eq (ConvertFrom-Json $B | ConvertTo-Json -Depth 20 -Compress))
    }
    catch {
        return $false   # not JSON (e.g. an error page)
    }
}

# --- Required tools: stop now rather than after a long build ---
foreach ($tool in 'node', 'npm', 'firebase', 'curl.exe') {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        $hint = @{
            'node'     = 'install Node.js 24 LTS: winget install OpenJS.NodeJS.LTS, then reopen the terminal'
            'npm'      = 'it comes with Node.js: reinstall Node.js 24 LTS'
            'firebase' = 'npm install -g firebase-tools, then firebase login'
            'curl.exe' = 'it ships with Windows 10/11: check that C:\Windows\System32 is on the PATH'
        }[$tool]
        throw "'$tool' not found: $hint"
    }
}

Write-Host "Deploying from: $PSScriptRoot" -ForegroundColor Yellow
if (Get-Command git -ErrorAction SilentlyContinue) {
    $ErrorActionPreference = 'Continue'
    $changes = git status --porcelain 2>$null
    $ErrorActionPreference = 'Stop'
    if ($changes) { Write-Host 'Note: there are uncommitted changes, they will be deployed too' -ForegroundColor Yellow }
}

# --- Firebase Hosting site (created automatically the first time) ---
$ErrorActionPreference = 'Continue'   # read the CLI's answer ourselves, warnings on stderr are not errors
$sites = (firebase hosting:sites:list --project $Project --json 2>$null) -join "`n"
$listOk = ($LASTEXITCODE -eq 0)
$ErrorActionPreference = 'Stop'
if (-not $listOk) { throw "Firebase CLI can't read the project ${Project}: run firebase login (and check you can open the project in the Firebase console)" }
$siteExists = $sites -match ('/sites/' + [regex]::Escape($Site) + '"')
if (-not $siteExists) {
    Invoke-Step "Create the Firebase Hosting site $Site" { firebase hosting:sites:create $Site --project $Project }
}

$Dist = 'dist\shell\browser'
$Public = 'https://nextnstream.web.app'

if (-not (Test-Path node_modules)) {
    Invoke-Step 'Install dependencies (npm ci)' { npm ci }
}
if (-not $SkipTests) {
    Invoke-Step 'Unit tests' { npm test }
}
Invoke-Step 'Production build' { npm run build }

# --- Check the build before publishing it ---
foreach ($file in 'index.html', 'app.html', 'remoteEntry.json', 'robots.txt', 'sitemap.xml', 'og-image.jpg', 'ads.txt', 'favicon.svg') {
    if (-not (Test-Path (Join-Path $Dist $file))) { throw "$file missing from $Dist" }
}
Write-Host 'Build check OK' -ForegroundColor Green

# --- The shell is useless without the registry: check it before going live ---
$registry = Get-Live 'https://nextnstream-registry.web.app/registry.json'
if ($registry.Code -ne '200') {
    throw "The registry answers HTTP $($registry.Code): deploy nextnstream-registry first (the shell would start without micro-frontends)"
}
$names = (ConvertFrom-Json $registry.Body).microFrontends | ForEach-Object { $_.name }
Write-Host "Registry OK: $($names -join ', ')" -ForegroundColor Green

Invoke-Step "Deploy to Firebase Hosting ($Site)" { firebase deploy --only hosting --project $Project --non-interactive }

# --- Check the live site ---
$localEntry = [System.IO.File]::ReadAllText((Resolve-Path (Join-Path $Dist 'remoteEntry.json')))
$live = Get-Live "$Public/remoteEntry.json"
if ($live.Code -eq '200' -and (Test-SameJson $live.Body $localEntry)) {
    Write-Host 'The live site serves the build just made' -ForegroundColor Green
} else {
    Write-Warning "The live remoteEntry.json (HTTP $($live.Code)) differs from the one just built (CDN still updating? retry in a minute)"
}
$pages = @('/') + ((ConvertFrom-Json $registry.Body).microFrontends | ForEach-Object { "/$($_.path)" }) + @('/privacy')
foreach ($path in $pages) {
    $page = Get-Live "$Public$path"
    if ($page.Code -ne '200' -or $page.Body -notmatch '<nns-root') { throw "$Public$path does not serve the app (HTTP $($page.Code))" }
}
Write-Host "Pages OK: $($pages -join ' ')" -ForegroundColor Green
# Each page must declare its own address, or Google treats it as a copy of another page
foreach ($page in (Get-Content -Raw 'src\app\seo-pages.json' | ConvertFrom-Json)) {
    $canonical = "<link rel=`"canonical`" href=`"$Public$($page.path)`">"
    if (-not (Get-Live "$Public$($page.path)").Body.Contains($canonical)) { throw "$Public$($page.path) has the wrong canonical URL" }
}
Write-Host 'Canonical URLs OK' -ForegroundColor Green
foreach ($file in 'robots.txt', 'sitemap.xml', 'og-image.jpg', 'ads.txt') {
    $code = (Get-Live "$Public/$file").Code
    if ($code -ne '200') { throw "$Public/$file answers HTTP $code" }
}
Write-Host 'robots.txt, sitemap.xml, og-image.jpg, ads.txt OK' -ForegroundColor Green

Write-Host "`nDeployed the shell" -ForegroundColor Green
Write-Host "Site: $Public"
