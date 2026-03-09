

# Rebuild QR Code Ticket System

## Root Cause

The edge function works fine -- tested with a real ticket code and got 200 OK. The problems are:

1. **Ticket creation fails silently for some bookings** -- the `tickets` table INSERT works, but the `.select("ticket_code")` after insert fails because anon/unauthenticated users don't have SELECT permission on tickets (RLS only allows admin SELECT). This means `ticketCodes` is empty, so no QR codes in emails.
2. **Admin clicks booking IDs** thinking they're ticket codes -- bookings with empty `tickets[]` have no codes to click, so admin types booking ID prefixes manually.
3. **Error handling** in the admin dashboard shows generic "Erreur de connexion" instead of the actual error from the edge function.

## Plan (3 changes)

### 1. Fix Ticket Creation -- Move to Edge Function (server-side)
**File:** `supabase/functions/send-booking-confirmation/index.ts`

Instead of creating tickets client-side (where RLS blocks the SELECT), create tickets inside the edge function using the service role client. The flow becomes:
- Client inserts booking + calls `send-booking-confirmation` with booking details
- Edge function creates tickets using service role (bypasses RLS), gets ticket codes reliably
- Edge function sends email with QR codes

**File:** `src/pages/EventDetailPage.tsx`
- Remove client-side ticket insert logic
- Remove `ticket_codes` from the function invoke body
- Let the edge function handle ticket creation + email sending

### 2. Rewrite Validate-Ticket Edge Function
**File:** `supabase/functions/validate-ticket/index.ts`

Clean rewrite:
- Accept `ticket_code` string, trim and lowercase
- Simple exact match query on `tickets` table (no prefix matching complexity)
- If not found, return 404 with clear message
- If already scanned, return scanned info
- If valid, mark as scanned atomically
- Return attendee + event details

### 3. Fix Admin Dashboard Error Handling + Scanner UX
**File:** `src/pages/AdminDashboard.tsx`

- Fix `validateTicketCode` to properly extract error message from edge function response (handle both `error` object and `data` with error field)
- When clicking a ticket code in bookings list, pass the FULL ticket code (already works, but add copy-to-clipboard)
- Show "Aucun ticket" for bookings with empty tickets array with explanation

## Technical Details

- Tickets table RLS allows INSERT for anyone but SELECT only for admin -- this is why `.select("ticket_code")` fails client-side for anon users
- The fix moves ticket creation to the edge function where service role bypasses RLS
- No database migration needed -- schema is correct
- QR codes encode raw 32-char hex ticket codes (per user preference)
- Both customer + admin emails will be sent (per user preference)

