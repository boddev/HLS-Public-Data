param(
  [switch]$PlanOnly,
  [string]$EnvFile = ".\setup\.env",
  [ValidateSet("azure-functions", "container-app")]
  [string]$DeployTarget = "azure-functions",
  [switch]$SetAppSettings,
  [switch]$Provision,
  [switch]$Crawl
)

$ErrorActionPreference = "Stop"
$connectors = @("hls-pubmed", "hls-clinicaltrials", "hls-npi", "hls-icd10", "hls-biorxiv", "hls-cms", "hls-chembl")

foreach ($connector in $connectors) {
  Write-Host "Connector: $connector"
  if ($PlanOnly) {
    Write-Host "  Plan: build, deploy to $DeployTarget, set app settings: $SetAppSettings, provision: $Provision, crawl: $Crawl"
  } else {
    Push-Location $connector
    npm install
    npm run build
    Pop-Location
  }
}
