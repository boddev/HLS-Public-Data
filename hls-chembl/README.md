# HLS ChEMBL Bioactivity

Agents Toolkit-style Microsoft 365 Copilot Connector package for ChEMBL.

## Data source

- **Source:** EMBL-EBI
- **Connection ID:** `hlschembl`
- **Source URL:** https://www.ebi.ac.uk/chembl/
- **Caveat:** Bioactivity and chemical data are research data; interpretation requires scientific validation.

## Local build

```powershell
npm install
npm run build
func start
```

The connector registers Azure Functions for provision, full crawl, incremental crawl, health, dashboard, and heartbeat. By default crawls run in dry-run mode and use deterministic seed data so the package can be validated without credentials. Set `INGEST_TO_GRAPH=true` and configure `TENANT_ID`, `CLIENT_ID`, and `CLIENT_SECRET` to push items to Microsoft Graph.

Set `HLS_ENABLE_LIVE_FETCH=true` or `INGEST_TO_GRAPH=true` to fetch live source data. Full crawls page through the data available from the source; `/api/sample-items` returns a bounded preview for dashboard use.

## Agents Toolkit

`teamsapp.yml` and `teamsapp.local.yml` provide Agents Toolkit lifecycle metadata. The declarative agent in `declarativeAgent.json` references the `hlschembl` Graph connector.
