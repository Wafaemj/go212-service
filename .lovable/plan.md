

## Problem

The edge function `send-booking-confirmation` uses `onboarding@resend.dev` as the sender address (sandbox mode). The Resend error logs confirm:

> "You can only send testing emails to your own email address (omarmennani.pro@gmail.com). To send emails to other recipients, please verify a domain at resend.com/domains, and change the `from` address to an email using this domain."

Since you said the domain is verified in Resend, the fix is to update the `from` address to use your verified domain instead of the sandbox address.

## What needs to happen

1. **Add a new secret `RESEND_FROM_EMAIL`** with the value of your verified domain email (e.g., `tickets@yourdomain.com` or `noreply@yourdomain.com`).

2. **Update the edge function** `supabase/functions/send-booking-confirmation/index.ts`:
   - Change `getFromAddress()` to read `RESEND_FROM_EMAIL` from environment, falling back to `onboarding@resend.dev` only if not set.

```typescript
function getFromAddress(): string {
  const custom = Deno.env.get("RESEND_FROM_EMAIL");
  if (custom) return `GoEvent <${custom}>`;
  return "GoEvent <onboarding@resend.dev>";
}
```

3. **Redeploy** the edge function (automatic on save).

## Technical detail

- The `RESEND_FROM_EMAIL` value must match the domain you verified in Resend (e.g., if you verified `go212.ma`, the email could be `tickets@go212.ma`).
- Once set, emails will be sent from your domain to any recipient, not just your own address.

## Before I proceed

I need to know: **What is the verified domain/email address in your Resend account?** (e.g., `noreply@go212.ma`). I will then add the secret and update the edge function.

