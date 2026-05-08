# HLS Connector Deployment Scripts

These scripts provide the deployment entry points described in the README. They currently implement build and plan-mode orchestration and are ready to be extended with Azure resource provisioning.

```powershell
.\setup\deploy-connectors.ps1 -PlanOnly
.\setup\deploy-platform.ps1 -PlanOnly
.\hls-pubmed\deploy.ps1 -PlanOnly
```
