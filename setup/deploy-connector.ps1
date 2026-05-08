param(
  [Parameter(Mandatory=$true)]
  [string]$Connector,
  [string]$EnvFile = ".\setup\.env",
  [string]$DeployTarget = "",
  [switch]$PlanOnly,
  [switch]$SetAppSettings,
  [switch]$Provision,
  [switch]$Crawl,
  [string]$PlatformUrl = "",
  [string]$PlatformTenantId = "",
  [string]$RegistrySharedSecret = "",
  [string]$ResourceGroup = "",
  [string]$Location = "",
  [string]$AcrName = "",
  [string]$ContainerAppsEnvironment = "",
  [string]$ImageTag = ""
)

$ErrorActionPreference = "Stop"

function Read-EnvFile {
  param([string]$Path)
  $values = @{}
  if (!(Test-Path $Path)) {
    return $values
  }

  Get-Content $Path | ForEach-Object {
    $line = $_.Trim()
    if ($line.Length -eq 0 -or $line.StartsWith("#") -or !$line.Contains("=")) {
      return
    }

    $parts = $line.Split("=", 2)
    $values[$parts[0].Trim()] = $parts[1].Trim()
  }
  return $values
}

function Select-Value {
  param(
    [string]$Explicit,
    [hashtable]$EnvValues,
    [string]$Name,
    [string]$Default = ""
  )
  if (![string]::IsNullOrWhiteSpace($Explicit)) { return $Explicit }
  if ($EnvValues.ContainsKey($Name) -and ![string]::IsNullOrWhiteSpace($EnvValues[$Name])) { return $EnvValues[$Name] }
  return $Default
}

function Invoke-LoggedCommand {
  param(
    [string]$Command,
    [switch]$PlanOnly
  )
  if ($PlanOnly) {
    Write-Host "PLAN> $Command"
    return
  }
  Write-Host "RUN > $Command"
  Invoke-Expression $Command
  if ($LASTEXITCODE -ne 0) {
    throw "Command failed with exit code $LASTEXITCODE."
  }
}

function Invoke-External {
  param(
    [string]$FilePath,
    [string[]]$Arguments,
    [string]$Display,
    [switch]$PlanOnly
  )
  if ($PlanOnly) {
    Write-Host "PLAN> $Display"
    return
  }
  Write-Host "RUN > $Display"
  & $FilePath @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "$FilePath failed with exit code $LASTEXITCODE."
  }
}

function Get-ConnectorId {
  param([string]$ConnectorPath)
  $envExample = Join-Path $ConnectorPath ".env.example"
  if (!(Test-Path $envExample)) {
    return $ConnectorPath
  }

  $line = Get-Content $envExample | Where-Object { $_ -match "^CONNECTOR_ID=" } | Select-Object -First 1
  if (!$line) {
    return $ConnectorPath
  }
  return $line.Split("=", 2)[1].Trim()
}

function Require-Value {
  param(
    [string]$Value,
    [string]$Name,
    [switch]$PlanOnly
  )
  if ([string]::IsNullOrWhiteSpace($Value)) {
    if ($PlanOnly) {
      Write-Host "PLAN warning: $Name is not set."
    } else {
      throw "$Name is required."
    }
  }
}

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $repoRoot

if (!(Test-Path $Connector)) {
  throw "Connector path not found: $Connector"
}

$envValues = Read-EnvFile -Path $EnvFile
$deployTarget = Select-Value $DeployTarget $envValues "DEPLOY_TARGET" "container-app"
if ($deployTarget -notin @("azure-functions", "container-app")) {
  throw "DEPLOY_TARGET must be 'azure-functions' or 'container-app'."
}
$resourceGroup = Select-Value $ResourceGroup $envValues "RESOURCE_GROUP" "hls-connectors-rg"
$location = Select-Value $Location $envValues "LOCATION" "northcentralus"
$acrName = Select-Value $AcrName $envValues "ACR_NAME"
$containerAppsEnvironment = Select-Value $ContainerAppsEnvironment $envValues "CONTAINER_APPS_ENVIRONMENT"
$imageTag = Select-Value $ImageTag $envValues "IMAGE_TAG" "latest"
$platformUrl = Select-Value $PlatformUrl $envValues "PLATFORM_URL"
$platformTenantId = Select-Value $PlatformTenantId $envValues "PLATFORM_TENANT_ID" "internal"
$registrySharedSecret = Select-Value $RegistrySharedSecret $envValues "REGISTRY_SHARED_SECRET"
$storageAccountName = Select-Value "" $envValues "STORAGE_ACCOUNT_NAME"
if ([string]::IsNullOrWhiteSpace($storageAccountName)) { $storageAccountName = Select-Value "" $envValues "AZURE_STORAGE_ACCOUNT_NAME" }
$storageConnectionString = Select-Value "" $envValues "AZURE_WEBJOBS_STORAGE"
if ([string]::IsNullOrWhiteSpace($storageConnectionString)) { $storageConnectionString = Select-Value "" $envValues "AzureWebJobsStorage" }
if ([string]::IsNullOrWhiteSpace($storageConnectionString)) { $storageConnectionString = Select-Value "" $envValues "AZURE_STORAGE_CONNECTION_STRING" }
$microsoftTenantId = Select-Value "" $envValues "MICROSOFT_TENANT_ID"
$clientId = Select-Value "" $envValues "AZURE_CLIENT_ID"
$clientSecret = Select-Value "" $envValues "SECRET_AZURE_CLIENT_SECRET"
$connectorId = Get-ConnectorId -ConnectorPath $Connector
$containerAppName = $Connector

if ([string]::IsNullOrWhiteSpace($acrName)) {
  $acrName = (($resourceGroup -replace "[^A-Za-z0-9]", "") + "acr").ToLowerInvariant()
  if ($acrName.Length -gt 45) { $acrName = $acrName.Substring(0, 45) }
}
if ([string]::IsNullOrWhiteSpace($containerAppsEnvironment)) {
  $containerAppsEnvironment = "$resourceGroup-env"
}

Write-Host "Connector: $Connector ($connectorId)"
Write-Host "Deploy target: $deployTarget"
Write-Host "Platform URL: $platformUrl"
Write-Host "Platform tenant: $platformTenantId"

Require-Value $platformUrl "PLATFORM_URL" -PlanOnly:$PlanOnly
Require-Value $registrySharedSecret "REGISTRY_SHARED_SECRET" -PlanOnly:$PlanOnly

Invoke-LoggedCommand "npm install" -PlanOnly:$PlanOnly
Invoke-LoggedCommand "npm run build -w '@hls-connectors/common'" -PlanOnly:$PlanOnly
Invoke-LoggedCommand "npm run build -w '$Connector'" -PlanOnly:$PlanOnly

if ($deployTarget -eq "container-app") {
  Require-Value $resourceGroup "RESOURCE_GROUP" -PlanOnly:$PlanOnly
  Require-Value $location "LOCATION" -PlanOnly:$PlanOnly
  Require-Value $acrName "ACR_NAME" -PlanOnly:$PlanOnly
  Require-Value $containerAppsEnvironment "CONTAINER_APPS_ENVIRONMENT" -PlanOnly:$PlanOnly

  $imageName = "$Connector`:$imageTag"
  $acrServer = "$acrName.azurecr.io"
  $acrUsername = ""
  $acrPassword = ""
  $connectorBaseUrl = ""

  Invoke-LoggedCommand "az group create --name $resourceGroup --location $location" -PlanOnly:$PlanOnly
  Invoke-LoggedCommand "az acr show --name $acrName --resource-group $resourceGroup 2>`$null || az acr create --name $acrName --resource-group $resourceGroup --sku Basic --admin-enabled true" -PlanOnly:$PlanOnly
  if ($PlanOnly) {
    Write-Host "PLAN> read ACR credentials for $acrName (<redacted>)"
  } else {
    $acrCredential = az acr credential show --name $acrName | ConvertFrom-Json
    $acrUsername = $acrCredential.username
    $acrPassword = $acrCredential.passwords[0].value
    if ([string]::IsNullOrWhiteSpace($acrUsername) -or [string]::IsNullOrWhiteSpace($acrPassword)) {
      throw "Unable to read ACR credentials for $acrName."
    }
  }
  if ([string]::IsNullOrWhiteSpace($storageConnectionString) -and ![string]::IsNullOrWhiteSpace($storageAccountName)) {
    if ($PlanOnly) {
      Write-Host "PLAN> read AzureWebJobsStorage from storage account $storageAccountName (<redacted>)"
    } else {
      $storageConnectionString = az storage account show-connection-string --name $storageAccountName --resource-group $resourceGroup --query connectionString -o tsv
      if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($storageConnectionString)) {
        throw "Unable to read storage connection string for $storageAccountName."
      }
    }
  }
  Invoke-LoggedCommand "az acr build --registry $acrName --image $imageName --file $Connector/Dockerfile ." -PlanOnly:$PlanOnly
  Invoke-LoggedCommand "az containerapp env show --name $containerAppsEnvironment --resource-group $resourceGroup 2>`$null || az containerapp env create --name $containerAppsEnvironment --resource-group $resourceGroup --location $location" -PlanOnly:$PlanOnly
  if ($PlanOnly) {
    Write-Host "PLAN> derive connector base URL from Container Apps environment domain"
  } else {
    $containerAppsEnv = az containerapp env show --name $containerAppsEnvironment --resource-group $resourceGroup | ConvertFrom-Json
    $defaultDomain = $containerAppsEnv.properties.defaultDomain
    if (![string]::IsNullOrWhiteSpace($defaultDomain)) {
      $connectorBaseUrl = "https://$containerAppName.$defaultDomain"
    }
  }

  $envVars = @(
    "CONNECTOR_ID=$connectorId",
    "CONTAINER_APP_NAME=$containerAppName",
    "PLATFORM_URL=$platformUrl",
    "PLATFORM_TENANT_ID=$platformTenantId",
    "PLATFORM_HOSTING_TYPE=container-apps",
    "FUNCTIONS_WORKER_RUNTIME=node",
    "AzureWebJobsFeatureFlags=EnableWorkerIndexing",
    "PROVISION_GRAPH_CONNECTIONS=$($Provision.IsPresent.ToString().ToLowerInvariant())",
    "INGEST_TO_GRAPH=$($Crawl.IsPresent.ToString().ToLowerInvariant())"
  )
  if (![string]::IsNullOrWhiteSpace($microsoftTenantId)) { $envVars += "TENANT_ID=$microsoftTenantId" }
  if (![string]::IsNullOrWhiteSpace($clientId)) { $envVars += "CLIENT_ID=$clientId" }
  if (![string]::IsNullOrWhiteSpace($clientSecret)) { $envVars += "CLIENT_SECRET=secretref:graph-client-secret" }
  if (![string]::IsNullOrWhiteSpace($registrySharedSecret)) { $envVars += "REGISTRY_SHARED_SECRET=secretref:registry-shared-secret" }
  if (![string]::IsNullOrWhiteSpace($storageConnectionString)) { $envVars += "AzureWebJobsStorage=secretref:azure-webjobs-storage" }
  if (![string]::IsNullOrWhiteSpace($connectorBaseUrl)) {
    $envVars += "CONNECTOR_BASE_URL=$connectorBaseUrl"
    $envVars += "WEBSITE_HOSTNAME=$($connectorBaseUrl -replace '^https://', '')"
  }

  $existsCommand = "az containerapp show --name $containerAppName --resource-group $resourceGroup 2>`$null"
  if ($PlanOnly) {
    Write-Host "PLAN> if ($existsCommand) update $containerAppName else create $containerAppName"
  } else {
    $appJson = Invoke-Expression $existsCommand
    $exists = $LASTEXITCODE -eq 0
    if ($exists) {
      $appState = ($appJson | ConvertFrom-Json).properties.provisioningState
      if ($appState -eq "Failed") {
        Invoke-External -FilePath "az" -Arguments @("containerapp", "delete", "--name", $containerAppName, "--resource-group", $resourceGroup, "--yes") -Display "az containerapp delete --name $containerAppName --resource-group $resourceGroup --yes" -PlanOnly:$false
        $exists = $false
      }
    }
    if ($exists) {
      Invoke-External -FilePath "az" -Arguments @("containerapp", "registry", "set", "--name", $containerAppName, "--resource-group", $resourceGroup, "--server", $acrServer, "--username", $acrUsername, "--password", $acrPassword) -Display "az containerapp registry set --name $containerAppName --resource-group $resourceGroup --server $acrServer --username <redacted> --password <redacted>" -PlanOnly:$false
      if (![string]::IsNullOrWhiteSpace($clientSecret)) {
        Invoke-External -FilePath "az" -Arguments @("containerapp", "secret", "set", "--name", $containerAppName, "--resource-group", $resourceGroup, "--secrets", "graph-client-secret=$clientSecret") -Display "az containerapp secret set --name $containerAppName --resource-group $resourceGroup --secrets graph-client-secret=<redacted>" -PlanOnly:$false
      }
      if (![string]::IsNullOrWhiteSpace($registrySharedSecret)) {
        Invoke-External -FilePath "az" -Arguments @("containerapp", "secret", "set", "--name", $containerAppName, "--resource-group", $resourceGroup, "--secrets", "registry-shared-secret=$registrySharedSecret") -Display "az containerapp secret set --name $containerAppName --resource-group $resourceGroup --secrets registry-shared-secret=<redacted>" -PlanOnly:$false
      }
      if (![string]::IsNullOrWhiteSpace($storageConnectionString)) {
        Invoke-External -FilePath "az" -Arguments @("containerapp", "secret", "set", "--name", $containerAppName, "--resource-group", $resourceGroup, "--secrets", "azure-webjobs-storage=$storageConnectionString") -Display "az containerapp secret set --name $containerAppName --resource-group $resourceGroup --secrets azure-webjobs-storage=<redacted>" -PlanOnly:$false
      }
      $updateArgs = @("containerapp", "update", "--name", $containerAppName, "--resource-group", $resourceGroup, "--image", "$acrServer/$imageName", "--set-env-vars") + $envVars
      Invoke-External -FilePath "az" -Arguments $updateArgs -Display "az containerapp update --name $containerAppName --resource-group $resourceGroup --image $acrServer/$imageName --set-env-vars <values>" -PlanOnly:$false
    } else {
      $createArgs = @("containerapp", "create", "--name", $containerAppName, "--resource-group", $resourceGroup, "--environment", $containerAppsEnvironment, "--image", "$acrServer/$imageName", "--ingress", "external", "--target-port", "80", "--registry-server", $acrServer, "--registry-username", $acrUsername, "--registry-password", $acrPassword)
      $createSecretDisplay = ""
      $createSecrets = @()
      if (![string]::IsNullOrWhiteSpace($clientSecret)) { $createSecrets += "graph-client-secret=$clientSecret"; $createSecretDisplay += " graph-client-secret=<redacted>" }
      if (![string]::IsNullOrWhiteSpace($registrySharedSecret)) { $createSecrets += "registry-shared-secret=$registrySharedSecret"; $createSecretDisplay += " registry-shared-secret=<redacted>" }
      if (![string]::IsNullOrWhiteSpace($storageConnectionString)) { $createSecrets += "azure-webjobs-storage=$storageConnectionString"; $createSecretDisplay += " azure-webjobs-storage=<redacted>" }
      if ($createSecrets.Count -gt 0) { $createArgs += @("--secrets") + $createSecrets }
      $createArgs += @("--env-vars") + $envVars
      Invoke-External -FilePath "az" -Arguments $createArgs -Display "az containerapp create --name $containerAppName --resource-group $resourceGroup --environment $containerAppsEnvironment --image $acrServer/$imageName --registry-password <redacted> --secrets$createSecretDisplay --env-vars <values>" -PlanOnly:$false
    }
  }
} else {
  $functionAppName = Select-Value "" $envValues "$($Connector.ToUpperInvariant().Replace('-', '_'))_FUNCTION_APP_NAME" $Connector
  Invoke-LoggedCommand "func azure functionapp publish $functionAppName --typescript" -PlanOnly:$PlanOnly
  if ($SetAppSettings -or $PlatformUrl -or $EnvFile) {
    $functionSettings = @(
      "CONNECTOR_ID=$connectorId",
      "PLATFORM_URL=$platformUrl",
      "PLATFORM_TENANT_ID=$platformTenantId",
      "REGISTRY_SHARED_SECRET=$registrySharedSecret"
    )
    Invoke-External -FilePath "az" -Arguments (@("functionapp", "config", "appsettings", "set", "--name", $functionAppName, "--resource-group", $resourceGroup, "--settings") + $functionSettings) -Display "az functionapp config appsettings set --name $functionAppName --resource-group $resourceGroup --settings CONNECTOR_ID=$connectorId PLATFORM_URL=$platformUrl PLATFORM_TENANT_ID=$platformTenantId REGISTRY_SHARED_SECRET=<redacted>" -PlanOnly:$PlanOnly
  }
}

if ($Provision) {
  Write-Host "After deployment, invoke: https://<connector-host>/api/provision"
}
if ($Crawl) {
  Write-Host "After deployment, invoke: https://<connector-host>/api/onDemandCrawl"
}
