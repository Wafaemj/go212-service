

## Plan: Secure Hidden Routes for Admin & Staff

### Problem
The `/login`, `/admin`, and `/staff` routes use predictable, easily guessable paths. Anyone can navigate to `/login` and attempt to access the system.

### Solution
Replace all three routes with obscure, hard-to-guess paths while keeping all existing UI/UX and functionality identical.

**New route mapping:**
- `/login` → `/go212-auth-x9k4m` (obscure login path)
- `/admin` → `/go212-panel-r7w2q` (obscure admin dashboard path)
- `/staff` → `/go212-scan-v3h8p` (obscure staff scanner path)

### Changes Required

**1. `src/App.tsx`** — Update all three `<Route path="...">` entries to use the new obscure paths.

**2. `src/pages/LoginPage.tsx`** — Update navigation targets from `/admin` → new admin path, `/staff` → new staff path.

**3. `src/pages/AdminDashboard.tsx`** — Update the auth guard redirect from `/login` → new login path.

**4. `src/pages/StaffScannerPage.tsx`** — Update the auth guard redirect from `/login` → new login path.

**5. `src/hooks/useAuth.tsx`** — No changes needed (no route references).

**6. `src/components/Navbar.tsx`** — No changes needed (no links to login/admin/staff).

### Security Notes
- The paths are intentionally random-looking strings that cannot be guessed
- Server-side auth guards remain in place — even if someone discovers the path, they still need valid credentials and the correct role
- No links to these routes exist anywhere in the public UI
- This is security through obscurity as an **additional layer** on top of the existing role-based auth

