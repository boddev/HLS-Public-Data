param(
  [switch]$PlanOnly,
  [string]$EnvFile = ".\setup\.env",
  [string]$DeployTarget = "",
  [switch]$SetAppSettings,
  [switch]$Provision,
  [switch]$Crawl,
  [string]$PlatformUrl = "",
  [string]$PlatformTenantId = "",
  [string]$RegistrySharedSecret = "",
  [string[]]$Connectors = @("hls-pubmed", "hls-clinicaltrials", "hls-npi", "hls-icd10", "hls-biorxiv", "hls-cms", "hls-chembl")
)

$ErrorActionPreference = "Stop"

foreach ($connector in $Connectors) {
  if ($DeployTarget -and $DeployTarget -notin @("azure-functions", "container-app")) {
    throw "DeployTarget must be 'azure-functions' or 'container-app'."
  }

  $deployParams = @{
    Connector = $connector
    EnvFile = $EnvFile
  }
  if ($DeployTarget) { $deployParams.DeployTarget = $DeployTarget }
  if ($PlanOnly) { $deployParams.PlanOnly = $true }
  if ($SetAppSettings) { $deployParams.SetAppSettings = $true }
  if ($Provision) { $deployParams.Provision = $true }
  if ($Crawl) { $deployParams.Crawl = $true }
  if ($PlatformUrl) { $deployParams.PlatformUrl = $PlatformUrl }
  if ($PlatformTenantId) { $deployParams.PlatformTenantId = $PlatformTenantId }
  if ($RegistrySharedSecret) { $deployParams.RegistrySharedSecret = $RegistrySharedSecret }

  & "$PSScriptRoot\deploy-connector.ps1" @deployParams
}
