

# Complete QR Ticket System: Resend Email + Camera Scanner

## Current State
- Edge functions `send-booking-confirmation` and `validate-ticket` already exist with full logic
- Scanner tab exists in admin dashboard but only has manual text input (no camera)
- `RESEND_API_KEY` is **not configured** — emails won't send without it
- Ticket validation logic (one-time scan, atomic guard) is already implemented

## What Needs to Happen

### 1. Add RESEND_API_KEY Secret
The email function already uses Resend but the API key isn't set. You'll need a Resend account (https://resend.com) to get an API key. I'll use the secrets tool to prompt you.

### 2. Add Camera-Based QR Scanner to Admin Dashboard
Install `html5-qrcode` library to enable device camera scanning in the Scanner tab:
- Add a "Scan avec caméra" toggle button
- When active, open camera feed and auto-detect QR codes
- On detection, automatically call `validate-ticket` edge function
- Show result overlay (green = valid, red = already scanned/fake)
- Auto-close camera after successful scan

### 3. Minor UX Improvements to Scanner
- Show more ticket details in scan results (email, phone, venue, city)
- Add visual feedback with animations for scan results
- Keep both manual input and camera modes available

## Files to Edit

| File | Action |
|------|--------|
| `src/pages/AdminDashboard.tsx` | Add camera QR scanner component using `html5-qrcode` |
| Secret: `RESEND_API_KEY` | Add via secrets tool — required for email delivery |

## No Database or Edge Function Changes Needed
The existing `send-booking-confirmation` and `validate-ticket` functions already handle everything correctly:
- QR codes in emails (via qrserver.com API)
- Atomic one-time scan validation
- Admin JWT verification
- Booking + event info in responses

