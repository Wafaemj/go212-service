

## Problem

1. Login page exposes a signup form -- security risk since admin account already exists
2. After successful login, admin gets stuck because `checkAdmin` runs in a `setTimeout` (race condition) -- `isAdmin` is still `false` when the dashboard redirect check fires
3. Login page doesn't auto-redirect if the user is already authenticated as admin

## Plan

### 1. Fix auth race condition in `src/hooks/useAuth.tsx`
- Remove `setTimeout` wrapper around `checkAdmin` in `onAuthStateChange` -- instead, call it directly and await it before setting `loading = false`
- Remove `signUp` method entirely from the context (no more public signups)
- Ensure `loading` stays `true` until both session AND admin check are complete

### 2. Rebuild `src/pages/LoginPage.tsx` as admin-only login
- Remove the entire signup tab/form (Tabs, TabsList, TabsTrigger for signup, signup form)
- Keep only the email + password login form
- Add a `useEffect` that redirects to `/admin` if user is already authenticated and `isAdmin` is true
- Show a loading spinner while auth state is resolving
- Make it visually modern: clean card with gradient accent, lock icon, no distractions

### 3. Harden `src/pages/AdminDashboard.tsx` redirect logic
- The existing `useEffect` redirect already checks `!user || !isAdmin` -- this will work correctly once the race condition is fixed
- No structural changes needed, just benefits from the auth fix

### Files to modify
- `src/hooks/useAuth.tsx` -- fix race condition, remove signUp
- `src/pages/LoginPage.tsx` -- remove signup, add auto-redirect, modernize

