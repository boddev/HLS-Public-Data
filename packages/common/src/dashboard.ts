import type { DatasetDefinition } from "./types.js";

export function buildDashboardHtml(dataset: DatasetDefinition): string {
  const title = escapeHtml(`${dataset.connectionName} Connector`);
  const subtitle = escapeHtml(`Connection ID: ${dataset.connectionId}`);
  const description = escapeHtml(dataset.description);
  const sourceOrganization = escapeHtml(dataset.sourceOrganization);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Segoe UI',system-ui,-apple-system,sans-serif;background:#0d1117;color:#e6edf3;min-height:100vh;padding:24px}
.header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px;border-bottom:1px solid #21262d;padding-bottom:20px;gap:20px}
.header h1{font-size:24px;font-weight:600;display:flex;align-items:center;gap:10px}
.header .subtitle{color:#8b949e;font-size:14px;margin-top:4px}
.description{color:#8b949e;font-size:13px;margin-top:8px;max-width:960px;line-height:1.45}
.header-right{text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:8px;white-space:nowrap}
.auto-refresh{color:#8b949e;font-size:12px}
.btn{padding:8px 18px;border-radius:6px;border:1px solid #30363d;cursor:pointer;font-size:13px;font-weight:500;transition:all .15s;display:inline-flex;align-items:center;gap:6px}
.btn-outline{background:transparent;color:#e6edf3;border-color:#30363d}
.btn-outline:hover{background:#21262d;border-color:#8b949e}
.btn-primary{background:#1f6feb;color:#fff;border-color:#1f6feb}
.btn-primary:hover{background:#388bfd}
.btn-success{background:#238636;color:#fff;border-color:#238636}
.btn-success:hover{background:#2ea043}
.btn:disabled{opacity:.5;cursor:not-allowed}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;margin-bottom:20px}
.card{background:#161b22;border:1px solid #21262d;border-radius:10px;padding:24px}
.card h2{font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#8b949e;margin-bottom:16px;font-weight:600}
.card-row{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #21262d;gap:16px}
.card-row:last-child{border-bottom:none}
.card-row .label{color:#8b949e;font-size:14px}
.card-row .value{font-size:14px;font-weight:500;color:#e6edf3;text-align:right;word-break:break-word}
.status-badge{display:inline-block;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;text-transform:lowercase}
.status-idle{background:#1a3a2a;color:#3fb950}
.status-running{background:#1a2d4a;color:#58a6ff}
.status-error{background:#3d1a1a;color:#f85149}
.crawl-status-text{font-size:36px;font-weight:700;display:flex;align-items:center;gap:12px;margin-bottom:8px}
.day-toggles{display:flex;gap:6px;margin:12px 0;flex-wrap:wrap}
.day-btn{width:42px;height:42px;border-radius:50%;border:1px solid #30363d;background:transparent;color:#8b949e;cursor:pointer;font-size:12px;font-weight:600;transition:all .15s}
.day-btn.active{background:#1f6feb;color:#fff;border-color:#1f6feb}
.day-btn:hover{border-color:#58a6ff}
.cron-row{display:flex;justify-content:space-between;align-items:center;padding:6px 0;gap:12px}
.cron-label{color:#8b949e;font-size:13px}
.cron-value{font-family:'Cascadia Code','Fira Code',monospace;font-size:14px;color:#e6edf3;background:#0d1117;padding:4px 10px;border-radius:4px;border:1px solid #21262d}
.actions-buttons{display:flex;gap:10px;flex-wrap:wrap}
.action-log{background:#0d1117;border:1px solid #21262d;border-radius:6px;padding:12px 16px;font-size:13px;color:#8b949e;margin-top:10px;min-height:40px;font-family:'Cascadia Code','Fira Code',monospace;white-space:pre-wrap}
.source-row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #21262d;gap:18px}
.source-row:last-child{border-bottom:none}
.source-info{display:flex;flex-direction:column;gap:2px}
.source-name{font-size:14px;font-weight:500;color:#e6edf3}
.source-meta{font-size:12px;color:#8b949e}
.source-meta a{color:#58a6ff;text-decoration:none}
.source-meta a:hover{text-decoration:underline}
.toggle{position:relative;width:44px;height:24px;cursor:pointer;flex:0 0 auto}
.toggle input{opacity:0;width:0;height:0}
.toggle .slider{position:absolute;inset:0;background:#21262d;border-radius:12px;transition:.2s}
.toggle .slider:before{content:'';position:absolute;height:18px;width:18px;left:3px;bottom:3px;background:#8b949e;border-radius:50%;transition:.2s}
.toggle input:checked+.slider{background:#238636}
.toggle input:checked+.slider:before{transform:translateX(20px);background:#fff}
@media(max-width:720px){body{padding:16px}.header{flex-direction:column}.header-right{align-items:flex-start;text-align:left}.crawl-status-text{font-size:28px}}
</style>
</head>
<body>

<div class="header">
  <div>
    <h1><span>HLS</span> <span id="connectorName">${title}</span></h1>
    <div class="subtitle" id="connectorSubtitle">${subtitle}</div>
    <div class="description">${description}</div>
  </div>
  <div class="header-right">
    <span class="auto-refresh">Auto-refresh: 15s</span>
    <button class="btn btn-outline" onclick="refreshStatus()">Refresh Now</button>
  </div>
</div>

<div class="cards">
  <div class="card">
    <h2>Crawl Status</h2>
    <div class="crawl-status-text">
      <span id="crawlStatusText">Idle</span>
      <span class="status-badge status-idle" id="crawlBadge">idle</span>
    </div>
    <div class="source-meta" id="lastError"></div>
  </div>

  <div class="card">
    <h2>Last Crawl Results</h2>
    <div class="card-row"><span class="label">Last Full Crawl</span><span class="value" id="lastFullCrawl">-</span></div>
    <div class="card-row"><span class="label">Last Incremental</span><span class="value" id="lastIncremental">-</span></div>
    <div class="card-row"><span class="label">Items Indexed</span><span class="value" id="itemsIndexed">0</span></div>
    <div class="card-row"><span class="label">Last Incremental Re-indexed</span><span class="value" id="lastReindexed">0</span></div>
  </div>

  <div class="card">
    <h2>Full Crawl Schedule</h2>
    <div class="source-meta">Select which days full crawls run. Timer checks this schedule daily.</div>
    <div class="day-toggles" id="dayToggles"></div>
    <div class="cron-row"><span class="cron-label">Full Crawl Timer</span><span class="cron-value" id="fullCron">0 0 2 * * *</span></div>
    <div class="cron-row"><span class="cron-label">Incremental Timer</span><span class="cron-value" id="incCron">0 0 6 * * *</span></div>
  </div>

  <div class="card">
    <h2>Manual Actions</h2>
    <div class="source-meta" style="margin-bottom:12px">Trigger crawls manually or provision the Microsoft Graph connection.</div>
    <div class="actions-buttons">
      <button class="btn btn-success" id="btnFullCrawl" onclick="triggerCrawl('full')">Start Full Crawl</button>
      <button class="btn btn-primary" id="btnIncCrawl" onclick="triggerCrawl('incremental')">Start Incremental</button>
      <button class="btn btn-outline" onclick="triggerProvision()">Deploy Connection</button>
    </div>
    <div class="action-log" id="actionLog">Ready. Click a button to trigger an action.</div>
  </div>
</div>

<div class="cards">
  <div class="card">
    <h2>Connection Details</h2>
    <div class="card-row"><span class="label">Connector ID</span><span class="value" id="connId">${escapeHtml(dataset.connectionId)}</span></div>
    <div class="card-row"><span class="label">Source Organization</span><span class="value">${sourceOrganization}</span></div>
    <div class="card-row"><span class="label">Graph Connection</span><span class="value" id="graphConn">not configured</span></div>
    <div class="card-row"><span class="label">Graph Ingestion</span><span class="value" id="graphIngestion">dry run</span></div>
  </div>

  <div class="card" style="grid-column: span 2">
    <h2>Data Sources</h2>
    <div class="source-meta" style="margin-bottom:12px">Enable or disable individual data sources. Disabled sources are skipped during crawls and sample item generation.</div>
    <div id="sourcesContainer"></div>
  </div>
</div>

<script>
const BASE = window.location.origin + '/api';
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
let currentState = null;

function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US') + ', ' + d.toLocaleTimeString('en-US');
}

function formatNumber(n) {
  return (n || 0).toLocaleString();
}

function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function refreshStatus() {
  try {
    const resp = await fetch(BASE + '/dashboard/status');
    if (!resp.ok) {
      document.getElementById('actionLog').textContent = 'Error fetching status: HTTP ' + resp.status;
      return;
    }
    const data = await resp.json();
    currentState = data;
    renderStatus(data);
  } catch (e) {
    document.getElementById('actionLog').textContent = 'Error fetching status: ' + e.message;
  }
}

function renderStatus(d) {
  document.getElementById('connectorName').textContent = d.connectorName + ' Connector';
  document.getElementById('connectorSubtitle').textContent = 'Connection ID: ' + d.connectorId;
  document.getElementById('connId').textContent = d.connectorId;

  const s = d.crawlStatus || 'idle';
  document.getElementById('crawlStatusText').textContent = s.charAt(0).toUpperCase() + s.slice(1);
  const badge = document.getElementById('crawlBadge');
  badge.textContent = s;
  badge.className = 'status-badge status-' + s;
  document.getElementById('lastError').textContent = d.lastError ? 'Last error: ' + d.lastError : '';

  document.getElementById('lastFullCrawl').textContent = formatDate(d.lastFullCrawl);
  document.getElementById('lastIncremental').textContent = formatDate(d.lastIncrementalCrawl);
  document.getElementById('itemsIndexed').textContent = formatNumber(d.itemsIndexed);
  document.getElementById('lastReindexed').textContent = formatNumber(d.lastIncrementalReindexed);
  document.getElementById('graphConn').textContent = d.graphConnection || 'not configured';
  document.getElementById('graphIngestion').textContent = d.ingestToGraph ? 'enabled' : 'dry run';

  const fc = d.fullCrawlSchedule || { days: [true,false,false,false,false,false,true], cron: '0 0 2 * * *' };
  document.getElementById('fullCron').textContent = fc.cron;
  document.getElementById('incCron').textContent = d.incrementalCron || '0 0 6 * * *';

  const togglesEl = document.getElementById('dayToggles');
  togglesEl.innerHTML = '';
  DAY_NAMES.forEach((name, i) => {
    const btn = document.createElement('button');
    btn.className = 'day-btn' + (fc.days[i] ? ' active' : '');
    btn.textContent = name;
    btn.onclick = () => toggleDay(i);
    togglesEl.appendChild(btn);
  });

  const container = document.getElementById('sourcesContainer');
  container.innerHTML = '';
  (d.sources || []).forEach(src => {
    const row = document.createElement('div');
    row.className = 'source-row';
    const urlLink = src.dataSourceUrl
      ? '<a href="' + escapeText(src.dataSourceUrl) + '" target="_blank" rel="noopener">' + escapeText(src.dataSourceUrl) + '</a>'
      : '';
    row.innerHTML =
      '<div class="source-info">' +
        '<span class="source-name">' + escapeText(src.name) + '</span>' +
        '<span class="source-meta">' + formatNumber(src.itemCount) + ' items - Last sync: ' + (src.lastSync ? formatDate(src.lastSync) : 'never') + '</span>' +
        (urlLink ? '<span class="source-meta">' + urlLink + '</span>' : '') +
      '</div>' +
      '<label class="toggle">' +
        '<input type="checkbox" ' + (src.enabled ? 'checked' : '') + ' onchange="toggleSource(\\'' + escapeText(src.name) + '\\', this.checked)">' +
        '<span class="slider"></span>' +
      '</label>';
    container.appendChild(row);
  });
}

async function toggleDay(dayIndex) {
  if (!currentState) return;
  const days = currentState.fullCrawlSchedule.days.slice();
  days[dayIndex] = !days[dayIndex];
  try {
    const resp = await fetch(BASE + '/dashboard/schedule', {
      method: 'PATCH',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ fullCrawlDays: days })
    });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    document.getElementById('actionLog').textContent = 'Schedule updated.';
    refreshStatus();
  } catch(e) {
    document.getElementById('actionLog').textContent = 'Schedule update error: ' + e.message;
  }
}

async function toggleSource(name, enabled) {
  try {
    const resp = await fetch(BASE + '/dashboard/sources', {
      method: 'PATCH',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ [name]: enabled })
    });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    document.getElementById('actionLog').textContent = 'Source "' + name + '" ' + (enabled ? 'enabled' : 'disabled') + '.';
    refreshStatus();
  } catch(e) {
    document.getElementById('actionLog').textContent = 'Source update error: ' + e.message;
  }
}

async function triggerCrawl(type) {
  const log = document.getElementById('actionLog');
  const endpoint = type === 'incremental' ? '/incrementalCrawl' : '/onDemandCrawl';
  log.textContent = 'Starting ' + type + ' crawl...';
  try {
    const resp = await fetch(BASE + endpoint, { method: 'POST' });
    const text = await resp.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { message: text || 'HTTP ' + resp.status }; }
    if (resp.status === 202) {
      log.textContent = data.message || 'Crawl queued and will run in the background.';
    } else if (resp.ok) {
      log.textContent = type.charAt(0).toUpperCase() + type.slice(1) + ' crawl complete: ' + (data.succeeded || 0) + ' succeeded, ' + (data.failed || 0) + ' failed.';
    } else {
      log.textContent = 'Crawl error (' + resp.status + '): ' + (data.error || data.message || text);
    }
    refreshStatus();
  } catch(e) {
    log.textContent = 'Crawl error: ' + e.message;
  }
}

async function triggerProvision() {
  const log = document.getElementById('actionLog');
  log.textContent = 'Deploying connection...';
  try {
    const resp = await fetch(BASE + '/provision', { method: 'POST' });
    const text = await resp.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { message: text || 'HTTP ' + resp.status }; }
    log.textContent = data.message || (resp.ok ? 'Connection deployed.' : 'Provision error (' + resp.status + ')');
    refreshStatus();
  } catch(e) {
    log.textContent = 'Deploy error: ' + e.message;
  }
}

refreshStatus();
setInterval(refreshStatus, 15000);
</script>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return char;
    }
  });
}
