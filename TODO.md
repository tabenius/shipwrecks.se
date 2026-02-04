# Swedish Shipwreck Explorer - TODO List

**Generated:** 2026-02-03
**Last Updated:** After authentication middleware implementation

---

## 🔴 CRITICAL PRIORITY (Security & Functionality Blockers)

### 1. ~~Admin Authentication Missing~~ ✅ COMPLETED
- **Severity:** HIGH - Security Issue
- **Status:** ✅ FIXED
- **File:** `server/index.js:112-142`
- **Resolution:**
  - Created `requireAdmin` middleware checking `user.is_admin`
  - Applied to `/api/payments/stats` endpoint (line 471)
  - Applied to `/api/import/server` endpoint (line 857)

### 2. ~~Frontend Authentication Integration~~ ✅ COMPLETED
- **Severity:** HIGH - Functionality Blocker
- **Status:** ✅ FIXED
- **Files:** `src/hooks/useAuth.js`, `src/components/LoginModal.jsx`, `server/index.js`
- **Resolution:**
  - Created `useAuth` hook for session management with auto-logout
  - Created `LoginModal` component for login UI
  - Added `/api/auth/login` endpoint with bcrypt password verification
  - Added `/api/auth/me` endpoint for session validation
  - Frontend now authenticates against server API
  - Session persists in localStorage with 30-min timeout

### 3. ~~Database Schema Migration Status~~ ✅ COMPLETED
- **Severity:** HIGH - Deployment Blocker
- **Status:** ✅ FIXED
- **Files:** `database/init/03-features.sql`, `database/init/04-revisions.sql`, `database/init/05-fix-missing.sql`
- **Resolution:**
  - Created fix migration `05-fix-missing.sql` for missing columns
  - User ran SQL commands directly via Docker exec
  - All schema elements now present in database
  - Verified with `npm run verify-schema`

---

## 🟡 HIGH PRIORITY (User-Facing Features)

### 4. ~~Tide Information~~ ✅ COMPLETED
- **Severity:** MEDIUM - Missing Feature
- **Status:** ✅ IMPLEMENTED
- **Files:**
  - `server/services/weather.js` - `getTideForLocation()` with nearest station detection
  - `server/index.js` - Tide API endpoints (`/api/tide/:wreckId`, `/api/tide/coords/:lat/:lon`)
  - `src/components/TideWidget.jsx` - Tide display component
  - `src/App.jsx` - State management and TideWidget integration
  - `src/i18n/translations.js` - EN/SV translations for tide UI
- **Features:**
  - Fetches water level from nearest SMHI tide station
  - Displays station name and distance
  - Loading and error states handled
  - Integrated in wreck detail sidebar

### 5. ~~Print CSS Not Implemented~~ ✅ COMPLETED
- **Severity:** LOW - UX Enhancement
- **Status:** ✅ IMPLEMENTED
- **Files:** `/src/styles/print.css`
- **Features:**
  - Hides navigation, buttons, map in print ✓
  - Shows only wreck details ✓
  - Optimized typography for print ✓
  - Handles images correctly (avoid page breaks) ✓
  - Print header with "Swedish Shipwreck Explorer - Wreck Report" ✓
  - Imported in `src/main.jsx` ✓

### 6. ~~Route Planning UI Incomplete~~ ✅ MOSTLY COMPLETE
- **Severity:** MEDIUM - Partial Implementation
- **Status:** ✅ Feature complete
- **Current State:**
  - Route API endpoints exist ✓
  - Route planning mode toggle exists ✓
  - Route visualization on map (polyline) ✓
  - Distance calculation display ✓
  - Waypoint optimization algorithm ✓
  - Save route UI ✓
  - Load saved routes UI ✓
  - Export route as GPX ✓
- **Files:** `src/App.jsx` (route planning section)
- **Resolution:** All route planning features implemented

### 7. ~~External Resources UI~~ ✅ COMPLETED
- **Severity:** LOW - Feature Enhancement
- **Status:** ✅ IMPLEMENTED
- **Files:**
  - `server/index.js` - PUT `/api/wrecks/:id/external-resources` endpoint
  - `src/App.jsx` - Full UI for external images and documentation links
  - `src/i18n/translations.js` - EN/SV translations
- **Features:**
  - Add external images with URL, title, source
  - Display external images with thumbnails
  - Add documentation links with URL, title, type (article/video/website)
  - Display documentation links with type labels
  - Remove external images and documentation links
  - URL validation on frontend and backend

---

## 🟢 MEDIUM PRIORITY (Quality & Robustness)

### 8. GPX Validation Enhancement
- **Severity:** LOW - Quality Improvement
- **Status:** Basic validation exists, needs enhancement
- **Plan Reference:** Phase 4.1 (plan file lines 303-398)
- **File:** `server/gpx.js` (lines 202-224)
- **Enhancements Needed:**
  - Check XML declaration
  - Validate GPX namespace (must be GPX 1.1)
  - Validate coordinate ranges (-90 to 90 lat, -180 to 180 lon)
  - Check balanced tags
  - Better error messages with specific issues
  - Return waypoint count in validation
- **Estimated Effort:** 3-4 hours

### 9. File Upload Error Handling Enhancement
- **Severity:** LOW - UX Improvement
- **Status:** Basic error handling exists, needs improvement
- **Plan Reference:** Phase 4.2 (plan file lines 400-563)
- **File:** `server/index.js` (multer configuration and import endpoints)
- **Enhancements Needed:**
  - Enhanced multer fileFilter with descriptive errors
  - Magic number detection for MIME type verification
  - Better error messages with help text
  - Structured error responses with codes
- **Current Issues:**
  - Generic error messages
  - No MIME type verification beyond extension
  - No file size hints in error messages
- **Estimated Effort:** 4-5 hours

### 10. Project.md Documentation Update
- **Severity:** MEDIUM - Documentation Debt
- **Status:** Partially updated, missing revision system docs
- **Plan Reference:** Phase 1.1 (plan file lines 20-38)
- **Current State:**
  - PostgreSQL mentioned ✓
  - Docker mentioned ✓
  - Missing: Revision system documentation
  - Missing: Backend architecture section
  - Missing: Authentication & authorization section
  - Missing: API documentation section
- **File:** `Project.md`
- **Sections to Add:**
  - Backend Architecture (Express, repositories pattern)
  - Authentication & Authorization (users, groups, visibility)
  - Revision System (immutable audit trail)
  - API Endpoints (comprehensive list)
- **Estimated Effort:** 3-4 hours

---

## 🔵 LOW PRIORITY (Nice to Have)

### 11. ~~Weather Cache Cleanup~~ ✅ COMPLETED
- **Severity:** LOW - Performance/Storage
- **Status:** ✅ IMPLEMENTED
- **Files:** `server/index.js`, `server/services/weather.js`
- **Implementation:**
  - Periodic cleanup job runs every hour via `setInterval`
  - Initial cleanup runs 5 minutes after server start
  - Cleanup timer cleared on graceful shutdown
  - Logs number of expired entries removed

### 12. ~~Rate Limiting for Weather API~~ ✅ COMPLETED
- **Severity:** LOW - API Protection
- **Status:** ✅ IMPLEMENTED
- **Files:** `server/index.js`
- **Implementation:**
  - Installed `express-rate-limit` package
  - 30 requests per minute per user/IP
  - Applied to all weather and tide endpoints
  - Returns friendly error message with retry hint
  - Uses user ID if authenticated, IP otherwise

### 13. GPX Import Base-Only Mode
- **Severity:** LOW - Future Feature
- **Status:** Placeholder exists, not implemented
- **File:** `server/scripts/import-gpx.js`
- **Issue:** Cannot replace base wrecks while keeping revisions
- **Blocker:** Database schema has `ON DELETE CASCADE` constraint
- **Fix Required:**
  - Change `wreck_revisions.wreck_id` to nullable, OR
  - Change FK constraint to `ON DELETE SET NULL`
  - Update import script to handle orphaned revisions
  - Re-link revisions to new wrecks by matching name/coordinates
- **Use Case:** Re-importing official dataset without losing user contributions
- **Estimated Effort:** 6-8 hours (includes schema migration)

### 14. Materialized Views for Performance
- **Severity:** LOW - Optimization
- **Status:** Not implemented
- **Plan Reference:** Mentioned in performance considerations (REVISIONS.md line 385)
- **Issue:** Computing wreck current state is expensive for frequently accessed wrecks
- **Fix:** Create materialized view for wreck current states
- **Refresh Strategy:** On-demand or periodic refresh
- **Impact:** Faster reads for popular wrecks, slower writes
- **Estimated Effort:** 4-5 hours

### 15. Revision Archival Strategy
- **Severity:** LOW - Long-term Maintenance
- **Status:** Not implemented
- **Plan Reference:** REVISIONS.md line 384
- **Issue:** Revisions table will grow indefinitely
- **Fix Options:**
  - Archive old inactive revisions to separate table
  - Archive revisions older than N years
  - Compress old revisions
- **When Needed:** When `wreck_revisions` table > 1M rows
- **Estimated Effort:** 6-8 hours

---

## 📋 TESTING CHECKLIST

### Required Before Production
- [ ] Verify all database migrations applied
- [ ] Test authentication flow end-to-end
- [ ] Test revision system with multiple users
- [ ] Test weather caching and expiration
- [ ] Test route planning with 10+ waypoints
- [ ] Test GPX import with invalid files
- [ ] Test file upload with wrong formats
- [ ] Load test with 1000+ wrecks (clustering performance)
- [ ] Cross-browser testing (Chrome, Firefox, Safari)
- [ ] Mobile responsiveness testing
- [ ] Print layout testing

### Security Testing
- [ ] Test admin endpoints without admin role
- [ ] Test modification endpoints without authentication
- [ ] Test SQL injection in all inputs
- [ ] Test XSS in note/description fields
- [ ] Test CORS with unauthorized origins
- [ ] Test file upload with malicious files
- [ ] Test GPX XML injection attacks

---

## 📊 SUMMARY STATISTICS

**Total Items:** 15
- **Completed:** 9 (60%)
- **Remaining:** 6 (40%)

**Completed Items:**
1. ✅ Admin authentication
2. ✅ Frontend authentication integration
3. ✅ Database schema migration
4. ✅ Tide information
5. ✅ Print CSS
6. ✅ Route planning UI
7. ✅ External resources UI
8. ✅ Weather cache cleanup
9. ✅ Rate limiting

**All critical and high-priority issues resolved!**

**Remaining Items (Medium/Low Priority):**
- GPX validation enhancement
- File upload error handling enhancement
- Project.md documentation update
- GPX import base-only mode
- Materialized views
- Revision archival strategy

---

## 🎯 RECOMMENDED IMPLEMENTATION ORDER

### Phase 1: Critical Fixes ✅ COMPLETE
1. ~~Verify database schema migrations applied~~
2. ~~Implement admin authentication middleware~~
3. ~~Implement frontend authentication integration~~
4. ~~Test end-to-end authentication flow~~

### Phase 2: High-Value Features ✅ COMPLETE
5. ~~Complete route planning UI~~
6. ~~Implement tide information~~
7. ~~Add print CSS~~
8. ~~Complete external resources UI~~

### Phase 3: Quality Improvements ⏳ PARTIALLY COMPLETE
9. Enhance GPX validation
10. Enhance file upload error handling
11. Update Project.md documentation
12. ~~Implement rate limiting~~

### Phase 4: Optimizations (Future)
13. ~~Weather cache cleanup~~
14. GPX import base-only mode
15. Materialized views
16. Revision archival strategy

---

## 📝 NOTES

- **GPX Import Modes:** Script now has 3 modes (full-clean, append, base-only). Base-only blocked by schema constraints.
- **Authentication:** Middleware implemented server-side but frontend integration pending.
- **Feature Completeness:** Most backend infrastructure complete, frontend integration varies by feature.
- **Performance:** Marker clustering implemented and working well.
- **Documentation:** Code has good inline comments, but high-level architecture docs incomplete.
- **Frontend Modularization:** App.jsx has been partially modularized:
  - `src/i18n/translations.js` - Internationalization strings
  - `src/hooks/useAuth.js` - Authentication state management
  - `src/components/LoginModal.jsx` - Login modal component
  - `src/utils/config.js` - App configuration (API URL, timeouts)
  - `src/utils/distance.js` - Distance calculation utilities
  - `src/utils/format.js` - Formatting utilities (year, depth)

---

## 🔗 RELATED DOCUMENTS

- `/home/xyzzy/.claude/plans/valiant-juggling-sifakis.md` - Original feature implementation plan
- `server/REVISIONS.md` - Revision system documentation
- `Project.md` - Project overview (needs updates)
- `SECURITY_IMPROVEMENTS.md` - Security fixes implemented
- `LOCALSTORAGE_SECURITY.md` - LocalStorage security issues and fixes
