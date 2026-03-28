/* ===================================================
   CloudUnify — Configuration & Credential Loader
   =================================================== */

const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const USERS_FILE = path.join(__dirname, '..', 'data', 'users.json');

const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  jwtSecret: process.env.JWT_SECRET || 'cloudunify_jwt_secret_key_change_in_production_' + Date.now(),
};

// ─── Per-User Credential Helpers ────────────────────

/**
 * Load all users from the JSON store.
 */
function loadUsers() {
  try {
    const data = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

/**
 * Save users back to the JSON store.
 */
function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
}

/**
 * Get a user by ID.
 */
function getUserById(userId) {
  const users = loadUsers();
  return users.find(u => u.id === userId) || null;
}

/**
 * Get credentials for a specific provider for a user.
 */
function getUserProviderConfig(userId, provider) {
  const user = getUserById(userId);
  if (!user || !user.credentials) return null;
  return user.credentials[provider] || null;
}

/**
 * Check if a specific provider has been configured for a user.
 */
function isUserProviderConfigured(userId, provider) {
  const creds = getUserProviderConfig(userId, provider);
  if (!creds) return false;

  switch (provider) {
    case 'aws':
      return !!(creds.accessKeyId && creds.secretAccessKey);
    case 'azure':
      return !!(creds.tenantId && creds.clientId && creds.clientSecret && creds.subscriptionId);
    case 'gcp':
      return !!(creds.projectId && creds.credentialsPath);
    default:
      return false;
  }
}

/**
 * Get provider status for a user.
 */
function getUserProviderStatus(userId) {
  return {
    aws: isUserProviderConfigured(userId, 'aws'),
    azure: isUserProviderConfigured(userId, 'azure'),
    gcp: isUserProviderConfigured(userId, 'gcp'),
  };
}

/**
 * Update a user's credentials for a provider.
 */
function updateUserCredentials(userId, provider, credentials) {
  const users = loadUsers();
  const userIndex = users.findIndex(u => u.id === userId);
  if (userIndex === -1) return false;

  if (!users[userIndex].credentials) {
    users[userIndex].credentials = {
      aws: { accessKeyId: '', secretAccessKey: '', region: 'us-east-1' },
      azure: { tenantId: '', clientId: '', clientSecret: '', subscriptionId: '' },
      gcp: { projectId: '', credentialsPath: '' },
    };
  }

  users[userIndex].credentials[provider] = { ...users[userIndex].credentials[provider], ...credentials };
  saveUsers(users);
  return true;
}

module.exports = {
  config,
  getUserById,
  getUserProviderConfig,
  isUserProviderConfigured,
  getUserProviderStatus,
  updateUserCredentials,
  loadUsers,
  saveUsers,
};
