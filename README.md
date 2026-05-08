# HLS Public Data Copilot Connector Plans

This repository documents a reusable approach for creating Microsoft 365
Copilot Connectors for public health and life sciences datasets:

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

## Target implementation approach

This repo should follow the same implementation pattern as `NGO_Connectors`:

- One deployable connector package per dataset, each backed by its own Microsoft
  Graph external connection and tuned schema.
- Node.js 20 + TypeScript Azure Functions for connector runtime, deployable to
  Azure Functions or Azure Container Apps.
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

## Recommended sequence

1. Establish the shared connector template, setup scripts, and platform
   contract.
2. Build PubMed as the reference connector.
3. Reuse the reference pattern for ClinicalTrials.gov, NPI, and ICD-10.
4. Add bioRxiv, CMS, and ChEMBL after validating the common framework against
   the simpler API and metadata-oriented sources.
