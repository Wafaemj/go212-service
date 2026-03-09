

## Plan: Downloadable PDF Ticket + Updated Email with Go212 Branding

### What We're Building
After a successful booking, users get a **"Télécharger mes billets"** button that generates a beautifully designed PDF ticket (inspired by the Guichet.com layout). The confirmation email is also updated with the Go212 green theme and logo.

### PDF Ticket Design (Guichet-style clone)
Each ticket page contains:
- **Header**: Go212 logo (top-left) + Order reference (top-right)
- **Left column**: Event image (poster) with overlay showing event title
- **Right column**: Large QR code + ticket code underneath
- **Details grid**: Category/tier, ticket number, description, purchase date, price, venue, event date — in a clean 2-column table layout
- **Footer**: "SOLUTION BILLETTERIE © GO212.MA"
- One page per ticket (e.g., "Billet 1/4")

### Technical Approach

**1. Client-side PDF generation using `jspdf`**
- Install `jspdf` package
- Create a new utility `src/lib/generate-ticket-pdf.ts` that:
  - Takes booking data (event title, image_url, ticket codes, tier name, price, venue, date, order ref)
  - Generates a multi-page PDF with one ticket per page
  - Uses the Go212 logo from `src/assets/logo.jpeg` (converted to base64 at build time)
  - Generates QR codes using the same `api.qrserver.com` endpoint (fetched as images)
  - Returns a Blob for download

**2. Update `BookingDialog.tsx` success step**
- After booking confirmation, the edge function already returns ticket codes
- Modify `handleBookingConfirm` in `EventDetailPage.tsx` to capture the ticket codes from the edge function response and pass them to the success state
- Add a **"Télécharger mes billets (PDF)"** button in the success step that calls the PDF generator
- Store booking metadata (event info, ticket codes, tier) in state for the download

**3. Update confirmation email theme**
- In `supabase/functions/send-booking-confirmation/index.ts`:
  - Replace the orange gradient header with Go212 green gradient (`#22c55e` → `#16a34a`)
  - Add the Go212 logo image at the top of the email (hosted from event-images bucket or inline base64)
  - Update accent colors from orange (`#f97316`, `#ea580c`) to green throughout
  - Keep the same structure and QR codes

### Files to Create/Modify

| File | Action |
|------|--------|
| `src/lib/generate-ticket-pdf.ts` | **Create** — PDF generation utility |
| `src/components/BookingDialog.tsx` | **Modify** — Add download button in success step, accept ticket data props |
| `src/pages/EventDetailPage.tsx` | **Modify** — Capture ticket codes from edge function response, pass to dialog |
| `supabase/functions/send-booking-confirmation/index.ts` | **Modify** — Green theme, add logo |
| `package.json` | **Modify** — Add `jspdf` dependency |

### PDF Layout (per page)

```text
┌─────────────────────────────────────────────┐
│  [Go212 Logo]              COMMANDE N° XXX  │
│                              Billet 1/4     │
├──────────────────┬──────────────────────────┤
│                  │                          │
│   [Event Image]  │      [QR CODE 300x300]   │
│   with title     │                          │
│   overlay        │      TICKET_CODE_HEX     │
│                  │                          │
├──────────────────┴──────────────────────────┤
│  Event Title — Tier Name — Date             │
├─────────────────────────────────────────────┤
│  Catégorie    TIER_NAME  │ Billet N°  CODE  │
│  Prix         100 DH     │ Lieu       VENUE │
│  Date         04 Jan     │ Date achat NOW   │
├─────────────────────────────────────────────┤
│        SOLUTION BILLETTERIE © GO212.MA      │
└─────────────────────────────────────────────┘
```

### Flow
1. User completes booking → edge function creates tickets + sends email
2. Edge function response includes `tickets_created` count — we also need ticket codes back
3. Success screen shows download button
4. Click triggers client-side PDF generation with QR codes fetched as images
5. PDF auto-downloads as `go212-billets-{ref}.pdf`

