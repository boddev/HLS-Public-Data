# HLS CMS Public Datasets

Agents Toolkit-style Microsoft 365 Copilot Connector package for CMS public datasets.

## Data source

- **Source:** Centers for Medicare & Medicaid Services
- **Connection ID:** `hlscms`
- **Source URL:** https://data.cms.gov/
- **Caveat:** Public CMS data may be aggregated, lagged, methodology-dependent, and dataset-specific; users must consult methodology files.

## Local build

```powershell
npm install
npm run build
func start
```

The connector registers Azure Functions for provision, full crawl, incremental crawl, health, dashboard, and heartbeat. By default crawls run in dry-run mode and use deterministic seed data so the package can be validated without credentials. Set `INGEST_TO_GRAPH=true` and configure `TENANT_ID`, `CLIENT_ID`, and `CLIENT_SECRET` to push items to Microsoft Graph.

Set `HLS_ENABLE_LIVE_FETCH=true` or `INGEST_TO_GRAPH=true` to fetch live source data. Full crawls page through the data available from the source; `/api/sample-items` returns a bounded preview for dashboard use.

## Agents Toolkit

`teamsapp.yml` and `teamsapp.local.yml` provide Agents Toolkit lifecycle metadata. The declarative agent in `declarativeAgent.json` references the `hlscms` Graph connector.
