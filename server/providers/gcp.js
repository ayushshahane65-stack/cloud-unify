/* ===================================================
   CloudUnify — GCP Provider (GCE, GCS, VPC)
   =================================================== */

const { getUserProviderConfig, isUserProviderConfigured } = require('../config');

// Lazy-load SDK clients
let InstancesClient;
let NetworksClient;
let SubnetworksClient;
let FirewallsClient;
let Storage;

function loadComputeSDK() {
  if (!InstancesClient) {
    const compute = require('@google-cloud/compute');
    InstancesClient = compute.InstancesClient;
    NetworksClient = compute.NetworksClient;
    SubnetworksClient = compute.SubnetworksClient;
    FirewallsClient = compute.FirewallsClient;
  }
}

function loadStorageSDK() {
  if (!Storage) {
    Storage = require('@google-cloud/storage').Storage;
  }
}

// ─── Compute Instances ──────────────────────────────

async function getComputeInstances(userId) {
  if (!isUserProviderConfigured(userId, 'gcp')) return [];

  const creds = getUserProviderConfig(userId, 'gcp');
  loadComputeSDK();
  const client = new InstancesClient({
    projectId: creds.projectId,
    keyFilename: creds.credentialsPath,
  });

  const instances = [];

  // aggregatedList returns instances across all zones
  const aggList = client.aggregatedListAsync({
    project: creds.projectId,
  });

  for await (const [zone, scopedList] of aggList) {
    if (!scopedList.instances || scopedList.instances.length === 0) continue;

    for (const inst of scopedList.instances) {
      // Extract zone name from full zone path
      const zoneName = zone.replace('zones/', '');
      // Extract region from zone (e.g. us-central1-a → us-central1)
      const region = zoneName.replace(/-[a-z]$/, '');

      // Extract machine type short name
      const machineType = inst.machineType
        ? inst.machineType.split('/').pop()
        : 'unknown';

      // Extract private IP from network interfaces
      let ip = '—';
      if (inst.networkInterfaces && inst.networkInterfaces.length > 0) {
        ip = inst.networkInterfaces[0].networkIP || '—';
      }

      // Map GCE status to normalized status
      let status = (inst.status || 'UNKNOWN').toLowerCase();
      if (status === 'staging' || status === 'provisioning') status = 'starting';
      if (status === 'suspended' || status === 'suspending') status = 'stopped';

      instances.push({
        id: inst.name || String(inst.id),
        name: inst.name || String(inst.id),
        provider: 'gcp',
        type: 'GCE',
        instanceType: machineType,
        region,
        status,
        ip,
        cpu: 0,
        memory: 0,
        cost: 0,
      });
    }
  }

  return instances;
}

// ─── Storage Buckets ────────────────────────────────

async function getStorageBuckets(userId) {
  if (!isUserProviderConfigured(userId, 'gcp')) return [];

  const creds = getUserProviderConfig(userId, 'gcp');
  loadStorageSDK();
  const storage = new Storage({
    projectId: creds.projectId,
    keyFilename: creds.credentialsPath,
  });

  const [buckets] = await storage.getBuckets();

  return (buckets || []).map(bucket => ({
    id: bucket.name,
    name: bucket.name,
    provider: 'gcp',
    type: 'GCS',
    region: bucket.metadata?.location || 'unknown',
    size: '—',
    objects: 0,
    cost: 0,
    usagePercent: 0,
    storageClass: bucket.metadata?.storageClass || 'STANDARD',
    createdAt: bucket.metadata?.timeCreated || null,
  }));
}

// ─── Networks (VPCs) ────────────────────────────────

async function getNetworks(userId) {
  if (!isUserProviderConfigured(userId, 'gcp')) return [];

  const creds = getUserProviderConfig(userId, 'gcp');
  loadComputeSDK();
  const networksClient = new NetworksClient({
    projectId: creds.projectId,
    keyFilename: creds.credentialsPath,
  });

  const subnetsClient = new SubnetworksClient({
    projectId: creds.projectId,
    keyFilename: creds.credentialsPath,
  });

  const firewallsClient = new FirewallsClient({
    projectId: creds.projectId,
    keyFilename: creds.credentialsPath,
  });

  // Get all networks
  const [networksResp] = await networksClient.list({
    project: creds.projectId,
  });

  // Get all subnets (aggregated across regions)
  const allSubnets = [];
  const subnetAgg = subnetsClient.aggregatedListAsync({
    project: creds.projectId,
  });
  for await (const [, scopedList] of subnetAgg) {
    if (scopedList.subnetworks) {
      allSubnets.push(...scopedList.subnetworks);
    }
  }

  // Get all firewall rules
  const [firewalls] = await firewallsClient.list({
    project: creds.projectId,
  });

  return (networksResp || []).map(network => {
    const networkSelfLink = network.selfLink || '';
    const networkSubnets = allSubnets.filter(
      s => s.network === networkSelfLink
    );
    const networkFirewalls = (firewalls || []).filter(
      f => f.network === networkSelfLink
    );

    return {
      id: network.name || String(network.id),
      name: network.name || String(network.id),
      provider: 'gcp',
      type: 'VPC',
      cidr: network.autoCreateSubnetworks ? 'auto' : '—',
      subnets: networkSubnets.length,
      securityGroups: networkFirewalls.length,
      region: 'global',
    };
  });
}

module.exports = { getComputeInstances, getStorageBuckets, getNetworks };
