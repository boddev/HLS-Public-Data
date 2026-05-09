# HLS ICD-10 Code Reference

Agents Toolkit-style Microsoft 365 Copilot Connector package for ICD-10.

## Data source

- **Source:** CDC/NCHS and CMS
- **Connection ID:** `hlsicd10`
- **Source URL:** https://www.cms.gov/medicare/coding-billing/icd-10-codes
- **Caveat:** Codes are reference classifications; coding decisions require current official guidelines and qualified review.

## Local build

```powershell
npm install
npm run build
func start
```

The connector registers Azure Functions for provision, full crawl, incremental crawl, health, dashboard, and heartbeat. By default crawls run in dry-run mode and use deterministic seed data so the package can be validated without credentials. Set `INGEST_TO_GRAPH=true` and configure `TENANT_ID`, `CLIENT_ID`, and `CLIENT_SECRET` to push items to Microsoft Graph.

Set `HLS_ENABLE_LIVE_FETCH=true` or `INGEST_TO_GRAPH=true` to fetch live source data. Full crawls page through the data available from the source; `/api/sample-items` returns a bounded preview for dashboard use.

## Agents Toolkit

`teamsapp.yml` and `teamsapp.local.yml` provide Agents Toolkit lifecycle metadata. The declarative agent in `declarativeAgent.json` references the `hlsicd10` Graph connector.
