param(
  [switch]$PlanOnly,
  [string]$EnvFile = "..\setup\.env",
  [ValidateSet("azure-functions", "container-app")]
  [string]$DeployTarget = "azure-functions",
  [switch]$Provision,
  [switch]$Crawl
)

$ErrorActionPreference = "Stop"
Write-Host "Connector: hls-biorxiv"
Write-Host "Deploy target: $DeployTarget"

if ($PlanOnly) {
  Write-Host "Plan only: build hls-biorxiv, deploy runtime, optionally provision hlsbiorxiv, optionally trigger crawl."
  exit 0
}

npm install
npm run build

Write-Host "Deployment hook ready. Use setup\deploy-connector.ps1 for Azure resource creation."
if ($Provision) { Write-Host "Provision requested: POST /api/provision after deployment." }
if ($Crawl) { Write-Host "Initial crawl requested: POST /api/onDemandCrawl after deployment." }
