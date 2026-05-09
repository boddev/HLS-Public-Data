# HLS Public Data Copilot Connectors

This repository contains Agents Toolkit-style Microsoft 365 Copilot Connector
packages for public health and life sciences datasets:

- ClinicalTrials.gov
- CMS public datasets
- PubMed
- NPI / NPPES
- ICD-10
- bioRxiv
- ChEMBL

The plans are aligned to:

- [Custom Copilot Connector Best Practices](https://github.com/boddev/CustomCopilotConnectorBestPractices)
- [Copilot Connector Skill](https://github.com/boddev/CopilotConnectorSkill)
- [NGO Connectors reference implementation](https://github.com/boddev/NGO_Connectors)

## Deliverables

- [Dataset inventory and source analysis](docs/dataset-inventory.md)
- [Common connector architecture](docs/connector-architecture.md)
- [Dataset schemas and ingestion plans](docs/dataset-schemas-and-ingestion.md)
- [Security, compliance, and validation](docs/security-compliance-validation.md)
- [Hosting platform, deployment, and evaluation plan](docs/hosting-platform-and-deployment.md)
- [Prioritized implementation roadmap](docs/implementation-roadmap.md)

## Implementation approach

This repo should follow the same implementation pattern as `NGO_Connectors`:

- One deployable connector package per dataset, each backed by its own Microsoft
  Graph external connection and tuned schema.
- Microsoft 365 Agents Toolkit lifecycle files plus Node.js 20 + TypeScript
  Azure Functions connector runtimes, deployable to Azure Functions or Azure
  Container Apps.
- A shared connector contract: provision, full crawl, incremental crawl, health,
  dashboard, and heartbeat endpoints.
- Declarative agent metadata per connector so each dataset can surface as a
  guided Copilot experience.
- A shared hosting platform for tenant registration, connector registry,
  schema/version workflow, uploads, observability, alerts, audit, and secrets.
- PowerShell deployment automation for single-connector, all-connector, platform,
  and agent-package deployment.
- Offline data download/flatten/evaluation tooling before production ingestion.

Planned repository shape:

```text
HLS-Public-Data/
  hls-pubmed/
  hls-clinicaltrials/
  hls-npi/
  hls-icd10/
  hls-biorxiv/
  hls-cms/
  hls-chembl/
  platform/
  setup/
  agent-packages/
  data/              # local source mirrors and eval outputs; gitignored
```

Implemented packages:

| Package | Connection ID | Purpose |
|---|---|---|
| `hls-pubmed` | `hlspubmed` | PubMed article metadata and abstracts; supports optional live E-utilities fetch. |
| `hls-clinicaltrials` | `hlsclinicaltrials` | ClinicalTrials.gov study records. |
| `hls-npi` | `hlsnpi` | NPI / NPPES provider registry records. |
| `hls-icd10` | `hlsicd10` | ICD-10 code reference records. |
| `hls-biorxiv` | `hlsbiorxiv` | bioRxiv preprint metadata. |
| `hls-cms` | `hlscms` | CMS public dataset catalog and selected measure rows. |
| `hls-chembl` | `hlschembl` | ChEMBL molecule, target, assay, and activity-summary records. |

## Local development

```powershell
npm install
npm run build
npm start -w connector-platform
```

Each connector can also be built independently:

```powershell
cd hls-pubmed
npm install
npm run build
func start
```

By default, crawls run in dry-run mode with deterministic seed records so the
runtime, schema, declarative agent, and platform integration can be validated
without Graph credentials. Set `PROVISION_GRAPH_CONNECTIONS=true`,
`INGEST_TO_GRAPH=true`, `TENANT_ID`, `CLIENT_ID`, and `CLIENT_SECRET` to
provision and ingest live public source data into Microsoft Graph. Full crawls
page through the data available from each source; the dashboard sample endpoint
returns a bounded preview so the UI remains responsive.

## Deploying to the existing NGO connector platform

The NGO platform can host HLS connector registrations as long as each HLS
connector is deployed as its own Azure Function or Container App and configured
to heartbeat into the platform registry.

```powershell
Copy-Item .\setup\.env.template .\setup\.env
# Fill Azure, Microsoft 365, ACR, Container Apps Environment, and
# REGISTRY_SHARED_SECRET values in setup\.env.

.\setup\deploy-connectors.ps1 `
  -EnvFile .\setup\.env `
  -DeployTarget container-app `
  -PlatformUrl https://ngo-connector-platform.thankfulflower-1d439412.northcentralus.azurecontainerapps.io `
  -PlatformTenantId internal `
  -SetAppSettings
```

Use `-PlanOnly` first to print the build, ACR, Container Apps, and platform
registration settings without making Azure changes.

## Recommended sequence

1. Establish the shared connector template, setup scripts, and platform
   contract.
2. Build PubMed as the reference connector.
3. Reuse the reference pattern for ClinicalTrials.gov, NPI, and ICD-10.
4. Add bioRxiv, CMS, and ChEMBL after validating the common framework against
   the simpler API and metadata-oriented sources.
