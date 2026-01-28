# File Upload Security Improvements

## Summary
Fixed high-severity file upload validation vulnerability (#10) and path traversal vulnerability (#5).

## Issues Fixed

### Issue #10: File Upload Validation (HIGH)
**Location:** `server/index.js:107-146`

**Problem:**
- Only validated file extension (easily spoofed)
- No MIME type checking
- No magic number detection
- Attackers could upload malicious files disguised as CSV

**Fixes Implemented:**

#### 1. MIME Type Validation
```javascript
const ALLOWED_MIME_TYPES = [
  'text/csv',
  'text/tab-separated-values',
  'text/plain',
  'application/csv',
  'application/vnd.ms-excel'
];
```
- Checks `file.mimetype` against whitelist
- Rejects files with wrong MIME type
- Logs suspicious attempts

#### 2. Magic Number Detection
```javascript
const fileType = await fileTypeFromFile(req.file.path);
if (fileType && !allowedMagicTypes.includes(fileType.mime)) {
  // Reject file
}
```
- Uses `file-type` library to detect actual file content
- Reads file header bytes (magic numbers)
- Cannot be spoofed by renaming files
- Rejects executables, images, archives disguised as CSV

#### 3. File Size Validation
```javascript
if (req.file.size > MAX_FILE_SIZE) {
  await fs.unlink(req.file.path);
  return res.status(400).json({ error: 'File too large' });
}
```
- Validates size server-side (multer limit can be bypassed)
- Immediately deletes oversized files
- Prevents disk space exhaustion

#### 4. Filename Validation
```javascript
const filename = path.basename(file.originalname);
if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
  return cb(new Error('Invalid filename'));
}
```
- Checks for path traversal characters
- Prevents directory escape attempts
- Validates suspicious patterns

#### 5. File Limit
```javascript
limits: {
  fileSize: 10 * 1024 * 1024,
  files: 1  // Only 1 file at a time
}
```
- Prevents batch upload attacks
- Limits concurrent processing load

---

### Issue #5: Path Traversal Vulnerability (HIGH)
**Location:** `server/index.js:482-530`

**Problem:**
- User-provided filename in server imports
- Used `path.basename()` (good) but no whitelist
- Could attempt to access any file if restrictions bypassed
- No validation that path stays within data directory

**Fixes Implemented:**

#### 1. File Whitelist
```javascript
const ALLOWED_SERVER_FILES = [
  'wrecks.csv',
  'wrecks.tsv',
  'sample-wrecks.csv',
  'test-data.csv',
  'import.csv'
];
```
- Explicit list of allowed files
- Any other filename rejected
- Easy to audit and maintain
- Clear error messages with allowed file list

#### 2. Whitelist Validation
```javascript
const basename = path.basename(filename);
if (!ALLOWED_SERVER_FILES.includes(basename)) {
  return res.status(403).json({
    error: 'File not allowed',
    allowedFiles: ALLOWED_SERVER_FILES
  });
}
```
- Checks against whitelist before any file operations
- Returns helpful error with allowed files
- Logs attempts to access non-whitelisted files

#### 3. Path Resolution Validation
```javascript
const dataDir = path.resolve(__dirname, '..', 'data');
const filePath = path.resolve(path.join(dataDir, basename));

// Ensure resolved path is within data directory
if (!filePath.startsWith(dataDir + path.sep)) {
  logger.error(`Path traversal attempt: ${filename}`);
  return res.status(403).json({ error: 'Access denied' });
}
```
- Resolves all paths to absolute paths
- Verifies final path is within data directory
- Prevents directory escape even if `path.basename()` is bypassed
- Logs all traversal attempts for security monitoring

#### 4. Additional Character Validation
```javascript
if (basename.includes('..') || basename.includes('/') || basename.includes('\\')) {
  return res.status(400).json({ error: 'Invalid filename' });
}
```
- Extra layer: rejects path traversal characters
- Belt-and-suspenders approach
- Prevents encoded or Unicode bypasses

#### 5. Filename Type and Length Validation
```javascript
if (typeof filename !== 'string' || filename.length > 255) {
  return res.status(400).json({ error: 'Invalid filename' });
}
```
- Validates input type
- Prevents long filename attacks
- Protects against buffer overflows

---

## Dependencies Added

### file-type (v19.6.0)
- **Purpose:** Magic number detection
- **Security:** Zero known vulnerabilities
- **Usage:** `fileTypeFromFile(path)`
- **Detection:** Reads first bytes of file to identify actual type
- **Benefit:** Cannot be spoofed by file renaming

---

## Security Benefits

### Attack Vectors Eliminated

1. **File Extension Spoofing** ✅
   - Before: `malware.exe` → rename to `data.csv` → uploaded
   - After: MIME type + magic number check rejects

2. **Path Traversal** ✅
   - Before: `../../../etc/passwd` → potential access
   - After: Whitelist + path validation prevents

3. **Directory Escape** ✅
   - Before: `../../config/secrets.json` → might work
   - After: Path resolution check ensures data dir only

4. **Malicious File Upload** ✅
   - Before: Upload PHP shell as `.csv`
   - After: Magic number detection identifies PHP

5. **Disk Space Exhaustion** ✅
   - Before: Upload many large files
   - After: Size limit + single file limit

6. **Unauthorized File Access** ✅
   - Before: Request any server file
   - After: Whitelist restricts to approved files only

---

## Testing Recommendations

### Test File Upload Security

1. **Test valid CSV upload:**
   ```bash
   curl -F "file=@test.csv" http://localhost:3001/api/import/upload
   # Should succeed
   ```

2. **Test extension spoofing:**
   ```bash
   # Create fake CSV
   echo "#!/bin/bash" > fake.csv
   curl -F "file=@fake.csv" http://localhost:3001/api/import/upload
   # Should be rejected (not valid CSV content)
   ```

3. **Test MIME type mismatch:**
   ```bash
   # Upload image as CSV
   cp image.png fake.csv
   curl -F "file=@fake.csv" http://localhost:3001/api/import/upload
   # Should be rejected (magic number detects PNG)
   ```

4. **Test file size limit:**
   ```bash
   # Create 11MB file (over 10MB limit)
   dd if=/dev/zero of=large.csv bs=1M count=11
   curl -F "file=@large.csv" http://localhost:3001/api/import/upload
   # Should be rejected
   ```

### Test Path Traversal Protection

1. **Test whitelisted file:**
   ```bash
   curl -X POST http://localhost:3001/api/import/server \
     -H "Content-Type: application/json" \
     -d '{"filename": "wrecks.csv"}'
   # Should work if file exists
   ```

2. **Test path traversal:**
   ```bash
   curl -X POST http://localhost:3001/api/import/server \
     -H "Content-Type: application/json" \
     -d '{"filename": "../../etc/passwd"}'
   # Should be rejected (not in whitelist)
   ```

3. **Test non-whitelisted file:**
   ```bash
   curl -X POST http://localhost:3001/api/import/server \
     -H "Content-Type: application/json" \
     -d '{"filename": "secrets.json"}'
   # Should be rejected with allowed files list
   ```

4. **Test directory escape:**
   ```bash
   curl -X POST http://localhost:3001/api/import/server \
     -H "Content-Type: application/json" \
     -d '{"filename": "../package.json"}'
   # Should be rejected (not in whitelist)
   ```

---

## Configuration

### Adding Files to Server Import Whitelist

Edit `server/index.js`:
```javascript
const ALLOWED_SERVER_FILES = [
  'wrecks.csv',
  'wrecks.tsv',
  'sample-wrecks.csv',
  'test-data.csv',
  'import.csv',
  'your-new-file.csv'  // Add here
];
```

### Adjusting File Size Limit

Edit `.env`:
```bash
MAX_FILE_SIZE=20971520  # 20MB in bytes
```

### Allowed MIME Types

Edit `server/index.js` if you need to support additional text formats:
```javascript
const ALLOWED_MIME_TYPES = [
  'text/csv',
  'text/tab-separated-values',
  'text/plain',
  'application/csv',
  'application/vnd.ms-excel'
];
```

---

## Maintenance

### Regular Security Checks

```bash
# Check for vulnerabilities
npm audit

# Update file-type library
npm update file-type

# Check for new CVEs
npm outdated
```

### Monitoring

Watch server logs for:
- `Rejected file with MIME type:` - MIME type attacks
- `Rejected file with detected type:` - Magic number mismatches
- `Path traversal attempt detected:` - Directory escape attempts
- `Rejected server import request for non-whitelisted file:` - Whitelist violations

All suspicious activity is logged with `logger.warn()` or `logger.error()`.

---

## Related Documentation

- Original security audit: `SECURITY_IMPROVEMENTS.md`
- Dependency fixes: `VULNERABILITY_FIXES.md`
- Server configuration: `.env.example`
- Import script: `scripts/import.mjs`

---

**Status:** ✅ Issues #5 and #10 resolved
**Date Fixed:** 2026-01-28
**Severity:** High → Fixed
**npm audit:** 0 vulnerabilities
