# Password Change Session Invalidation

## Overview

This feature automatically logs out all devices/sessions when a user changes their password. This is a critical security feature that ensures that if a password is compromised or changed, all existing sessions on other devices are immediately invalidated.

## How It Works

### 1. Database Schema

A new field `passwordChangedAt` has been added to the `User` model:

```prisma
model User {
  // ... other fields
  passwordChangedAt DateTime? // Timestamp when password was last changed
  // ... other fields
}
```

- `null` for users who haven't changed their password since this feature was added
- Set to current timestamp whenever password is changed

### 2. Password Change Process

When a password is changed (via `/api/auth/change-password` or admin update via `/api/users/[id]`):

1. Password is hashed and updated in database
2. **`passwordChangedAt` is set to current timestamp**
3. This timestamp is stored in the database

### 3. JWT Token Validation

NextAuth uses JWT strategy. The JWT callback now:

1. **On Login**: Stores `passwordChangedAt` timestamp in the JWT token
2. **On Each Request**: Compares token's `passwordChangedAt` with database's `passwordChangedAt`
3. **If Mismatch**: Returns `null` to invalidate the session

### 4. Session Invalidation

When the JWT callback returns `null`:
- The session callback also returns `null`
- NextAuth treats this as an invalid session
- User is automatically logged out
- They must log in again with the new password

## Implementation Details

### Files Modified

1. **`prisma/schema.prisma`**
   - Added `passwordChangedAt DateTime?` field to User model

2. **`pages/api/auth/change-password.ts`**
   - Sets `passwordChangedAt: new Date()` when password is changed

3. **`pages/api/users/[id].ts`**
   - Sets `passwordChangedAt: new Date()` when admin changes user password

4. **`pages/api/auth/[...nextauth].ts`**
   - JWT callback stores `passwordChangedAt` in token on login
   - JWT callback validates `passwordChangedAt` on each request
   - Session callback handles null token (invalidated session)

## Security Benefits

1. **Immediate Invalidation**: All sessions are invalidated instantly when password changes
2. **No Manual Logout Required**: Users don't need to manually log out from other devices
3. **Compromise Protection**: If password is compromised and changed, attacker's sessions are invalidated
4. **Multi-Device Security**: Works across all devices (desktop, mobile, tablets)

## User Experience

### When User Changes Their Own Password

1. User changes password via `/admin/profile`
2. Success message: "Password changed successfully! You will be logged out. Please log in again with your new password."
3. After 2 seconds, user is automatically logged out
4. User must log in again with new password
5. **All other devices are also logged out** (they'll be logged out on next request)

### When Admin Changes User Password

1. Admin changes user's password via `/admin/users`
2. User's `passwordChangedAt` is updated
3. **All of that user's sessions on all devices are invalidated**
4. User must log in again with new password on all devices

## Migration Required

After deploying this feature, you need to run a migration:

```bash
npx prisma migrate dev --name add_password_changed_at
```

This will:
- Add `passwordChangedAt` column to `users` table
- Set it to `NULL` for existing users (they'll get a timestamp on first password change)

## Testing

### Test Scenario 1: User Changes Own Password

1. Log in on Device A (e.g., desktop)
2. Log in on Device B (e.g., mobile) - keep both sessions active
3. On Device A, change password
4. Device A: Should be logged out after 2 seconds
5. Device B: Should be logged out on next request (refresh page or make API call)

### Test Scenario 2: Admin Changes User Password

1. User logs in on multiple devices
2. Admin changes user's password via `/admin/users`
3. All user's sessions should be invalidated
4. User must log in again on all devices

### Test Scenario 3: Normal Login (No Password Change)

1. User logs in
2. User makes requests (no password change)
3. Session should remain valid
4. No unexpected logouts

## Edge Cases Handled

1. **Old Users**: Users who haven't changed password since feature was added have `passwordChangedAt = null`
   - Token stores `null`
   - Database has `null`
   - Comparison works correctly

2. **First Password Change**: When user changes password for first time after feature deployment
   - `passwordChangedAt` is set from `null` to timestamp
   - All existing sessions are invalidated

3. **Multiple Password Changes**: Each password change updates the timestamp
   - All sessions issued before the latest change are invalidated
   - Only the most recent session (if any) remains valid

4. **Token Refresh**: NextAuth automatically refreshes tokens
   - On token refresh, `passwordChangedAt` is re-validated
   - Invalid tokens are caught immediately

## Performance Considerations

- **Database Query**: One additional query per JWT validation (checks `passwordChangedAt`)
- **Impact**: Minimal - query is indexed and fast
- **Optimization**: Query only selects `passwordChangedAt` field, not entire user record

## Troubleshooting

### Users Not Being Logged Out

1. Check if `passwordChangedAt` is being set in database
2. Verify JWT callback is checking the timestamp
3. Check browser console for errors
4. Verify NextAuth session is using JWT strategy (not database sessions)

### Unexpected Logouts

1. Check if password was changed recently
2. Verify `passwordChangedAt` in database matches token
3. Check for timezone issues (timestamps are in UTC)

### Migration Issues

1. Ensure migration ran successfully: `npx prisma migrate status`
2. Verify column exists: `npx prisma studio` → Check `users` table
3. Regenerate Prisma client: `npx prisma generate`

## Future Enhancements

Potential improvements:
1. **Session Management UI**: Show active sessions and allow manual logout
2. **Device Tracking**: Track which device each session is from
3. **Notification**: Email notification when password is changed
4. **Session History**: Log when sessions are invalidated due to password change

