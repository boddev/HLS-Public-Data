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

## Deliverables

- [Dataset inventory and source analysis](docs/dataset-inventory.md)
- [Common connector architecture](docs/connector-architecture.md)
- [Dataset schemas and ingestion plans](docs/dataset-schemas-and-ingestion.md)
- [Security, compliance, and validation](docs/security-compliance-validation.md)
- [Prioritized implementation roadmap](docs/implementation-roadmap.md)

## Recommended sequence

1. Build PubMed as the reference connector.
2. Reuse the reference pattern for ClinicalTrials.gov, NPI, and ICD-10.
3. Add bioRxiv, CMS, and ChEMBL after validating the common framework against
   the simpler API and metadata-oriented sources.
