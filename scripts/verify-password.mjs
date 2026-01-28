#!/usr/bin/env node

/**
 * Verify Password Utility
 *
 * Verifies a user's password against the stored bcrypt hash.
 *
 * Usage:
 *   npm run verify-password -- <username> <password>
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Color codes
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Read users
function readUsers() {
  const usersPath = path.join(__dirname, '..', 'src', 'data', 'users.json');

  try {
    const content = fs.readFileSync(usersPath, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    log(`❌ Failed to read users file: ${err.message}`, 'red');
    process.exit(1);
  }
}

// Main
async function main() {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    log('Usage:', 'cyan');
    log('  npm run verify-password -- <username> <password>');
    log('\nExample:');
    log('  npm run verify-password -- diver1 demo123');
    process.exit(0);
  }

  const [username, password] = args;

  // Read users
  const users = readUsers();

  // Find user
  const user = users.find(u => u.username === username.toLowerCase());

  if (!user) {
    log(`❌ User "${username}" not found`, 'red');
    process.exit(1);
  }

  // Check if using old plaintext password format
  if (user.password && !user.passwordHash) {
    log(`⚠️  User "${username}" is using old plaintext password format!`, 'red');
    log(`   Run: npm run create-user -- ${username} <new-password>`, 'cyan');
    process.exit(1);
  }

  // Verify password
  try {
    const isValid = await bcrypt.compare(password, user.passwordHash);

    if (isValid) {
      log(`✅ Password verified for user "${username}"`, 'green');
      process.exit(0);
    } else {
      log(`❌ Invalid password for user "${username}"`, 'red');
      process.exit(1);
    }
  } catch (err) {
    log(`❌ Error verifying password: ${err.message}`, 'red');
    process.exit(1);
  }
}

main();
