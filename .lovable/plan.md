

# GoEvent Booking: Confirmation Email + Admin Notification

## What We're Building

When a user books tickets on GoEvent, after the booking is saved:
1. A **confirmation email** is sent to the customer (thank you + booking details)
2. An **admin notification email** is sent to alert that a new order was placed
3. Input validation is tightened (server-side in the edge function)

## Architecture

```text
User submits booking form
  → Client validates inputs (zod)
  → Insert into event_bookings (existing)
  → Update sold_tickets (existing)
  → Call new edge function: send-booking-confirmation
      → Validates booking data server-side
      → Sends confirmation email to customer (via Lovable AI email)
      → Sends notification email to admin
      → Returns success/failure
```

## Implementation Plan

### 1. Create edge function `send-booking-confirmation`

New file: `supabase/functions/send-booking-confirmation/index.ts`

- Accepts JSON body: `{ booking_id, event_title, full_name, email, phone, quantity, total_price, currency, event_date, event_location }`
- Server-side validation with input length limits and email format check
- Uses Supabase service role to verify the booking exists in DB (prevents spoofed requests)
- Sends customer confirmation email using Lovable AI (google/gemini-2.5-flash-lite to generate HTML email body)
- Fetches admin email(s) from profiles table (users with admin role) and sends notification
- CORS headers included
- JWT verification disabled in config.toml (public booking endpoint)

### 2. Update `supabase/config.toml`

Add function config:
```toml
[functions.send-booking-confirmation]
verify_jwt = false
```

### 3. Update `EventDetailPage.tsx` booking handler

- Add client-side zod validation for name, email, phone before submission
- After successful booking insert, call the edge function to trigger emails
- Handle edge function errors gracefully (booking still succeeds even if email fails — show warning)

### 4. Email Content

**Customer confirmation:**
- Subject: "Votre réservation pour [Event Title] est confirmée!"
- Body: Thank you message, event name, date, location, quantity, total price, booking reference

**Admin notification:**
- Subject: "Nouvelle réservation: [Event Title]"
- Body: Customer name, email, phone, quantity, total, event details

## Files to Create/Edit

| File | Action |
|------|--------|
| `supabase/functions/send-booking-confirmation/index.ts` | Create — edge function for emails |
| `supabase/config.toml` | Edit — add function config |
| `src/pages/EventDetailPage.tsx` | Edit — add validation + call edge function after booking |

## Security

- Server-side input validation in edge function (email regex, string length limits)
- Booking ID verified against DB before sending emails
- Service role key used only server-side
- No sensitive data exposed to client
- Admin emails fetched server-side only

