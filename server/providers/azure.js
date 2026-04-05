/* ===================================================
   CloudUnify — Azure Provider (VMs, Storage, VNets)
   =================================================== */

const { getUserProviderConfig, isUserProviderConfigured } = require('../config');

// Lazy-load SDK clients
let ClientSecretCredential;
let ComputeManagementClient;
let StorageManagementClient;
let NetworkManagementClient;

function loadSDK() {
  if (!ClientSecretCredential) {
    ClientSecretCredential = require('@azure/identity').ClientSecretCredential;
  }
  if (!ComputeManagementClient) {
    ComputeManagementClient = require('@azure/arm-compute').ComputeManagementClient;
  }
  if (!StorageManagementClient) {
    StorageManagementClient = require('@azure/arm-storage').StorageManagementClient;
  }
  if (!NetworkManagementClient) {
    NetworkManagementClient = require('@azure/arm-network').NetworkManagementClient;
  }
}

function getCredential(creds) {
  loadSDK();
  return new ClientSecretCredential(
    creds.tenantId,
    creds.clientId,
    creds.clientSecret,
  );
}

// ─── Compute Instances ──────────────────────────────

async function getComputeInstances(userId) {
  if (!isUserProviderConfigured(userId, 'azure')) return [];

  const creds = getUserProviderConfig(userId, 'azure');
  loadSDK();
  const credential = getCredential(creds);
  const computeClient = new ComputeManagementClient(credential, creds.subscriptionId);

  const instances = [];
  for await (const vm of computeClient.virtualMachines.listAll()) {
    // Extract location from the resource
    const region = vm.location || 'unknown';

    // Try to get instance view for power state
    let status = 'unknown';
    try {
      const resourceGroup = extractResourceGroup(vm.id);
      if (resourceGroup) {
        const instanceView = await computeClient.virtualMachines.instanceView(resourceGroup, vm.name);
        const powerState = (instanceView.statuses || []).find(
          s => s.code && s.code.startsWith('PowerState/')
        );
        if (powerState) {
          status = powerState.code.replace('PowerState/', '').toLowerCase();
          // Map Azure states to our normalized states
          if (status === 'deallocated' || status === 'deallocating') status = 'stopped';
          if (status === 'starting') status = 'running';
        }
      }
    } catch {
      // If we can't get instance view, leave status as unknown
    }

    instances.push({
      id: vm.name || vm.id,
      name: vm.name || 'unnamed',
      provider: 'azure',
      type: 'VM',
      instanceType: vm.hardwareProfile?.vmSize || 'unknown',
      region,
      status,
      ip: vm.privateIPAddress || '—',
      cpu: 0,
      memory: 0,
      cost: 0,
    });
  }

  return instances;
}

// ─── Storage Accounts ───────────────────────────────

async function getStorageBuckets(userId) {
  if (!isUserProviderConfigured(userId, 'azure')) return [];

  const creds = getUserProviderConfig(userId, 'azure');
  loadSDK();
  const credential = getCredential(creds);
  const storageClient = new StorageManagementClient(credential, creds.subscriptionId);

  const accounts = [];
  for await (const account of storageClient.storageAccounts.list()) {
    accounts.push({
      id: account.name || account.id,
      name: account.name || 'unnamed',
      provider: 'azure',
      type: 'Blob',
      region: account.location || 'unknown',
      size: '—',
      objects: 0,
      cost: 0,
      usagePercent: 0,
      kind: account.kind || 'StorageV2',
      sku: account.sku?.name || 'unknown',
      createdAt: account.creationTime ? account.creationTime.toISOString() : null,
    });
  }

  return accounts;
}

// ─── Networks (VNets) ───────────────────────────────

async function getNetworks(userId) {
  if (!isUserProviderConfigured(userId, 'azure')) return [];

  const creds = getUserProviderConfig(userId, 'azure');
  loadSDK();
  const credential = getCredential(creds);
  const networkClient = new NetworkManagementClient(credential, creds.subscriptionId);

  const vnets = [];
  for await (const vnet of networkClient.virtualNetworks.listAll()) {
    const subnets = vnet.subnets || [];

    // Count NSGs associated with subnets
    const nsgSet = new Set();
    for (const subnet of subnets) {
      if (subnet.networkSecurityGroup?.id) {
        nsgSet.add(subnet.networkSecurityGroup.id);
      }
    }

    const addressPrefixes = vnet.addressSpace?.addressPrefixes || [];

    vnets.push({
      id: vnet.name || vnet.id,
      name: vnet.name || 'unnamed',
      provider: 'azure',
      type: 'VNet',
      cidr: addressPrefixes[0] || '—',
      subnets: subnets.length,
      securityGroups: nsgSet.size,
      region: vnet.location || 'unknown',
    });
  }

  return vnets;
}

// ─── Helpers ────────────────────────────────────────

function extractResourceGroup(resourceId) {
  if (!resourceId) return null;
  const match = resourceId.match(/\/resourceGroups\/([^/]+)/i);
  return match ? match[1] : null;
}

module.exports = { getComputeInstances, getStorageBuckets, getNetworks };
