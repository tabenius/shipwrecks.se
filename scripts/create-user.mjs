#!/usr/bin/env node

/**
 * Create User Account Utility
 *
 * Generates user accounts with bcrypt-hashed passwords for secure authentication.
 *
 * Usage:
 *   npm run create-user -- <username> <password> [displayName] [groupId]
 *   npm run create-user -- diver1 SecurePass123 "Anna Lindqvist" "group-sweden-divers"
 *
 * Or interactive mode:
 *   npm run create-user
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// bcrypt salt rounds (10 is standard, higher = more secure but slower)
const SALT_ROUNDS = 10;

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function error(message) {
  log(`❌ ERROR: ${message}`, 'red');
  process.exit(1);
}

function success(message) {
  log(`✅ ${message}`, 'green');
}

function warning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

// Generate unique user ID
function generateUserId() {
  return `user-${crypto.randomBytes(8).toString('hex')}`;
}

// Validate password strength
function validatePassword(password) {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  return { valid: true };
}

// Hash password with bcrypt
async function hashPassword(password) {
  return await bcrypt.hash(password, SALT_ROUNDS);
}

// Create user object
async function createUser(username, password, displayName, groupId) {
  // Validate inputs
  if (!username || username.length < 3) {
    error('Username must be at least 3 characters');
  }

  if (!password) {
    error('Password is required');
  }

  // Validate password strength
  const passwordValidation = validatePassword(password);
  if (!passwordValidation.valid) {
    error(passwordValidation.message);
  }

  // Hash password
  log('\nHashing password...', 'cyan');
  const passwordHash = await hashPassword(password);

  // Create user object
  const user = {
    id: generateUserId(),
    username: username.toLowerCase().trim(),
    passwordHash, // bcrypt hash
    displayName: displayName || username,
    groupId: groupId || 'group-default',
    createdAt: new Date().toISOString()
  };

  return user;
}

// Read existing users
function readUsers() {
  const usersPath = path.join(__dirname, '..', 'src', 'data', 'users.json');

  try {
    const content = fs.readFileSync(usersPath, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    error(`Failed to read users file: ${err.message}`);
  }
}

// Write users
function writeUsers(users) {
  const usersPath = path.join(__dirname, '..', 'src', 'data', 'users.json');

  try {
    fs.writeFileSync(usersPath, JSON.stringify(users, null, 2));
    success(`Users file updated: ${usersPath}`);
  } catch (err) {
    error(`Failed to write users file: ${err.message}`);
  }
}

// Interactive mode
async function interactiveMode() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const question = (prompt) => new Promise((resolve) => {
    rl.question(prompt, resolve);
  });

  log('\n👤 Interactive User Creation Mode\n', 'bright');

  const username = await question('Username (min 3 chars): ');
  const password = await question('Password (min 8 chars, mixed case + number): ');
  const displayName = await question('Display Name (optional): ');
  const groupId = await question('Group ID (optional, default: group-default): ');

  rl.close();

  return { username, password, displayName, groupId };
}

// Main function
async function main() {
  log('\n🔐 User Account Creation Utility\n', 'bright');

  const args = process.argv.slice(2);

  let username, password, displayName, groupId;

  if (args.length === 0) {
    // Interactive mode
    const inputs = await interactiveMode();
    username = inputs.username;
    password = inputs.password;
    displayName = inputs.displayName;
    groupId = inputs.groupId;
  } else if (args.length >= 2) {
    // Command line mode
    [username, password, displayName, groupId] = args;
  } else {
    log('Usage:', 'cyan');
    log('  npm run create-user -- <username> <password> [displayName] [groupId]');
    log('  npm run create-user  # Interactive mode\n');
    log('Examples:', 'cyan');
    log('  npm run create-user -- diver1 SecurePass123 "Anna Lindqvist" "group-sweden-divers"');
    log('  npm run create-user -- admin MyAdmin123');
    process.exit(0);
  }

  // Create user
  const user = await createUser(username, password, displayName, groupId);

  // Read existing users
  const users = readUsers();

  // Check for duplicate username
  const existingUser = users.find(u => u.username === user.username);
  if (existingUser) {
    warning(`User "${username}" already exists. Updating...`);
    const index = users.findIndex(u => u.username === user.username);
    users[index] = { ...existingUser, ...user, updatedAt: new Date().toISOString() };
  } else {
    users.push(user);
  }

  // Write users file
  writeUsers(users);

  // Display summary
  log('\n📊 User Created:', 'bright');
  console.log(JSON.stringify({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    groupId: user.groupId,
    passwordHash: `${user.passwordHash.substring(0, 20)}...`
  }, null, 2));

  log('\n✨ User creation complete!\n', 'green');
  log('⚠️  IMPORTANT: The plain password is NOT stored. Users must remember their passwords.', 'yellow');
  log('   To verify: npm run verify-password -- <username> <password>\n', 'cyan');
}

main().catch(err => {
  error(err.message);
});
