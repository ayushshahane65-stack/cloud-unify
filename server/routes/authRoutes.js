/* ===================================================
   CloudUnify — Authentication Routes
   =================================================== */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { config } = require('../config');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();
const USERS_FILE = path.join(__dirname, '..', '..', 'data', 'users.json');

// ─── Helpers ────────────────────────────────────────

function loadUsers() {
  try {
    const data = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    config.jwtSecret,
    { expiresIn: '7d' }
  );
}

function generateId() {
  return 'user_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

// ─── POST /api/auth/register ────────────────────────

router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  // Validation
  if (!name || !email || !password) {
    return res.status(400).json({
      error: true,
      message: 'Name, email, and password are required.',
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      error: true,
      message: 'Password must be at least 6 characters.',
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      error: true,
      message: 'Please enter a valid email address.',
    });
  }

  const users = loadUsers();

  // Check for duplicate email
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({
      error: true,
      message: 'An account with this email already exists.',
    });
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);

  // Create user
  const newUser = {
    id: generateId(),
    name: name.trim(),
    email: email.toLowerCase().trim(),
    hashedPassword,
    credentials: {
      aws: { accessKeyId: '', secretAccessKey: '', region: 'us-east-1' },
      azure: { tenantId: '', clientId: '', clientSecret: '', subscriptionId: '' },
      gcp: { projectId: '', credentialsPath: '' },
    },
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  saveUsers(users);

  // Generate token
  const token = generateToken(newUser);

  console.log(`  ✓ New user registered: ${newUser.email} (${newUser.id})`);

  res.status(201).json({
    success: true,
    message: 'Account created successfully!',
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
    },
  });
}));

// ─── POST /api/auth/login ───────────────────────────

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      error: true,
      message: 'Email and password are required.',
    });
  }

  const users = loadUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());

  if (!user) {
    return res.status(401).json({
      error: true,
      message: 'Invalid email or password.',
    });
  }

  const isMatch = await bcrypt.compare(password, user.hashedPassword);
  if (!isMatch) {
    return res.status(401).json({
      error: true,
      message: 'Invalid email or password.',
    });
  }

  const token = generateToken(user);

  console.log(`  ✓ User logged in: ${user.email}`);

  res.json({
    success: true,
    message: 'Login successful!',
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  });
}));

// ─── GET /api/auth/me ───────────────────────────────

router.get('/me', (req, res) => {
  // This route needs the auth middleware to populate req.user
  // But since auth routes are skipped, we verify manually here
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: true, message: 'Not authenticated.' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwtSecret);

    const users = loadUsers();
    const user = users.find(u => u.id === decoded.id);

    if (!user) {
      return res.status(404).json({ error: true, message: 'User not found.' });
    }

    // Return user info with provider connection status
    const providerStatus = {
      aws: !!(user.credentials.aws.accessKeyId && user.credentials.aws.secretAccessKey),
      azure: !!(user.credentials.azure.tenantId && user.credentials.azure.clientId && user.credentials.azure.clientSecret && user.credentials.azure.subscriptionId),
      gcp: !!(user.credentials.gcp.projectId && user.credentials.gcp.credentialsPath),
    };

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        providers: providerStatus,
      },
    });
  } catch {
    return res.status(401).json({ error: true, message: 'Invalid or expired token.' });
  }
});

// ─── POST /api/auth/forgot-password ─────────────────
// Showcase endpoint — demonstrates the flow without actually sending emails

router.post('/forgot-password', asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      error: true,
      message: 'Email is required.',
    });
  }

  const users = loadUsers();
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());

  // Always return success to avoid email enumeration
  // In a real app, we'd send a reset link via email
  console.log(`  ⚠ Password reset requested for: ${email} ${user ? '(found)' : '(not found)'}`);

  res.json({
    success: true,
    message: 'If an account exists with that email, a password reset link has been sent. Check your inbox.',
  });
}));

module.exports = router;
