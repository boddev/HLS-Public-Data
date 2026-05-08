param(
  [string]$OutputPath = ".\agent-packages\dist"
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutputPath | Out-Null
Get-ChildItem .\agent-packages -Directory | Where-Object { $_.Name -ne "dist" } | ForEach-Object {
  $zip = Join-Path $OutputPath "$($_.Name).zip"
  if (Test-Path $zip) { Remove-Item $zip }
  Compress-Archive -Path (Join-Path $_.FullName "*") -DestinationPath $zip
  Write-Host "Built $zip"
}
