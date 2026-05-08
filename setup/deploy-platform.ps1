param(
  [switch]$PlanOnly,
  [string]$EnvFile = ".\setup\.env"
)

$ErrorActionPreference = "Stop"
if ($PlanOnly) {
  Write-Host "Plan: build and deploy the platform API container or App Service."
  exit 0
}

npm install
npm run build -w @hls-connectors/common
npm run build -w connector-platform
