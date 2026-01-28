# Security Improvements - Issues #4 and #16

This document summarizes the security fixes and improvements made to the Shipwreck Explorer application.

## Issues Fixed

### 1. Issue #16: Insecure Random Number Generation (FIXED)

**Location:** `server/index.js:84`

**Problem:**
- Used `Math.random()` for file upload naming, which is not cryptographically secure
- Predictable filenames could lead to collision attacks
- Date.now() provides only 1000 values per second

**Fix:**
```javascript
// BEFORE
const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);

// AFTER
const uniqueSuffix = crypto.randomBytes(16).toString('hex');
```

**Impact:**
- Files now have cryptographically secure random names
- 128-bit randomness (16 bytes) provides 2^128 possible values
- Eliminates collision attack vectors

---

### 2. Issue #4: Unsanitized JSON Import (FIXED)

**Location:** `src/App.jsx:846-915`

**Problem:**
- Parsed user-uploaded JSON without validation
- Arbitrary theme values could break UI
- Coordinates could be malformed, causing crashes
- No sanitization of string inputs
- Potential for XSS and injection attacks

**Fix:**
Created comprehensive validation utility (`src/utils/validation.js`) that:

1. **Whitelists allowed values:**
   - Themes: light, dark, solarizedLight, etc.
   - Languages: en, sv
   - Views: map, list
   - Filters: all, starred, withNotes, withoutNotes
   - Map layers: satellite, street, terrain, etc.

2. **Validates coordinates:**
   - Latitude: -90 to 90
   - Longitude: -180 to 180

3. **Validates years:**
   - Range: 1000-9999 (reasonable historical range)

4. **Validates depth:**
   - Range: 0 to 12000 meters (max ocean depth)

5. **Sanitizes strings:**
   - Removes null bytes and control characters
   - Enforces maximum lengths (1000-5000 chars depending on field)
   - Trims whitespace

6. **Limits array sizes:**
   - Max 10,000 wrecks per import
   - Max 20 images per wreck

**Impact:**
- Prevents malicious data injection
- Provides clear error messages to users
- Validates all data before processing
- Prevents memory exhaustion attacks

---

## Additional Improvements

### 3. Debug Logging System (NEW)

**Files Created:**
- `src/utils/logger.js` - Client-side logger
- Server-side logger added to `server/index.js`

**Features:**

#### Server-side:
```javascript
const DEBUG = process.env.DEBUG === 'true';
logger.debug(...args)  // Only logs when DEBUG=true
logger.info(...args)   // Always logs
logger.warn(...args)   // Always logs
logger.error(...args)  // Always logs
```

#### Client-side:
```javascript
// Checks VITE_DEBUG env var or localStorage('DEBUG')
logger.debug(...args)  // Only logs when debug enabled
logger.info(...args)   // Always logs
logger.warn(...args)   // Always logs
logger.error(...args)  // Always logs
```

**Benefits:**
- Removes sensitive data from production logs
- Toggle debug mode without code changes
- Browser console remains clean in production
- Easy debugging during development

**Usage:**
```bash
# Server: Add to .env
DEBUG=true

# Client: In browser console
localStorage.setItem('DEBUG', 'true')
```

---

### 4. Improved Error Handling (ENHANCED)

**Locations:** `src/App.jsx` (JSON and CSV import functions)

**Improvements:**

1. **JSON Import:**
   - Validates before processing
   - Shows first 5 validation errors
   - Success message with import count
   - Clear error messages with fix suggestions

2. **CSV Import:**
   - Better error messages
   - Success confirmation with count
   - Validation for minimum rows
   - Catches parsing errors

**Examples:**
```javascript
// Success message
alert(`Import successful! Imported 47 wreck(s).`);

// Validation error
alert(`Import validation failed:

Invalid theme: hacker. Allowed: light, dark, solarizedLight...
Invalid latitude 95.123
Wreck 42: Invalid depth -500

... and 3 more errors

Please check your import file.`);

// Parse error
alert(`Import failed: Unexpected token in JSON at position 123

Please ensure the file is valid JSON.`);
```

---

## Files Created/Modified

### Created:
1. `src/utils/logger.js` - Debug logging utility
2. `src/utils/validation.js` - Import data validation (288 lines)
3. `.env.example` - Environment variable documentation
4. `SECURITY_IMPROVEMENTS.md` - This file

### Modified:
1. `server/index.js`
   - Added crypto import
   - Fixed random number generation
   - Added logger utility
   - Replaced console.* with logger.*

2. `src/App.jsx`
   - Added logger and validation imports
   - Rewrote importData() with validation
   - Improved CSV import error handling
   - Replaced console.log with logger.debug

3. `README.md`
   - Added "Debug Logging" section
   - Usage instructions for debug mode

---

## Testing Recommendations

### Test Insecure Randomness Fix:
```bash
# Upload multiple files and verify unique names
curl -F "file=@test.csv" http://localhost:3001/api/upload
# Check uploads/ folder for cryptographically random filenames
```

### Test JSON Validation:
1. Try importing JSON with invalid theme
2. Try importing JSON with coordinates outside valid ranges
3. Try importing JSON with malicious strings
4. Try importing JSON with >10,000 wrecks
5. Verify proper error messages shown to user

### Test Debug Logging:
```bash
# Server
DEBUG=true npm run server
# Should see [DEBUG] messages

DEBUG=false npm run server
# Should NOT see [DEBUG] messages, only [INFO], [WARN], [ERROR]

# Client
localStorage.setItem('DEBUG', 'true')
# Refresh page, import CSV, should see debug logs

localStorage.setItem('DEBUG', 'false')
# Refresh page, import CSV, should NOT see debug logs
```

---

## Security Impact Summary

| Issue | Severity | Status | Impact |
|-------|----------|--------|--------|
| Insecure randomness (#16) | LOW | ✅ FIXED | File collisions prevented |
| Unsanitized JSON import (#4) | HIGH | ✅ FIXED | Injection attacks prevented |
| Excessive logging | MEDIUM | ✅ FIXED | Data leakage prevented |
| Poor error handling | MEDIUM | ✅ FIXED | Better user experience |

---

## Next Steps

The following critical issues from the original audit still need attention:

1. **CRITICAL: Plaintext password storage** - Issue #1
2. **HIGH: Missing Git API endpoints** - Issue #2
3. **HIGH: Incomplete payment logic** - Issue #3
4. **HIGH: Unvalidated file paths** - Issue #5
5. **HIGH: Plaintext localStorage** - Issue #7
6. **HIGH: File upload validation** - Issue #10

Consider addressing these in priority order.
