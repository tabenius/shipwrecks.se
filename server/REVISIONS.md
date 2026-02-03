# Wreck Revisions System

## Overview

The revisions system implements an immutable audit trail for all wreck data changes. Instead of updating or deleting wreck data directly, all modifications are stored as **revisions** that are linked to users and groups.

## Key Concepts

### Immutability
- Original wreck data in the `wrecks` table is **never modified** after creation
- All changes are stored as separate records in the `wreck_revisions` table
- This provides a complete history of all modifications

### Revision Types

1. **field_edit** - Change to a wreck field (name, year, depth, coordinates, description, miscellaneous)
2. **note_add** - Add or update a note
3. **note_delete** - Delete a note
4. **image_add** - Add an image
5. **image_delete** - Remove an image
6. **star_toggle** - Star or unstar a wreck
7. **visibility_change** - Change note visibility (public/private/group)

### Soft Deletes
- Revisions are never hard-deleted
- Setting `is_active = FALSE` effectively "undoes" a revision
- Users can reactivate their own revisions

## Database Schema

### wreck_revisions table

```sql
CREATE TABLE wreck_revisions (
    id SERIAL PRIMARY KEY,
    wreck_id VARCHAR(255) REFERENCES wrecks(id),
    user_id VARCHAR(255) REFERENCES users(id),
    group_id VARCHAR(255) REFERENCES groups(id),
    revision_type VARCHAR(50),
    changes JSONB,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN
);
```

### Changes JSONB Format

**field_edit:**
```json
{
  "field": "name",
  "old_value": "Old Name",
  "new_value": "New Name"
}
```

**note_add:**
```json
{
  "note": "This is a note about the wreck",
  "visibility": "private"
}
```

**image_add:**
```json
{
  "image_url": "data:image/png;base64,...",
  "image_name": "photo.jpg"
}
```

**image_delete:**
```json
{
  "image_revision_id": 123
}
```

**star_toggle:**
```json
{
  "starred": true
}
```

## API Endpoints

### Get wrecks with revisions
```
GET /api/wrecks
GET /api/wrecks/with-revisions
```

Returns all wrecks with their revisions array included.

### Get wreck current state
```
GET /api/wrecks/:id/current-state?userId=<user_id>
```

Returns a single wreck with all revisions applied, showing the current effective state.

Response includes:
- All original wreck fields (with revisions applied)
- `revisions` array with full revision history
- `computed` object with:
  - `notes` - all visible notes
  - `images` - all active images
  - `starred` - star status for the user
  - `noteVisibility` - current note visibility

### Get revision history
```
GET /api/wrecks/:id/revisions
```

Query parameters:
- `includeInactive` - Include deactivated revisions
- `revisionType` - Filter by type (field_edit, note_add, etc.)
- `userId` - Filter by user

### Get revision statistics
```
GET /api/wrecks/:id/revisions/stats
```

Returns:
- `active_count` - Number of active revisions
- `total_count` - Total number of revisions (including inactive)
- `last_revision_at` - Timestamp of most recent revision
- `contributor_count` - Number of unique users who contributed

### Create revisions

**Edit a field:**
```
POST /api/wrecks/:id/revisions/field-edit
Content-Type: application/json

{
  "userId": "user-uuid",
  "groupId": "group-uuid",  // optional
  "field": "name",
  "oldValue": "Old Name",
  "newValue": "New Name",
  "comment": "Fixed typo"  // optional
}
```

**Add a note:**
```
POST /api/wrecks/:id/revisions/note
Content-Type: application/json

{
  "userId": "user-uuid",
  "groupId": "group-uuid",  // optional
  "note": "This is my note",
  "visibility": "private",  // private, public, or group
  "comment": "Added research notes"  // optional
}
```

**Toggle star:**
```
POST /api/wrecks/:id/revisions/star
Content-Type: application/json

{
  "userId": "user-uuid",
  "starred": true
}
```

**Add an image:**
```
POST /api/wrecks/:id/revisions/image
Content-Type: application/json

{
  "userId": "user-uuid",
  "imageUrl": "data:image/jpeg;base64,...",
  "imageName": "wreck-photo.jpg"
}
```

**Delete an image:**
```
DELETE /api/wrecks/:id/revisions/image/:revisionId
Content-Type: application/json

{
  "userId": "user-uuid",
  "comment": "Duplicate image"  // optional
}
```

### Undo/Redo revisions

**Deactivate (undo):**
```
POST /api/revisions/:id/deactivate
Content-Type: application/json

{
  "userId": "user-uuid"
}
```

**Reactivate (redo):**
```
POST /api/revisions/:id/reactivate
Content-Type: application/json

{
  "userId": "user-uuid"
}
```

Note: Users can only deactivate/reactivate their own revisions.

### Get user's revision history
```
GET /api/users/:userId/revisions?limit=50&offset=0
```

Returns all revisions created by a user across all wrecks.

## Helper Functions

### SQL Functions

**get_wreck_current_value(wreck_id, field)**
```sql
SELECT get_wreck_current_value('wreck-123', 'name');
```

Returns the current effective value for a field after applying all revisions.

**get_wreck_notes(wreck_id, user_id, include_private)**
```sql
SELECT * FROM get_wreck_notes('wreck-123', 'user-456', false);
```

Returns all visible notes for a wreck, respecting visibility permissions.

**is_wreck_starred(wreck_id, user_id)**
```sql
SELECT is_wreck_starred('wreck-123', 'user-456');
```

Returns whether a wreck is starred by a specific user.

## Frontend Integration

### Loading wrecks

Frontend should use the standard `/api/wrecks` endpoint, which now returns wrecks with revisions:

```javascript
const response = await fetch(`${API_URL}/api/wrecks`);
const wrecks = await response.json();

// Each wreck has a 'revisions' array
wrecks.forEach(wreck => {
  console.log(`${wreck.name} has ${wreck.revisions?.length || 0} revisions`);
});
```

### Creating a revision (example: editing name)

```javascript
const response = await fetch(`${API_URL}/api/wrecks/${wreckId}/revisions/field-edit`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userId: currentUser.id,
    field: 'name',
    oldValue: wreck.name,
    newValue: newName,
    comment: 'Updated wreck name'
  })
});

const revision = await response.json();
```

### Computing current state

The frontend can compute the current state by applying revisions in order:

```javascript
function applyRevisions(wreck) {
  const state = { ...wreck };

  wreck.revisions?.forEach(revision => {
    if (revision.revision_type === 'field_edit') {
      state[revision.changes.field] = revision.changes.new_value;
    }
    // ... handle other revision types
  });

  return state;
}
```

Or use the dedicated endpoint:

```javascript
const response = await fetch(`${API_URL}/api/wrecks/${wreckId}/current-state?userId=${userId}`);
const currentState = await response.json();

// currentState.computed.notes - all visible notes
// currentState.computed.images - all active images
// currentState.computed.starred - star status for user
```

## Benefits

### Audit Trail
- Complete history of all changes
- Know who changed what and when
- Can revert to any previous state

### Conflict Resolution
- Multiple users can edit different fields without conflicts
- Changes from different users are simply added as revisions
- No "last writer wins" problem

### User Attribution
- Every change is linked to a user
- Can show contribution statistics
- Can filter changes by user or group

### Soft Deletes
- Accidental changes can be undone
- Deleted content can be recovered
- Users control their own revision history

### Data Integrity
- Original data never corrupted
- Can validate revision integrity
- Can detect unauthorized modifications

## Migration

### From localStorage to revisions

When migrating from localStorage-based edits:

1. Create initial revisions for any user-modified data
2. Store original values in `old_value`
3. Store modified values in `new_value`
4. Attribute to the current user

### From direct updates to revisions

When migrating from direct database updates:

1. Stop using UPDATE/DELETE on wrecks table
2. Create revisions for all changes instead
3. Frontend applies revisions to compute current state
4. Original wreck data becomes immutable baseline

## Best Practices

1. **Always include userId** when creating revisions
2. **Add meaningful comments** for non-obvious changes
3. **Use specific revision types** rather than generic ones
4. **Check permissions** before creating revisions
5. **Validate field names** in field_edit revisions
6. **Sanitize user input** in note content
7. **Keep changes JSONB small** - don't store large binary data
8. **Use pagination** when fetching large revision histories

## Performance Considerations

- Revisions table will grow over time
- Index on `wreck_id` for fast lookups
- Index on `created_at` for chronological queries
- Index on `is_active` for filtering active revisions
- Consider archiving old inactive revisions
- Use materialized views for frequently accessed computed states

## Security

- Users can only deactivate their own revisions
- Check visibility permissions when returning notes
- Validate all field names against allowed fields
- Sanitize all user input before storing in JSONB
- Rate limit revision creation to prevent abuse
- Log all revision operations for security auditing
