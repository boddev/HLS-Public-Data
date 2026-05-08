param(
  [string]$PackagePath = ".\agent-packages\dist"
)

$ErrorActionPreference = "Stop"
Write-Host "Agent package upload is tenant-specific. Packages ready in $PackagePath."
Get-ChildItem $PackagePath -Filter *.zip -ErrorAction SilentlyContinue | ForEach-Object {
  Write-Host "Package: $($_.FullName)"
}
