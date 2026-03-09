

## Plan: Add Staff Role with Scanner-Only Access

### Overview
Add a "staff" role so staff members can log in and only access the ticket scanner. When either admin or staff scans a ticket, it syncs — the ticket is marked as used for both.

### 1. Database Migration
- Add `'staff'` to the `app_role` enum: `ALTER TYPE public.app_role ADD VALUE 'staff';`
- Add RLS policy on `tickets` table allowing staff to SELECT scanned tickets (for recent scans list)
- No other table changes needed — the `validate-ticket` edge function uses the service role key, bypassing RLS

### 2. Update Edge Function (`validate-ticket`)
- Change the admin-only check to accept both `admin` and `staff` roles
- Check `has_role(userId, 'admin')` OR `has_role(userId, 'staff')`

### 3. Update Auth Hook (`useAuth.tsx`)
- Add `isStaff` boolean to the context alongside `isAdmin`
- Add a `resolveStaffStatus` check (or combine into a single role-resolver)
- Expose `isStaff` so components can conditionally render

### 4. Update Login Page (`LoginPage.tsx`)
- After login, redirect to `/admin` if admin, or `/staff` if staff role
- Same login form, different redirect based on role

### 5. Create Staff Scanner Page (`StaffScannerPage.tsx`)
- New route `/staff` with a clean, modern scanner-only UI
- Reuse the same scanner logic from AdminDashboard (camera + manual code input)
- Calls the same `validate-ticket` edge function
- Shows scan results + recent scans list
- No access to events, bookings, or event management
- Auth guard: must be staff or admin

### 6. Update App Router (`App.tsx`)
- Add `/staff` route pointing to `StaffScannerPage`

### 7. Update Admin Dashboard
- Auth guard: allow admin only (unchanged, staff redirected to `/staff`)
- Both admin and staff call the same edge function, so scans sync automatically

### Key Detail: Scan Sync
Both roles hit the same `validate-ticket` edge function which atomically marks tickets as scanned in the `tickets` table. No additional sync logic needed — it's the same database row.

