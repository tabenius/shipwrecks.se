# User Authentication

## Demo Accounts

All demo accounts use the password: **`demo123`**

| Username | Display Name | Group | Password |
|----------|--------------|-------|----------|
| diver1 | Anna Lindqvist | group-sweden-divers | demo123 |
| diver2 | Erik Johansson | group-sweden-divers | demo123 |
| solo | Maria Svensson | group-solo | demo123 |

## Password Security

Passwords are now stored as bcrypt hashes (NOT plaintext):
- **Salt rounds:** 10
- **Format:** `$2b$10$...` (bcrypt hash)
- **Secure:** Cannot be reverse-engineered
- **Verification:** Use `bcrypt.compare()` to validate

## Creating New Users

### Method 1: Command Line
```bash
npm run create-user -- <username> <password> [displayName] [groupId]
```

**Example:**
```bash
npm run create-user -- admin SecurePass123 "Admin User" "group-admin"
```

### Method 2: Interactive Mode
```bash
npm run create-user
```

Then follow the prompts.

### Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

## Verifying Passwords

Test if a password is correct:
```bash
npm run verify-password -- <username> <password>
```

**Example:**
```bash
npm run verify-password -- diver1 demo123
# ✅ Password verified for user "diver1"
```

## User Data Format

```json
{
  "id": "user-xxx",
  "username": "lowercase-username",
  "passwordHash": "$2b$10$...",
  "displayName": "Display Name",
  "groupId": "group-xxx",
  "createdAt": "2026-01-28T..."
}
```

### Fields
- **id**: Unique identifier (generated automatically)
- **username**: Lowercase, minimum 3 characters
- **passwordHash**: bcrypt hash (never store plaintext!)
- **displayName**: Full name for UI display
- **groupId**: User's group for shared notes
- **createdAt**: ISO timestamp (optional)

## Authentication Implementation

### Server-Side

**Import bcrypt:**
```javascript
import bcrypt from 'bcrypt';
```

**Verify password on login:**
```javascript
import usersData from './data/users.json' assert { type: 'json' };

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  const user = usersData.find(u => u.username === username.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Success - create session/JWT
  res.json({
    success: true,
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      groupId: user.groupId
    }
  });
});
```

### Client-Side

**Never send password hashes to client!**

Only send safe user data:
```javascript
{
  id: user.id,
  username: user.username,
  displayName: user.displayName,
  groupId: user.groupId
}
```

## Security Best Practices

### ✅ DO
- Use bcrypt for password hashing
- Validate password strength
- Use HTTPS in production
- Implement rate limiting on login
- Use httpOnly cookies for sessions
- Never log passwords
- Clear sessions on logout

### ❌ DON'T
- Store plaintext passwords
- Send password hashes to client
- Use weak hashing (MD5, SHA1)
- Allow weak passwords
- Store passwords in localStorage
- Expose user IDs in URLs

## Migration from Plaintext

If you have old plaintext passwords, use the create-user script to re-hash them:

```bash
# For each user with plaintext password
npm run create-user -- username newpassword "Display Name" "group-id"
```

The script will update existing users or create new ones.

## Troubleshooting

### "Password verification failed"
- Ensure password is correct
- Check that passwordHash field exists (not password)
- Verify bcrypt is installed: `npm list bcrypt`

### "User not found"
- Usernames are case-insensitive
- Check spelling
- Ensure users.json is valid JSON

### "Invalid password format"
- Password must meet requirements (8+ chars, mixed case, number)
- No special requirements beyond basic security

## Production Deployment

### Environment Variables
```bash
# Session secret for JWT/cookies
SESSION_SECRET=your-random-secret-key

# Password policy
MIN_PASSWORD_LENGTH=12
REQUIRE_SPECIAL_CHARS=true
```

### Additional Security
1. **Rate Limiting**: Max 5 login attempts per minute
2. **Account Lockout**: After 5 failed attempts
3. **Password Reset**: Email-based reset flow
4. **2FA**: Consider adding two-factor authentication
5. **Session Timeout**: Auto-logout after 30 minutes inactive
6. **Password Expiry**: Force password change every 90 days

## Related Files

- `scripts/create-user.mjs` - User creation utility
- `scripts/verify-password.mjs` - Password verification utility
- `src/data/users.json` - User database (bcrypt hashes)
- `server/index.js` - Authentication endpoints (to be implemented)

---

**Security Notice:** This is a demo application. In production:
- Use a proper database (not JSON files)
- Implement session management
- Add CSRF protection
- Use environment variables for secrets
- Enable HTTPS only
- Implement audit logging
