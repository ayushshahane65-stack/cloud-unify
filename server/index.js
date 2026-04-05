/* ===================================================
   CloudUnify — Express Server & API Routes
   =================================================== */

const express = require('express');
const cors = require('cors');
const path = require('path');
const { config, getUserProviderStatus, getUserProviderConfig, updateUserCredentials } = require('./config');
const { errorHandler, asyncHandler } = require('./middleware/errorHandler');
const { authMiddleware } = require('./middleware/auth');
const authRoutes = require('./routes/authRoutes');

// Provider modules
const aws = require('./providers/aws');
const azure = require('./providers/azure');
const gcp = require('./providers/gcp');

const app = express();

// ─── Middleware ──────────────────────────────────────

app.use(cors());
app.use(express.json());

// Serve login page at root for unauthenticated users
app.use(express.static(path.join(__dirname, '..', 'public')));

// Auth routes (unprotected)
app.use('/api/auth', authRoutes);

// Protect all other /api/* routes
app.use(authMiddleware);

// ─── API Routes ─────────────────────────────────────

/**
 * GET /api/status
 * Health check + which providers are configured for this user
 */
app.get('/api/status', (req, res) => {
  const providers = getUserProviderStatus(req.user.id);
  res.json({
    status: 'ok',
    version: '1.0.0',
    providers,
    configuredCount: Object.values(providers).filter(Boolean).length,
    timestamp: new Date().toISOString(),
    user: req.user.name,
  });
});

/**
 * POST /api/credentials
 * Save cloud provider credentials for the logged-in user
 */
app.post('/api/credentials', asyncHandler(async (req, res) => {
  const { provider, credentials } = req.body;

  if (!provider || !credentials) {
    return res.status(400).json({ error: true, message: 'Provider and credentials are required.' });
  }

  let credData = {};

  switch (provider) {
    case 'aws':
      credData = {
        accessKeyId: credentials.accessKeyId || '',
        secretAccessKey: credentials.secretAccessKey || '',
        region: credentials.region || 'us-east-1',
      };
      break;
    case 'azure':
      credData = {
        tenantId: credentials.tenantId || '',
        clientId: credentials.clientId || '',
        clientSecret: credentials.clientSecret || '',
        subscriptionId: credentials.subscriptionId || '',
      };
      break;
    case 'gcp':
      credData = {
        projectId: credentials.projectId || '',
        credentialsPath: credentials.keyFilePath || '',
      };
      break;
    default:
      return res.status(400).json({ error: true, message: `Unknown provider: ${provider}` });
  }

  const success = updateUserCredentials(req.user.id, provider, credData);
  if (!success) {
    return res.status(404).json({ error: true, message: 'User not found.' });
  }

  const providers = getUserProviderStatus(req.user.id);
  console.log(`  ✓ ${provider.toUpperCase()} credentials saved for user ${req.user.email}`);

  res.json({
    success: true,
    message: `${provider.toUpperCase()} credentials saved successfully.`,
    providers,
  });
}));

/**
 * POST /api/credentials/test
 * Test connection to a specific provider using the user's saved credentials
 */
app.post('/api/credentials/test', asyncHandler(async (req, res) => {
  const { provider } = req.body;

  if (!provider) {
    return res.status(400).json({ error: true, message: 'Provider is required.' });
  }

  const status = getUserProviderStatus(req.user.id);
  if (!status[provider]) {
    return res.json({
      success: false,
      message: `${provider.toUpperCase()} credentials are not configured. Please save credentials first.`,
    });
  }

  try {
    const userCreds = getUserProviderConfig(req.user.id, provider);
    let resourceCount = 0;
    let resourceType = '';

    // For now, test by attempting to use the provider module
    // The provider modules use environment variables, so we'd need to
    // temporarily set them. In production, you'd pass creds directly.
    switch (provider) {
      case 'aws': {
        const instances = await aws.getComputeInstances(req.user.id);
        resourceType = 'AWS EC2 instances';
        resourceCount = instances.length;
        break;
      }
      case 'azure': {
        const instances = await azure.getComputeInstances(req.user.id);
        resourceType = 'Azure VMs';
        resourceCount = instances.length;
        break;
      }
      case 'gcp': {
        const instances = await gcp.getComputeInstances(req.user.id);
        resourceType = 'GCP GCE instances';
        resourceCount = instances.length;
        break;
      }
      default:
        return res.status(400).json({ error: true, message: `Unknown provider: ${provider}` });
    }

    res.json({
      success: true,
      message: `✓ ${provider.toUpperCase()} credentials saved and validated. Connection will be active on next data refresh.`,
      resourceCount,
    });
  } catch (err) {
    res.json({
      success: false,
      message: `✗ Connection failed: ${err.message}`,
    });
  }
}));

/**
 * GET /api/compute?provider=aws|azure|gcp|all
 * List compute instances from the user's configured providers
 */
app.get('/api/compute', asyncHandler(async (req, res) => {
  const provider = (req.query.provider || 'all').toLowerCase();
  const results = [];

  const fetchers = {
    aws: () => aws.getComputeInstances(req.user.id),
    azure: () => azure.getComputeInstances(req.user.id),
    gcp: () => gcp.getComputeInstances(req.user.id),
  };

  if (provider === 'all') {
    const [awsData, azureData, gcpData] = await Promise.allSettled([
      aws.getComputeInstances(req.user.id),
      azure.getComputeInstances(req.user.id),
      gcp.getComputeInstances(req.user.id),
    ]);

    const errors = [];
    if (awsData.status === 'fulfilled') results.push(...awsData.value);
    else errors.push({ provider: 'aws', error: awsData.reason?.message });

    if (azureData.status === 'fulfilled') results.push(...azureData.value);
    else errors.push({ provider: 'azure', error: azureData.reason?.message });

    if (gcpData.status === 'fulfilled') results.push(...gcpData.value);
    else errors.push({ provider: 'gcp', error: gcpData.reason?.message });

    return res.json({ data: results, errors: errors.length > 0 ? errors : undefined });
  }

  if (fetchers[provider]) {
    const data = await fetchers[provider]();
    return res.json({ data });
  }

  res.status(400).json({ error: true, message: `Invalid provider: ${provider}. Use aws, azure, gcp, or all.` });
}));

/**
 * GET /api/storage?provider=aws|azure|gcp|all
 */
app.get('/api/storage', asyncHandler(async (req, res) => {
  const provider = (req.query.provider || 'all').toLowerCase();
  const results = [];

  const fetchers = {
    aws: () => aws.getStorageBuckets(req.user.id),
    azure: () => azure.getStorageBuckets(req.user.id),
    gcp: () => gcp.getStorageBuckets(req.user.id),
  };

  if (provider === 'all') {
    const [awsData, azureData, gcpData] = await Promise.allSettled([
      aws.getStorageBuckets(req.user.id),
      azure.getStorageBuckets(req.user.id),
      gcp.getStorageBuckets(req.user.id),
    ]);

    const errors = [];
    if (awsData.status === 'fulfilled') results.push(...awsData.value);
    else errors.push({ provider: 'aws', error: awsData.reason?.message });

    if (azureData.status === 'fulfilled') results.push(...azureData.value);
    else errors.push({ provider: 'azure', error: azureData.reason?.message });

    if (gcpData.status === 'fulfilled') results.push(...gcpData.value);
    else errors.push({ provider: 'gcp', error: gcpData.reason?.message });

    return res.json({ data: results, errors: errors.length > 0 ? errors : undefined });
  }

  if (fetchers[provider]) {
    const data = await fetchers[provider]();
    return res.json({ data });
  }

  res.status(400).json({ error: true, message: `Invalid provider: ${provider}. Use aws, azure, gcp, or all.` });
}));

/**
 * GET /api/network?provider=aws|azure|gcp|all
 */
app.get('/api/network', asyncHandler(async (req, res) => {
  const provider = (req.query.provider || 'all').toLowerCase();
  const results = [];

  const fetchers = {
    aws: () => aws.getNetworks(req.user.id),
    azure: () => azure.getNetworks(req.user.id),
    gcp: () => gcp.getNetworks(req.user.id),
  };

  if (provider === 'all') {
    const [awsData, azureData, gcpData] = await Promise.allSettled([
      aws.getNetworks(req.user.id),
      azure.getNetworks(req.user.id),
      gcp.getNetworks(req.user.id),
    ]);

    const errors = [];
    if (awsData.status === 'fulfilled') results.push(...awsData.value);
    else errors.push({ provider: 'aws', error: awsData.reason?.message });

    if (azureData.status === 'fulfilled') results.push(...azureData.value);
    else errors.push({ provider: 'azure', error: azureData.reason?.message });

    if (gcpData.status === 'fulfilled') results.push(...gcpData.value);
    else errors.push({ provider: 'gcp', error: gcpData.reason?.message });

    return res.json({ data: results, errors: errors.length > 0 ? errors : undefined });
  }

  if (fetchers[provider]) {
    const data = await fetchers[provider]();
    return res.json({ data });
  }

  res.status(400).json({ error: true, message: `Invalid provider: ${provider}. Use aws, azure, gcp, or all.` });
}));

/**
 * GET /api/summary
 */
app.get('/api/summary', asyncHandler(async (req, res) => {
  const [computeResult, storageResult, networkResult] = await Promise.allSettled([
    (async () => {
      const [a, az, g] = await Promise.allSettled([
        aws.getComputeInstances(req.user.id),
        azure.getComputeInstances(req.user.id),
        gcp.getComputeInstances(req.user.id),
      ]);
      return [
        ...(a.status === 'fulfilled' ? a.value : []),
        ...(az.status === 'fulfilled' ? az.value : []),
        ...(g.status === 'fulfilled' ? g.value : []),
      ];
    })(),
    (async () => {
      const [a, az, g] = await Promise.allSettled([
        aws.getStorageBuckets(req.user.id),
        azure.getStorageBuckets(req.user.id),
        gcp.getStorageBuckets(req.user.id),
      ]);
      return [
        ...(a.status === 'fulfilled' ? a.value : []),
        ...(az.status === 'fulfilled' ? az.value : []),
        ...(g.status === 'fulfilled' ? g.value : []),
      ];
    })(),
    (async () => {
      const [a, az, g] = await Promise.allSettled([
        aws.getNetworks(req.user.id),
        azure.getNetworks(req.user.id),
        gcp.getNetworks(req.user.id),
      ]);
      return [
        ...(a.status === 'fulfilled' ? a.value : []),
        ...(az.status === 'fulfilled' ? az.value : []),
        ...(g.status === 'fulfilled' ? g.value : []),
      ];
    })(),
  ]);

  const compute = computeResult.status === 'fulfilled' ? computeResult.value : [];
  const storage = storageResult.status === 'fulfilled' ? storageResult.value : [];
  const network = networkResult.status === 'fulfilled' ? networkResult.value : [];

  res.json({
    totalInstances: compute.length,
    runningInstances: compute.filter(c => c.status === 'running').length,
    stoppedInstances: compute.filter(c => c.status === 'stopped').length,
    storageBuckets: storage.length,
    networks: network.length,
    totalCost: [...compute, ...storage].reduce((sum, r) => sum + (r.cost || 0), 0),
    byProvider: {
      aws: {
        compute: compute.filter(c => c.provider === 'aws').length,
        storage: storage.filter(s => s.provider === 'aws').length,
        network: network.filter(n => n.provider === 'aws').length,
      },
      azure: {
        compute: compute.filter(c => c.provider === 'azure').length,
        storage: storage.filter(s => s.provider === 'azure').length,
        network: network.filter(n => n.provider === 'azure').length,
      },
      gcp: {
        compute: compute.filter(c => c.provider === 'gcp').length,
        storage: storage.filter(s => s.provider === 'gcp').length,
        network: network.filter(n => n.provider === 'gcp').length,
      },
    },
    providers: getUserProviderStatus(req.user.id),
  });
}));

// ─── Catch-all: serve index.html for SPA routing ───

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ─── Error Handler (must be last) ───────────────────

app.use(errorHandler);

// ─── Start Server ───────────────────────────────────

app.listen(config.port, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════╗');
  console.log('  ║       ☁️  CloudUnify Dashboard           ║');
  console.log('  ╠══════════════════════════════════════════╣');
  console.log(`  ║  Server:    http://localhost:${config.port}        ║`);
  console.log('  ║  Auth:      JWT (login required)         ║');
  console.log('  ║  Storage:   data/users.json              ║');
  console.log('  ╚══════════════════════════════════════════╝');
  console.log('');
});
