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

### 3. Database Schema Migration Status ⚠️ ACTION REQUIRED
- **Severity:** HIGH - Deployment Blocker
- **Files:** `database/init/03-features.sql`, `database/init/04-revisions.sql`
- **Issue:** ❌ VERIFIED: 16 schema elements missing from database
- **Verification Completed:** ✅ Run `npm run verify-schema` to check status
- **Missing Elements:**
  - 4 tables: `images`, `weather_cache`, `route_plans`, `wreck_revisions`
  - 5 columns: `groups.owner_id`, `wrecks.starred`, `wrecks.note_visibility`, `wrecks.external_images`, `wrecks.documentation_links`
  - 3 views: `wrecks_with_revisions`, `wreck_revision_counts`, `route_plans_with_wrecks`
  - 4 functions: `get_wreck_current_value`, `get_wreck_notes`, `is_wreck_starred`, `update_modified_column`
- **Fix Required (User Must Run):**
  ```bash
  docker exec shipwrecks-db psql -U shipwrecks -d shipwrecks -f /docker-entrypoint-initdb.d/03-features.sql
  docker exec shipwrecks-db psql -U shipwrecks -d shipwrecks -f /docker-entrypoint-initdb.d/04-revisions.sql
  cd server && npm run verify-schema  # Verify migrations applied
  ```
- **Impact:** Weather, routes, revisions, and external resources features won't work until migrations applied
- **Status:** Pending user action (Docker permissions required)

---

## 🟡 HIGH PRIORITY (User-Facing Features)

### 4. Tide Information Not Implemented
- **Severity:** MEDIUM - Missing Feature
- **Status:** Planned but not implemented
- **Plan Reference:** Phase 2.3 (plan file lines 155-173)
- **Files to Create/Modify:**
  - Extend `server/services/weather.js` with `getTideForLocation()`
  - Update `server/index.js` with tide endpoint
  - Update `src/App.jsx` to display tide data in Sidebar
- **SMHI API:** `https://opendata-download-ocobs.smhi.se/api/version/latest/parameter/2/station/{station}/period/latest-day/data.json`
- **Cache TTL:** 24 hours (longer than weather)
- **Estimated Effort:** 4-6 hours

### 5. Print CSS Not Implemented
- **Severity:** LOW - UX Enhancement
- **Status:** Print button exists but no print-specific styling
- **Plan Reference:** Phase 3.3 (plan file lines 217-253)
- **Files to Create:**
  - `/src/styles/print.css` with @media print rules
  - Import in `index.html` or `src/App.jsx`
- **Requirements:**
  - Hide navigation, buttons, map in print
  - Show only wreck details
  - Optimize typography for print
  - Handle images correctly (avoid page breaks)
- **Estimated Effort:** 2-3 hours

### 6. Route Planning UI Incomplete
- **Severity:** MEDIUM - Partial Implementation
- **Status:** Backend complete, frontend partially implemented
- **Current State:**
  - Route API endpoints exist ✓
  - Route planning mode toggle exists ✓
  - Missing: Route visualization on map (polyline)
  - Missing: Distance calculation display
  - Missing: Waypoint optimization algorithm
  - Missing: Save route UI
  - Missing: Load saved routes UI
  - Missing: Export route as GPX
- **Files to Modify:** `src/App.jsx` (route planning section)
- **Plan Reference:** Phase 3.2 (plan file lines 175-216)
- **Estimated Effort:** 8-10 hours

### 7. External Resources UI Incomplete
- **Severity:** LOW - Feature Enhancement
- **Status:** State variables exist, UI partially implemented
- **Current State:**
  - Backend endpoint exists ✓
  - Database columns exist ✓
  - Frontend state variables exist ✓
  - Missing: Full UI for adding/displaying external images
  - Missing: Full UI for adding/displaying documentation links
- **Files to Modify:** `src/App.jsx` (external resources section)
- **Plan Reference:** Phase 3.4 (plan file lines 254-299)
- **Estimated Effort:** 4-6 hours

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

### 11. Weather Cache Cleanup
- **Severity:** LOW - Performance/Storage
- **Status:** Cache table exists, no automatic cleanup
- **Issue:** Expired weather cache entries never removed
- **Fix Options:**
  - Add periodic cleanup job (cron or pg_cron)
  - Add cleanup on query (delete expired entries before SELECT)
  - Add TTL with PostgreSQL extension
- **File:** `server/services/weather.js` or new cron job
- **Estimated Effort:** 2-3 hours

### 12. Rate Limiting for Weather API
- **Severity:** LOW - API Protection
- **Status:** No rate limiting implemented
- **Issue:** SMHI API could be overused
- **Plan Reference:** Mentioned in architectural decisions
- **Fix:** Implement rate limiting middleware (30 req/min per user)
- **Library:** `express-rate-limit`
- **Files:** `server/index.js`
- **Estimated Effort:** 2 hours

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
- **Critical:** 3 (20%)
- **High:** 4 (27%)
- **Medium:** 3 (20%)
- **Low:** 5 (33%)

**Estimated Total Effort:** 60-80 hours

**Blocking Issues (Must Fix Before Production):**
1. Admin authentication missing
2. Frontend authentication integration
3. Database schema migration verification

**Quick Wins (High Value, Low Effort):**
- Print CSS (2-3 hours, improves UX)
- Rate limiting (2 hours, improves API protection)
- Weather cache cleanup (2-3 hours, prevents storage bloat)

---

## 🎯 RECOMMENDED IMPLEMENTATION ORDER

### Phase 1: Critical Fixes (Week 1)
1. Verify database schema migrations applied
2. Implement admin authentication middleware
3. Implement frontend authentication integration
4. Test end-to-end authentication flow

### Phase 2: High-Value Features (Week 2-3)
5. Complete route planning UI
6. Implement tide information
7. Add print CSS
8. Complete external resources UI

### Phase 3: Quality Improvements (Week 4)
9. Enhance GPX validation
10. Enhance file upload error handling
11. Update Project.md documentation
12. Implement rate limiting

### Phase 4: Optimizations (Future)
13. Weather cache cleanup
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
