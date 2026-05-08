param(
  [Parameter(Mandatory=$true)]
  [string]$Connector,
  [switch]$PlanOnly
)

$ErrorActionPreference = "Stop"
if (!(Test-Path $Connector)) {
  throw "Connector path not found: $Connector"
}
Push-Location $Connector
try {
  .\deploy.ps1 -PlanOnly:$PlanOnly
} finally {
  Pop-Location
}
