# HLS Connector Deployment Scripts

These scripts provide the deployment entry points described in the README. They
can deploy HLS connector runtimes as Azure Container Apps or Azure Functions and
configure them to heartbeat into an existing connector platform.

```powershell
.\setup\deploy-connectors.ps1 -PlanOnly
.\setup\deploy-platform.ps1 -PlanOnly
.\hls-pubmed\deploy.ps1 -PlanOnly
```

## Deploying to the existing NGO platform

The hosted NGO platform is a control plane/registry. HLS connector runtimes still
deploy as their own apps, then register by heartbeat.

```powershell
Copy-Item .\setup\.env.template .\setup\.env
# Fill AZURE_TENANT_ID, AZURE_SUBSCRIPTION_ID, MICROSOFT_TENANT_ID,
# AZURE_CLIENT_ID, SECRET_AZURE_CLIENT_SECRET, ACR_NAME,
# CONTAINER_APPS_ENVIRONMENT, and REGISTRY_SHARED_SECRET.

.\setup\deploy-connectors.ps1 `
  -EnvFile .\setup\.env `
  -DeployTarget container-app `
  -PlatformUrl https://ngo-connector-platform.thankfulflower-1d439412.northcentralus.azurecontainerapps.io `
  -PlatformTenantId internal `
  -SetAppSettings
```

Use `-PlanOnly` first to print the Azure CLI operations without making changes.
Use `-Provision` to set connector apps to provision their Graph external
connection and `-Crawl` to set connector apps to ingest when crawl endpoints are
called.
