# HLS ClinicalTrials.gov Studies

Agents Toolkit-style Microsoft 365 Copilot Connector package for ClinicalTrials.gov.

## Data source

- **Source:** U.S. National Library of Medicine / NIH
- **Connection ID:** `hlsclinicaltrials`
- **Source URL:** https://clinicaltrials.gov/
- **Caveat:** Trial records are registry information and may be incomplete or changed by sponsors or investigators; not medical advice.

## Local build

```powershell
npm install
npm run build
func start
```

The connector registers Azure Functions for provision, full crawl, incremental crawl, health, dashboard, and heartbeat. By default crawls run in dry-run mode and use deterministic seed data so the package can be validated without credentials. Set `INGEST_TO_GRAPH=true` and configure `TENANT_ID`, `CLIENT_ID`, and `CLIENT_SECRET` to push items to Microsoft Graph.

For PubMed, set `PUBMED_ENABLE_LIVE_FETCH=true` to fetch a small page of live E-utilities results during crawls.

## Agents Toolkit

`teamsapp.yml` and `teamsapp.local.yml` provide Agents Toolkit lifecycle metadata. The declarative agent in `declarativeAgent.json` references the `hlsclinicaltrials` Graph connector.
