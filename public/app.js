/* ===================================================
   MULTI-CLOUD DASHBOARD — Application Logic
   Full-stack version: fetches from /api with mock fallback
   =================================================== */

// ─── Auth Check ──────────────────────────────────────
// Redirect to login if not authenticated

(function checkAuth() {
  const token = localStorage.getItem('cu_token');
  if (!token) {
    window.location.href = 'login.html';
    return;
  }
})();

/**
 * Get the stored JWT token.
 */
function getAuthToken() {
  return localStorage.getItem('cu_token') || '';
}

/**
 * Get auth headers for API requests.
 */
function getAuthHeaders() {
  return {
    'Authorization': `Bearer ${getAuthToken()}`,
    'Content-Type': 'application/json',
  };
}

// ─── Simulated Fallback Data ─────────────────────────
// Used when no cloud providers are configured or API is unavailable

const MOCK_DATA = {
  compute: [
    { id: 'i-0a1b2c3d4e5f6g7h8', name: 'web-server-prod-01', provider: 'aws', type: 'EC2', instanceType: 't3.large', region: 'us-east-1', status: 'running', ip: '10.0.1.42', cpu: 34, memory: 62, cost: 89.50 },
    { id: 'i-1b2c3d4e5f6g7h8i9', name: 'api-gateway-prod', provider: 'aws', type: 'EC2', instanceType: 'c5.xlarge', region: 'us-east-1', status: 'running', ip: '10.0.1.87', cpu: 72, memory: 55, cost: 156.00 },
    { id: 'i-2c3d4e5f6g7h8i9j0', name: 'batch-worker-03', provider: 'aws', type: 'EC2', instanceType: 'm5.xlarge', region: 'eu-west-1', status: 'stopped', ip: '10.0.3.22', cpu: 0, memory: 0, cost: 12.80 },
    { id: 'i-3d4e5f6g7h8i9j0k1', name: 'ml-training-gpu', provider: 'aws', type: 'EC2', instanceType: 'p3.2xlarge', region: 'us-west-2', status: 'running', ip: '10.0.5.91', cpu: 95, memory: 88, cost: 480.00 },
    { id: 'vm-prod-webapp-01', name: 'webapp-frontend', provider: 'azure', type: 'VM', instanceType: 'Standard_D4s_v3', region: 'East US', status: 'running', ip: '10.1.0.15', cpu: 45, memory: 38, cost: 140.00 },
    { id: 'vm-prod-db-01', name: 'sql-primary-node', provider: 'azure', type: 'VM', instanceType: 'Standard_E8s_v3', region: 'East US', status: 'running', ip: '10.1.0.30', cpu: 58, memory: 72, cost: 292.00 },
    { id: 'vm-staging-api-01', name: 'api-staging-server', provider: 'azure', type: 'VM', instanceType: 'Standard_B2s', region: 'West Europe', status: 'stopped', ip: '10.1.2.44', cpu: 0, memory: 0, cost: 8.40 },
    { id: 'vm-dev-test-01', name: 'dev-test-runner', provider: 'azure', type: 'VM', instanceType: 'Standard_D2s_v3', region: 'Central US', status: 'terminated', ip: '—', cpu: 0, memory: 0, cost: 0 },
    { id: 'gce-prod-app-01', name: 'app-server-prod', provider: 'gcp', type: 'GCE', instanceType: 'n2-standard-4', region: 'us-central1', status: 'running', ip: '10.2.0.10', cpu: 28, memory: 41, cost: 132.00 },
    { id: 'gce-prod-cache-01', name: 'redis-cache-cluster', provider: 'gcp', type: 'GCE', instanceType: 'n2-highmem-2', region: 'us-central1', status: 'running', ip: '10.2.0.25', cpu: 15, memory: 78, cost: 98.00 },
    { id: 'gce-analytics-01', name: 'analytics-pipeline', provider: 'gcp', type: 'GCE', instanceType: 'c2-standard-8', region: 'europe-west1', status: 'running', ip: '10.2.1.60', cpu: 83, memory: 65, cost: 264.00 },
    { id: 'gce-dev-sandbox', name: 'dev-sandbox-env', provider: 'gcp', type: 'GCE', instanceType: 'e2-medium', region: 'asia-east1', status: 'stopped', ip: '10.2.3.11', cpu: 0, memory: 0, cost: 5.60 },
  ],

  storage: [
    { id: 's3-prod-assets', name: 'prod-static-assets', provider: 'aws', type: 'S3', region: 'us-east-1', size: '2.4 TB', objects: 184200, cost: 55.20, usagePercent: 72 },
    { id: 's3-backups', name: 'db-backups-daily', provider: 'aws', type: 'S3', region: 'us-east-1', size: '890 GB', objects: 3650, cost: 20.50, usagePercent: 45 },
    { id: 's3-logs', name: 'application-logs', provider: 'aws', type: 'S3', region: 'eu-west-1', size: '1.1 TB', objects: 520000, cost: 25.30, usagePercent: 55 },
    { id: 's3-ml-data', name: 'ml-training-datasets', provider: 'aws', type: 'S3', region: 'us-west-2', size: '5.8 TB', objects: 42000, cost: 133.40, usagePercent: 89 },
    { id: 'blob-media', name: 'media-uploads', provider: 'azure', type: 'Blob', region: 'East US', size: '3.2 TB', objects: 890000, cost: 64.00, usagePercent: 68 },
    { id: 'blob-archives', name: 'compliance-archives', provider: 'azure', type: 'Blob', region: 'West Europe', size: '12.5 TB', objects: 25000, cost: 62.50, usagePercent: 92 },
    { id: 'blob-temp', name: 'temp-processing', provider: 'azure', type: 'Blob', region: 'East US', size: '180 GB', objects: 15000, cost: 3.60, usagePercent: 18 },
    { id: 'gcs-data-lake', name: 'data-lake-raw', provider: 'gcp', type: 'GCS', region: 'us-central1', size: '8.1 TB', objects: 1200000, cost: 178.20, usagePercent: 81 },
    { id: 'gcs-cdn-origin', name: 'cdn-origin-bucket', provider: 'gcp', type: 'GCS', region: 'us-central1', size: '560 GB', objects: 92000, cost: 12.88, usagePercent: 35 },
    { id: 'gcs-model-artifacts', name: 'ml-model-artifacts', provider: 'gcp', type: 'GCS', region: 'europe-west1', size: '1.9 TB', objects: 8500, cost: 43.70, usagePercent: 63 },
  ],

  network: [
    { id: 'vpc-prod-01', name: 'prod-vpc', provider: 'aws', type: 'VPC', cidr: '10.0.0.0/16', subnets: 6, securityGroups: 12, region: 'us-east-1' },
    { id: 'vpc-staging-01', name: 'staging-vpc', provider: 'aws', type: 'VPC', cidr: '10.0.0.0/16', subnets: 3, securityGroups: 5, region: 'eu-west-1' },
    { id: 'vnet-prod-01', name: 'production-vnet', provider: 'azure', type: 'VNet', cidr: '10.1.0.0/16', subnets: 4, securityGroups: 8, region: 'East US' },
    { id: 'vnet-dev-01', name: 'development-vnet', provider: 'azure', type: 'VNet', cidr: '10.1.0.0/16', subnets: 2, securityGroups: 3, region: 'Central US' },
    { id: 'vpc-gcp-prod', name: 'prod-network', provider: 'gcp', type: 'VPC', cidr: '10.2.0.0/16', subnets: 5, securityGroups: 10, region: 'us-central1' },
    { id: 'vpc-gcp-dev', name: 'dev-network', provider: 'gcp', type: 'VPC', cidr: '10.2.0.0/16', subnets: 2, securityGroups: 4, region: 'asia-east1' },
  ],

  activities: [
    { type: 'create', text: 'New EC2 instance <strong>ml-training-gpu</strong> launched in us-west-2', time: '2 min ago', provider: 'aws' },
    { type: 'update', text: 'Azure VM <strong>sql-primary-node</strong> scaled to E8s_v3', time: '15 min ago', provider: 'azure' },
    { type: 'alert', text: 'GCS bucket <strong>data-lake-raw</strong> nearing 80% capacity', time: '32 min ago', provider: 'gcp' },
    { type: 'delete', text: 'Azure VM <strong>dev-test-runner</strong> terminated', time: '1 hour ago', provider: 'azure' },
    { type: 'create', text: 'S3 bucket <strong>ml-training-datasets</strong> created in us-west-2', time: '2 hours ago', provider: 'aws' },
    { type: 'update', text: 'GCE instance <strong>analytics-pipeline</strong> CPU alert resolved', time: '3 hours ago', provider: 'gcp' },
    { type: 'alert', text: 'AWS cost threshold exceeded: <strong>$1,500/month</strong>', time: '5 hours ago', provider: 'aws' },
    { type: 'create', text: 'New security group <strong>sg-api-public</strong> created', time: '6 hours ago', provider: 'aws' },
  ]
};

// ─── SVG Icons ────────────────────────────────────────

const ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
  compute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="2" x2="9" y2="4"/><line x1="15" y1="2" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="22"/><line x1="15" y1="20" x2="15" y2="22"/><line x1="20" y1="9" x2="22" y2="9"/><line x1="20" y1="15" x2="22" y2="15"/><line x1="2" y1="9" x2="4" y2="9"/><line x1="2" y1="15" x2="4" y2="15"/></svg>',
  storage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
  network: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>',
  cloudUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 16l-4-4-4 4"/><path d="M12 12v9"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/><path d="M16 16l-4-4-4 4"/></svg>',
  trendUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
  trendDown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>',
  dollar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
  moreV: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
  checkCircle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  alertCircle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
  chevronRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
  hash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>',
  hardDrive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>',
  wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
  wifiOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"/><path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"/><path d="M10.71 5.05A16 16 0 0 1 22.56 9"/><path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>',
};

// ─── Application State ───────────────────────────────

const state = {
  currentView: 'dashboard',
  currentProvider: 'all',
  searchQuery: '',
  computePage: 1,
  itemsPerPage: 8,
  // Data mode: 'live' (from API) or 'mock' (fallback)
  dataMode: 'mock',
  // Provider connection status
  providerStatus: { aws: false, azure: false, gcp: false },
  // Loading state per resource type
  loading: { compute: false, storage: false, network: false, summary: false },
  // Cached API data
  liveData: { compute: null, storage: null, network: null },
  // Cache timestamps (ms)
  cacheTimestamps: { compute: 0, storage: 0, network: 0 },
  // Cache TTL (30 seconds)
  cacheTTL: 30000,
};

// ─── API Layer ───────────────────────────────────────

/**
 * Fetch from our backend API with error handling.
 * Returns { data, errors } or null on total failure.
 */
async function fetchAPI(endpoint) {
  try {
    const API_BASE = '';
    const resp = await fetch(`${API_BASE}/api/${endpoint}`, {
      headers: { 'Authorization': `Bearer ${getAuthToken()}` },
    });
    if (resp.status === 401) {
      // Token expired or invalid — redirect to login
      localStorage.removeItem('cu_token');
      localStorage.removeItem('cu_user');
      window.location.href = 'login.html';
      return null;
    }
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      console.warn(`API ${endpoint}:`, err.message || resp.statusText);
      return null;
    }
    return await resp.json();
  } catch (err) {
    console.warn(`API ${endpoint} unavailable:`, err.message);
    return null;
  }
}

/**
 * Check backend status and determine which providers are configured.
 */
async function checkBackendStatus() {
  const status = await fetchAPI('status');
  if (status && status.status === 'ok') {
    state.providerStatus = status.providers || { aws: false, azure: false, gcp: false };
    state.dataMode = status.configuredCount > 0 ? 'live' : 'mock';
    return true;
  }
  state.dataMode = 'mock';
  return false;
}

/**
 * Get data for a resource type, using cache when valid.
 * Falls back to MOCK_DATA if API is unavailable.
 */
async function getData(resourceType) {
  // If mock mode, return mock data immediately
  if (state.dataMode === 'mock') {
    return MOCK_DATA[resourceType] || [];
  }

  // Check cache validity
  const now = Date.now();
  if (state.liveData[resourceType] !== null && (now - state.cacheTimestamps[resourceType]) < state.cacheTTL) {
    return state.liveData[resourceType];
  }

  // Fetch from API
  state.loading[resourceType] = true;
  updateLoadingIndicator(resourceType, true);

  const result = await fetchAPI(resourceType);

  state.loading[resourceType] = false;
  updateLoadingIndicator(resourceType, false);

  if (result && result.data) {
    state.liveData[resourceType] = result.data;
    state.cacheTimestamps[resourceType] = now;
    return result.data;
  }

  // Fallback to mock data
  console.info(`Using mock data for ${resourceType}`);
  return MOCK_DATA[resourceType] || [];
}

/**
 * Force refresh data (invalidate cache).
 */
async function refreshData(resourceType) {
  state.cacheTimestamps[resourceType] = 0;
  state.liveData[resourceType] = null;
  return getData(resourceType);
}

// ─── Loading & Connection Indicators ────────────────

function updateLoadingIndicator(resourceType, isLoading) {
  const indicator = document.getElementById(`loading-${resourceType}`);
  if (indicator) {
    indicator.style.display = isLoading ? 'flex' : 'none';
  }
}

function renderConnectionStatus() {
  const container = document.getElementById('connection-status');
  if (!container) return;

  const isLive = state.dataMode === 'live';
  const providers = state.providerStatus;

  let statusDots = '';
  if (isLive) {
    if (providers.aws) statusDots += '<span class="conn-dot aws" title="AWS Connected"></span>';
    if (providers.azure) statusDots += '<span class="conn-dot azure" title="Azure Connected"></span>';
    if (providers.gcp) statusDots += '<span class="conn-dot gcp" title="GCP Connected"></span>';
  }

  container.innerHTML = `
    <div class="conn-indicator ${isLive ? 'live' : 'mock'}">
      ${isLive ? ICONS.wifi : ICONS.wifiOff}
      <span class="conn-label">${isLive ? 'Live' : 'Demo'}</span>
      ${statusDots}
    </div>
  `;
}

// ─── Initialization ──────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {
  initNavigation();
  initProviderTabs();
  initSearch();
  initToggles();

  // Load user profile
  await loadUserProfile();

  // Check backend connectivity
  await checkBackendStatus();
  renderConnectionStatus();

  // Initial render
  renderCurrentView();

  // Close user dropdown when clicking elsewhere
  document.addEventListener('click', (e) => {
    const wrapper = document.getElementById('user-menu-wrapper');
    if (wrapper && !wrapper.contains(e.target)) {
      const dropdown = document.getElementById('user-dropdown');
      if (dropdown) dropdown.classList.remove('open');
    }
  });
});

// ─── Navigation ──────────────────────────────────────

function initNavigation() {
  document.querySelectorAll('.nav-item[data-view]').forEach(item => {
    item.addEventListener('click', () => {
      const view = item.dataset.view;
      if (view === state.currentView) return;

      // Update active nav
      document.querySelectorAll('.nav-item[data-view]').forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      // Update view
      state.currentView = view;
      state.computePage = 1;

      // Update page title
      const titles = { dashboard: 'Dashboard', compute: 'Compute Instances', storage: 'Storage Services', network: 'Network', settings: 'Settings' };
      document.getElementById('page-title').textContent = titles[view] || 'Dashboard';

      renderCurrentView();
    });
  });
}

// ─── Provider Tabs ───────────────────────────────────

function initProviderTabs() {
  document.querySelectorAll('.provider-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.provider-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.currentProvider = tab.dataset.provider;
      state.computePage = 1;
      renderCurrentView();
    });
  });
}

// ─── Search ──────────────────────────────────────────

function initSearch() {
  const searchInput = document.getElementById('search-input');
  if (!searchInput) return;

  let debounceTimer;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.searchQuery = e.target.value.toLowerCase().trim();
      state.computePage = 1;
      renderCurrentView();
    }, 200);
  });
}

// ─── Settings Toggles ────────────────────────────────

function initToggles() {
  document.querySelectorAll('.toggle').forEach(toggle => {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('active');
    });
  });
}

// ─── Filtering ───────────────────────────────────────

function filterData(data) {
  let filtered = [...data];

  if (state.currentProvider !== 'all') {
    filtered = filtered.filter(item => item.provider === state.currentProvider);
  }

  if (state.searchQuery) {
    filtered = filtered.filter(item => {
      return Object.values(item).some(val =>
        String(val).toLowerCase().includes(state.searchQuery)
      );
    });
  }

  return filtered;
}

// ─── View Rendering ──────────────────────────────────

function renderCurrentView() {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

  const viewEl = document.getElementById(`view-${state.currentView}`);
  if (viewEl) {
    viewEl.classList.add('active');
  }

  switch (state.currentView) {
    case 'dashboard': renderDashboard(); break;
    case 'compute': renderCompute(); break;
    case 'storage': renderStorage(); break;
    case 'network': renderNetwork(); break;
    case 'settings': break; // Static content
  }
}

// ─── Dashboard View ──────────────────────────────────

async function renderDashboard() {
  const compute = filterData(await getData('compute'));
  const storage = filterData(await getData('storage'));

  const totalInstances = compute.length;
  const runningInstances = compute.filter(c => c.status === 'running').length;
  const storageBuckets = storage.length;
  const totalCost = [...compute, ...storage].reduce((sum, r) => sum + (r.cost || 0), 0);

  // Animate counters
  animateCounter('card-total-instances', totalInstances);
  animateCounter('card-running-instances', runningInstances);
  animateCounter('card-storage-buckets', storageBuckets);
  animateCounter('card-total-cost', totalCost, true);

  // Distribution chart
  renderDistributionChart(compute, storage);

  // Activity feed
  renderActivityFeed();

  // Recent resources table
  renderRecentResources(compute);
}

function animateCounter(elementId, target, isCurrency = false) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const duration = 800;
  const start = performance.now();
  const startVal = 0;

  function tick(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current = startVal + (target - startVal) * eased;

    if (isCurrency) {
      el.textContent = '$' + current.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
    } else {
      el.textContent = Math.round(current).toLocaleString();
    }

    if (progress < 1) {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}

async function renderDistributionChart(computeFiltered, storageFiltered) {
  const container = document.getElementById('distribution-chart');
  if (!container) return;

  // Always use full dataset for distribution chart
  const allCompute = await getData('compute');
  const allStorage = await getData('storage');
  const allResources = [...allCompute, ...allStorage];

  const awsCount = allResources.filter(r => r.provider === 'aws').length;
  const azureCount = allResources.filter(r => r.provider === 'azure').length;
  const gcpCount = allResources.filter(r => r.provider === 'gcp').length;
  const total = allResources.length || 1;

  container.innerHTML = `
    <div class="bar-item">
      <span class="bar-label">AWS</span>
      <div class="bar-track">
        <div class="bar-fill aws" style="width: 0%" data-width="${(awsCount / total * 100).toFixed(0)}%"></div>
      </div>
      <span class="bar-count">${awsCount}</span>
    </div>
    <div class="bar-item">
      <span class="bar-label">Azure</span>
      <div class="bar-track">
        <div class="bar-fill azure" style="width: 0%" data-width="${(azureCount / total * 100).toFixed(0)}%"></div>
      </div>
      <span class="bar-count">${azureCount}</span>
    </div>
    <div class="bar-item">
      <span class="bar-label">GCP</span>
      <div class="bar-track">
        <div class="bar-fill gcp" style="width: 0%" data-width="${(gcpCount / total * 100).toFixed(0)}%"></div>
      </div>
      <span class="bar-count">${gcpCount}</span>
    </div>
  `;

  // Animate bars
  requestAnimationFrame(() => {
    container.querySelectorAll('.bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.width;
    });
  });
}

function renderActivityFeed() {
  const container = document.getElementById('activity-feed');
  if (!container) return;

  const filteredActivities = state.currentProvider === 'all'
    ? MOCK_DATA.activities
    : MOCK_DATA.activities.filter(a => a.provider === state.currentProvider);

  const activityIcons = {
    create: { icon: ICONS.plus, cls: 'create' },
    update: { icon: ICONS.edit, cls: 'update' },
    delete: { icon: ICONS.trash, cls: 'delete' },
    alert: { icon: ICONS.alertCircle, cls: 'alert' },
  };

  container.innerHTML = filteredActivities.slice(0, 6).map(activity => {
    const { icon, cls } = activityIcons[activity.type] || activityIcons.alert;
    return `
      <div class="activity-item">
        <div class="activity-icon ${cls}">${icon}</div>
        <div class="activity-content">
          <div class="activity-text">${activity.text}</div>
          <div class="activity-time">${activity.time}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderRecentResources(compute) {
  const container = document.getElementById('recent-resources-body');
  if (!container) return;

  const recent = compute.slice(0, 5);

  container.innerHTML = recent.map(instance => `
    <tr>
      <td>
        <div class="resource-name">
          <div class="resource-icon compute">${ICONS.compute}</div>
          <div>
            <div class="resource-name-text">${instance.name}</div>
            <div class="resource-id">${instance.id}</div>
          </div>
        </div>
      </td>
      <td><span class="provider-badge ${instance.provider}"><span class="provider-dot ${instance.provider}"></span>${instance.provider.toUpperCase()}</span></td>
      <td>${instance.instanceType}</td>
      <td>${instance.region}</td>
      <td><span class="status-badge ${instance.status}"><span class="status-dot"></span>${capitalize(instance.status)}</span></td>
      <td>$${(instance.cost || 0).toFixed(2)}</td>
      <td><button class="action-btn" title="More actions">${ICONS.moreV}</button></td>
    </tr>
  `).join('');
}

// ─── Compute View ────────────────────────────────────

async function renderCompute() {
  const allCompute = await getData('compute');
  const filtered = filterData(allCompute);
  const totalPages = Math.ceil(filtered.length / state.itemsPerPage);
  const startIndex = (state.computePage - 1) * state.itemsPerPage;
  const paged = filtered.slice(startIndex, startIndex + state.itemsPerPage);

  const container = document.getElementById('compute-table-body');
  if (!container) return;

  if (paged.length === 0) {
    container.innerHTML = `
      <tr><td colspan="8">
        <div class="empty-state">
          ${ICONS.server}
          <h3>No instances found</h3>
          <p>Try adjusting your filters or search query.</p>
        </div>
      </td></tr>
    `;
  } else {
    container.innerHTML = paged.map(instance => `
      <tr>
        <td>
          <div class="resource-name">
            <div class="resource-icon compute">${ICONS.compute}</div>
            <div>
              <div class="resource-name-text">${instance.name}</div>
              <div class="resource-id">${instance.id}</div>
            </div>
          </div>
        </td>
        <td><span class="provider-badge ${instance.provider}"><span class="provider-dot ${instance.provider}"></span>${instance.provider.toUpperCase()}</span></td>
        <td>${instance.instanceType}</td>
        <td>${instance.region}</td>
        <td>${instance.ip}</td>
        <td><span class="status-badge ${instance.status}"><span class="status-dot"></span>${capitalize(instance.status)}</span></td>
        <td>$${(instance.cost || 0).toFixed(2)}/mo</td>
        <td><button class="action-btn" title="More actions">${ICONS.moreV}</button></td>
      </tr>
    `).join('');
  }

  // Pagination
  renderPagination('compute-pagination', filtered.length, state.computePage, totalPages, (page) => {
    state.computePage = page;
    renderCompute();
  });

  // Table info
  const infoEl = document.getElementById('compute-table-info');
  if (infoEl) {
    const end = Math.min(startIndex + state.itemsPerPage, filtered.length);
    infoEl.textContent = `Showing ${filtered.length > 0 ? startIndex + 1 : 0}–${end} of ${filtered.length} instances`;
  }
}

function renderPagination(containerId, totalItems, currentPage, totalPages, onPageChange) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let html = '';

  // Previous button
  html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} data-page="${currentPage - 1}">${ICONS.chevronLeft}</button>`;

  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
  }

  // Next button
  html += `<button class="page-btn" ${currentPage === totalPages || totalPages === 0 ? 'disabled' : ''} data-page="${currentPage + 1}">${ICONS.chevronRight}</button>`;

  container.innerHTML = html;

  container.querySelectorAll('.page-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = parseInt(btn.dataset.page);
      if (page >= 1 && page <= totalPages) {
        onPageChange(page);
      }
    });
  });
}

// ─── Storage View ────────────────────────────────────

async function renderStorage() {
  const allStorage = await getData('storage');
  const filtered = filterData(allStorage);
  const container = document.getElementById('storage-grid');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        ${ICONS.hardDrive}
        <h3>No storage buckets found</h3>
        <p>Try adjusting your filters or search query.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(bucket => `
    <div class="storage-card">
      <div class="storage-card-header">
        <span class="storage-name">${bucket.name}</span>
        <span class="provider-badge ${bucket.provider}"><span class="provider-dot ${bucket.provider}"></span>${bucket.provider.toUpperCase()}</span>
      </div>
      <div class="storage-meta">
        <div class="storage-meta-item">
          <span class="storage-meta-label">Type</span>
          <span class="storage-meta-value">${bucket.type}</span>
        </div>
        <div class="storage-meta-item">
          <span class="storage-meta-label">Region</span>
          <span class="storage-meta-value">${bucket.region}</span>
        </div>
        <div class="storage-meta-item">
          <span class="storage-meta-label">Size</span>
          <span class="storage-meta-value">${bucket.size}</span>
        </div>
        <div class="storage-meta-item">
          <span class="storage-meta-label">Objects</span>
          <span class="storage-meta-value">${(bucket.objects || 0).toLocaleString()}</span>
        </div>
        <div class="storage-meta-item">
          <span class="storage-meta-label">Cost</span>
          <span class="storage-meta-value">$${(bucket.cost || 0).toFixed(2)}/mo</span>
        </div>
      </div>
      <div class="usage-bar-container">
        <div class="usage-bar-label">
          <span>Usage</span>
          <span>${bucket.usagePercent || 0}%</span>
        </div>
        <div class="usage-bar">
          <div class="usage-fill ${bucket.provider}" style="width: 0%" data-width="${bucket.usagePercent || 0}%"></div>
        </div>
      </div>
    </div>
  `).join('');

  // Animate usage bars
  requestAnimationFrame(() => {
    container.querySelectorAll('.usage-fill').forEach(fill => {
      fill.style.width = fill.dataset.width;
    });
  });
}

// ─── Network View ────────────────────────────────────

async function renderNetwork() {
  const allNetwork = await getData('network');
  const filtered = filterData(allNetwork);
  const container = document.getElementById('network-grid');
  if (!container) return;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        ${ICONS.network}
        <h3>No networks found</h3>
        <p>Try adjusting your filters or search query.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(net => `
    <div class="network-card">
      <div class="network-card-title">
        <span class="provider-badge ${net.provider}"><span class="provider-dot ${net.provider}"></span>${net.provider.toUpperCase()}</span>
        ${net.name}
      </div>
      <div class="network-detail">
        <span class="network-detail-label">Type</span>
        <span class="network-detail-value">${net.type}</span>
      </div>
      <div class="network-detail">
        <span class="network-detail-label">CIDR Block</span>
        <span class="network-detail-value">${net.cidr}</span>
      </div>
      <div class="network-detail">
        <span class="network-detail-label">Region</span>
        <span class="network-detail-value">${net.region}</span>
      </div>
      <div class="network-detail">
        <span class="network-detail-label">Subnets</span>
        <span class="network-detail-value">${net.subnets}</span>
      </div>
      <div class="network-detail">
        <span class="network-detail-label">Security Groups</span>
        <span class="network-detail-value">${net.securityGroups}</span>
      </div>
    </div>
  `).join('');
}

// ─── Utilities ───────────────────────────────────────

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ─── Credential Management (Settings) ───────────────

/**
 * Toggle a credential card open/closed (accordion).
 */
function toggleCredentialCard(provider) {
  const body = document.getElementById(`cred-body-${provider}`);
  const chevron = document.getElementById(`cred-chevron-${provider}`);
  if (!body) return;

  const isOpen = body.style.display !== 'none';
  body.style.display = isOpen ? 'none' : 'block';
  if (chevron) chevron.classList.toggle('open', !isOpen);
}

/**
 * Collect credential inputs and save to backend.
 */
async function saveCredentials(provider) {
  const msgEl = document.getElementById(`cred-msg-${provider}`);
  showCredMessage(msgEl, 'loading', 'Saving credentials...');

  let credentials = {};

  switch (provider) {
    case 'aws':
      credentials = {
        accessKeyId: document.getElementById('input-aws-key')?.value.trim(),
        secretAccessKey: document.getElementById('input-aws-secret')?.value.trim(),
        region: document.getElementById('input-aws-region')?.value,
      };
      if (!credentials.accessKeyId || !credentials.secretAccessKey) {
        showCredMessage(msgEl, 'error', 'Access Key ID and Secret Access Key are required.');
        return;
      }
      break;

    case 'azure':
      credentials = {
        tenantId: document.getElementById('input-azure-tenant')?.value.trim(),
        clientId: document.getElementById('input-azure-client')?.value.trim(),
        clientSecret: document.getElementById('input-azure-secret')?.value.trim(),
        subscriptionId: document.getElementById('input-azure-sub')?.value.trim(),
      };
      if (!credentials.tenantId || !credentials.clientId || !credentials.clientSecret || !credentials.subscriptionId) {
        showCredMessage(msgEl, 'error', 'All four Azure fields are required.');
        return;
      }
      break;

    case 'gcp':
      credentials = {
        projectId: document.getElementById('input-gcp-project')?.value.trim(),
        keyFilePath: document.getElementById('input-gcp-keyfile')?.value.trim(),
      };
      if (!credentials.projectId || !credentials.keyFilePath) {
        showCredMessage(msgEl, 'error', 'Project ID and Key File Path are required.');
        return;
      }
      break;
  }

  try {
    const resp = await fetch('/api/credentials', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ provider, credentials }),
    });
    const result = await resp.json();

    if (result.success) {
      showCredMessage(msgEl, 'success', `✓ ${result.message} You can now test the connection.`);
      // Update provider status
      if (result.providers) {
        state.providerStatus = result.providers;
        state.dataMode = Object.values(result.providers).some(Boolean) ? 'live' : 'mock';
        // Invalidate cached data
        state.liveData = { compute: null, storage: null, network: null };
        state.cacheTimestamps = { compute: 0, storage: 0, network: 0 };
      }
      updateCredentialStatusBadges();
      renderConnectionStatus();
    } else {
      showCredMessage(msgEl, 'error', result.message || 'Failed to save credentials.');
    }
  } catch (err) {
    showCredMessage(msgEl, 'error', `Network error: ${err.message}`);
  }
}

/**
 * Test and save credentials with auth headers.
 */

/**
 * Test connection to a cloud provider.
 */
async function testConnection(provider) {
  const msgEl = document.getElementById(`cred-msg-${provider}`);
  showCredMessage(msgEl, 'loading', `Testing connection to ${provider.toUpperCase()}... This may take a few seconds.`);

  try {
    const resp = await fetch('/api/credentials/test', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ provider }),
    });
    const result = await resp.json();

    if (result.success) {
      showCredMessage(msgEl, 'success', result.message);
      // Mark card as connected
      const card = document.getElementById(`cred-card-${provider}`);
      if (card) card.classList.add('connected');
      updateCredentialStatusBadges();
      renderConnectionStatus();
      // Refresh dashboard data
      state.liveData = { compute: null, storage: null, network: null };
      state.cacheTimestamps = { compute: 0, storage: 0, network: 0 };
    } else {
      showCredMessage(msgEl, 'error', result.message);
    }
  } catch (err) {
    showCredMessage(msgEl, 'error', `Network error: ${err.message}`);
  }
}

/**
 * Update the "Connected" / "Not Connected" badges on credential cards.
 */
function updateCredentialStatusBadges() {
  ['aws', 'azure', 'gcp'].forEach(provider => {
    const badge = document.getElementById(`cred-status-${provider}`);
    if (!badge) return;

    const isConnected = state.providerStatus[provider];
    badge.textContent = isConnected ? 'Connected' : 'Not Connected';
    badge.classList.toggle('connected', isConnected);

    const card = document.getElementById(`cred-card-${provider}`);
    if (card) card.classList.toggle('connected', isConnected);
  });
}

/**
 * Show a message in the credential form area.
 */
function showCredMessage(el, type, text) {
  if (!el) return;
  el.className = `cred-message ${type}`;
  if (type === 'loading') {
    el.innerHTML = `<div class="loading-spinner"></div> ${text}`;
  } else {
    el.textContent = text;
  }
}

// ─── User Profile & Auth Management ─────────────────

/**
 * Load the user's profile and update the UI.
 */
async function loadUserProfile() {
  const cached = localStorage.getItem('cu_user');
  if (cached) {
    try {
      const user = JSON.parse(cached);
      updateUserUI(user);
    } catch {}
  }

  // Verify token and get fresh data
  try {
    const resp = await fetch('/api/auth/me', {
      headers: { 'Authorization': `Bearer ${getAuthToken()}` },
    });

    if (resp.status === 401) {
      localStorage.removeItem('cu_token');
      localStorage.removeItem('cu_user');
      window.location.href = 'login.html';
      return;
    }

    const data = await resp.json();
    if (data.success && data.user) {
      localStorage.setItem('cu_user', JSON.stringify(data.user));
      updateUserUI(data.user);
    }
  } catch (err) {
    console.warn('Failed to load user profile:', err.message);
  }
}

/**
 * Update UI elements with user info.
 */
function updateUserUI(user) {
  if (!user) return;

  // Avatar initials
  const avatar = document.getElementById('user-avatar');
  if (avatar) {
    const initials = user.name
      ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
      : 'U';
    avatar.textContent = initials;
    avatar.title = user.name || 'User';
  }

  // Dropdown info
  const nameEl = document.getElementById('dropdown-name');
  const emailEl = document.getElementById('dropdown-email');
  if (nameEl) nameEl.textContent = user.name || 'User';
  if (emailEl) emailEl.textContent = user.email || '';
}

/**
 * Toggle the user dropdown menu.
 */
function toggleUserMenu() {
  const dropdown = document.getElementById('user-dropdown');
  if (dropdown) {
    dropdown.classList.toggle('open');
  }
}

/**
 * Log out the current user.
 */
function handleLogout() {
  localStorage.removeItem('cu_token');
  localStorage.removeItem('cu_user');
  window.location.href = 'login.html';
}
