/* ===================================================
   CloudUnify — Error Handling Middleware
   =================================================== */

/**
 * Maps known SDK error codes to user-friendly messages.
 */
const SDK_ERROR_MAP = {
  // AWS errors
  'AuthFailure': 'AWS authentication failed. Check your Access Key and Secret Key.',
  'UnauthorizedAccess': 'AWS credentials do not have sufficient permissions.',
  'InvalidClientTokenId': 'AWS Access Key ID is invalid.',
  'SignatureDoesNotMatch': 'AWS Secret Access Key is invalid.',
  'RequestLimitExceeded': 'AWS API rate limit exceeded. Try again shortly.',
  'OptInRequired': 'AWS region is not enabled for your account.',

  // Azure errors
  'AuthenticationError': 'Azure authentication failed. Check your Service Principal credentials.',
  'AuthorizationFailed': 'Azure credentials do not have sufficient permissions.',
  'SubscriptionNotFound': 'Azure Subscription ID is invalid or inaccessible.',
  'InvalidAuthenticationToken': 'Azure authentication token is invalid or expired.',

  // GCP errors
  'UNAUTHENTICATED': 'GCP authentication failed. Check your Service Account JSON file.',
  'PERMISSION_DENIED': 'GCP credentials do not have sufficient permissions.',
  'NOT_FOUND': 'GCP project not found. Check your Project ID.',

  // Generic
  'ENOTFOUND': 'Network error — could not reach the cloud provider. Check your internet connection.',
  'ECONNREFUSED': 'Connection refused by cloud provider.',
  'ETIMEDOUT': 'Connection to cloud provider timed out.',
};

/**
 * Extract a user-friendly error message from an SDK error.
 */
function getFriendlyMessage(err) {
  // Check AWS error code
  if (err.Code && SDK_ERROR_MAP[err.Code]) return SDK_ERROR_MAP[err.Code];
  // Check Azure error code
  if (err.code && SDK_ERROR_MAP[err.code]) return SDK_ERROR_MAP[err.code];
  // Check GCP status
  if (err.status && SDK_ERROR_MAP[err.status]) return SDK_ERROR_MAP[err.status];
  // Check generic system errors
  if (err.errno && SDK_ERROR_MAP[err.errno]) return SDK_ERROR_MAP[err.errno];
  if (err.code && SDK_ERROR_MAP[err.code]) return SDK_ERROR_MAP[err.code];

  return null;
}

/**
 * Express error-handling middleware.
 * Must have 4 parameters so Express recognizes it as an error handler.
 */
function errorHandler(err, req, res, _next) {
  // Log detailed error server-side
  console.error('─── API Error ───────────────────────────');
  console.error(`  Path:     ${req.method} ${req.originalUrl}`);
  console.error(`  Message:  ${err.message}`);
  if (err.code) console.error(`  Code:     ${err.code}`);
  if (err.statusCode) console.error(`  Status:   ${err.statusCode}`);
  console.error('─────────────────────────────────────────');

  const friendlyMessage = getFriendlyMessage(err);
  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    error: true,
    message: friendlyMessage || 'An unexpected error occurred while communicating with the cloud provider.',
    code: err.code || err.Code || 'UNKNOWN_ERROR',
    // Never expose raw error details or stack traces to the client
  });
}

/**
 * Wraps async route handlers so thrown errors are forwarded to Express error middleware.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { errorHandler, asyncHandler };
