

# QR Ticket System: Unique Tickets with Admin Scanner

## Overview

Each booking generates individual tickets with unique QR codes. Customers receive their tickets (with QR codes) in the confirmation email. Admin gets a new "Scanner" tab in the dashboard to validate tickets — each ticket can only be scanned once.

## Database Changes

### New `tickets` table

```sql
CREATE TABLE public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.event_bookings(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  ticket_code text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  is_scanned boolean NOT NULL DEFAULT false,
  scanned_at timestamptz,
  scanned_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

-- Admins can read and update tickets
CREATE POLICY "Admins can manage tickets" ON public.tickets
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

-- Public insert (edge function uses service role, but booking flow needs insert)
CREATE POLICY "Service can insert tickets" ON public.tickets
  FOR INSERT WITH CHECK (true);
```

Each ticket row = 1 physical ticket. A booking for quantity=3 creates 3 ticket rows, each with a unique `ticket_code`.

## Architecture

```text
Booking flow:
  1. Insert event_booking → get booking_id
  2. Insert N ticket rows (one per quantity) → get ticket_codes
  3. Call send-booking-confirmation edge function with ticket_codes
  4. Edge function sends email with QR codes (rendered as QR images via API)

Admin scanner:
  Dashboard → "Scanner" tab → input ticket code manually or use camera
  → Call validate-ticket edge function
  → Returns valid/invalid/already-scanned
  → If valid: marks ticket as scanned (one-time only)
```

## Implementation Plan

### 1. Database migration
- Create `tickets` table with `ticket_code` (unique hex string), `is_scanned`, `scanned_at`, `scanned_by`
- RLS: admins can read/update, public can insert

### 2. New edge function: `validate-ticket`
- Accepts `{ ticket_code }` with admin auth (JWT check via `getClaims`)
- Looks up ticket, checks `is_scanned`
- If already scanned → return error with scan timestamp
- If valid → atomically update `is_scanned = true, scanned_at = now(), scanned_by = user_id`
- Returns ticket info (event name, attendee name, ticket number)

### 3. Update `send-booking-confirmation` edge function
- Accept `ticket_codes` array in body
- Generate QR code images using `https://api.qrserver.com/v1/create-qr-code/` (free, no API key)
- Each QR encodes the ticket_code string
- Include QR images in customer email HTML (one per ticket)

### 4. Update `EventDetailPage.tsx` booking handler
- After inserting booking, insert N ticket rows
- Collect ticket_codes and pass them to the edge function

### 5. Update `AdminDashboard.tsx`
- Add new "Scanner" tab to the nav
- Scanner view: text input field for ticket code + "Vérifier" button
- On submit: call `validate-ticket` edge function
- Display result: green (valid + ticket info) or red (invalid/already scanned)
- Show recent scan history from tickets table

### 6. Install QR code library
- Add `qrcode.react` package for potential client-side QR rendering (optional, for admin ticket detail view)

## Files to Create/Edit

| File | Action |
|------|--------|
| Migration SQL | Create `tickets` table |
| `supabase/functions/validate-ticket/index.ts` | Create — admin scans tickets |
| `supabase/functions/send-booking-confirmation/index.ts` | Edit — add QR codes to email |
| `supabase/config.toml` | Edit — add validate-ticket function config |
| `src/pages/EventDetailPage.tsx` | Edit — insert tickets after booking |
| `src/pages/AdminDashboard.tsx` | Edit — add Scanner tab |

## Security

- `ticket_code` is 32-char hex (128-bit entropy) — unguessable
- `validate-ticket` requires admin JWT authentication
- Atomic update prevents race conditions on double-scan
- Ticket codes are never exposed publicly — only sent to the booking email
- RLS restricts ticket reads to admins only

