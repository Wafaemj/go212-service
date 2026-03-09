import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(body: Record<string, unknown>): string | null {
  const { booking_id, event_id, event_title, full_name, email, phone, quantity, total_price } = body;
  if (!booking_id || typeof booking_id !== "string") return "booking_id requis";
  if (!event_id || typeof event_id !== "string") return "event_id requis";
  if (!event_title || typeof event_title !== "string") return "event_title requis";
  if (!full_name || typeof full_name !== "string" || (full_name as string).length > 100) return "Nom invalide";
  if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email as string) || (email as string).length > 255) return "Email invalide";
  if (!phone || typeof phone !== "string" || (phone as string).length > 30) return "Téléphone invalide";
  if (typeof quantity !== "number" || quantity < 1 || quantity > 50) return "Quantité invalide";
  if (typeof total_price !== "number" || total_price < 0) return "Prix invalide";
  return null;
}

function ticketQrUrl(code: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(code)}&format=png&margin=10`;
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function customerEmailHtml(p: {
  full_name: string; event_title: string; event_date: string;
  event_location: string; quantity: number; total_price: number;
  currency: string; booking_id: string; ticket_codes: string[];
  tier_name?: string;
}): string {
  const ticketRows = (p.ticket_codes || []).map((code, i) => `
    <tr><td style="padding:20px 0;border-bottom:1px solid #e5e7eb">
      <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
        <td width="140" valign="top" style="padding-right:20px">
          <img src="${ticketQrUrl(code)}" alt="QR Billet ${i + 1}" width="130" height="130" style="display:block;border:1px solid #e5e7eb;border-radius:8px"/>
        </td>
        <td valign="middle">
          <p style="margin:0 0 4px;font-size:11px;color:#6b7280;text-transform:uppercase;letter-spacing:1px;font-weight:600">Billet ${i + 1} / ${p.ticket_codes.length}</p>
          <p style="margin:0 0 8px;font-size:13px;color:#111827;font-weight:600">${esc(p.event_title)}</p>
          <p style="margin:0;font-family:'Courier New',monospace;font-size:10px;color:#9ca3af;word-break:break-all">${esc(code)}</p>
        </td>
      </tr></table>
    </td></tr>
  `).join("");

  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Confirmation de réservation</title></head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f3f4f6;padding:40px 20px">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%">

<!-- Header -->
<tr><td style="background:linear-gradient(135deg,#22c55e,#16a34a);padding:32px 40px 28px;border-radius:16px 16px 0 0;text-align:center">
  <img src="https://nkkrvxxhohgqybgxsqms.supabase.co/storage/v1/object/public/event-images/go212-logo-green.png" alt="Go212" width="80" height="80" style="display:block;margin:0 auto 12px;border-radius:16px" />
  <h1 style="margin:0 0 4px;font-size:28px;font-weight:800;color:#ffffff;letter-spacing:-0.5px">Go<span style="opacity:0.9">212</span></h1>
  <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.7);text-transform:uppercase;letter-spacing:2px">Événements</p>
</td></tr>

<!-- Body -->
<tr><td style="background-color:#ffffff;padding:40px">
  <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding-bottom:28px">
    <div style="display:inline-block;background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:40px;padding:10px 28px">
      <span style="color:#059669;font-size:14px;font-weight:600">✓ Réservation confirmée</span>
    </div>
  </td></tr></table>

  <p style="margin:0 0 24px;font-size:16px;color:#374151;line-height:1.6">
    Bonjour <strong style="color:#111827">${esc(p.full_name)}</strong>,<br>
    Votre réservation a été enregistrée avec succès.
  </p>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;margin-bottom:28px">
    <tr><td style="padding:24px">
      <h2 style="margin:0 0 16px;font-size:18px;color:#111827;font-weight:700">${esc(p.event_title)}</h2>
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="padding:6px 0;font-size:13px;color:#6b7280;width:110px">📅 Date</td><td style="padding:6px 0;font-size:13px;color:#111827;font-weight:500">${esc(p.event_date || "À confirmer")}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#6b7280">📍 Lieu</td><td style="padding:6px 0;font-size:13px;color:#111827;font-weight:500">${esc(p.event_location || "À confirmer")}</td></tr>
        ${p.tier_name ? `<tr><td style="padding:6px 0;font-size:13px;color:#6b7280">🏅 Niveau</td><td style="padding:6px 0;font-size:13px;color:#16a34a;font-weight:700">${esc(p.tier_name)}</td></tr>` : ""}
        <tr><td style="padding:6px 0;font-size:13px;color:#6b7280">🎫 Billets</td><td style="padding:6px 0;font-size:13px;color:#111827;font-weight:500">${p.quantity}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#6b7280">🏷️ Réf</td><td style="padding:6px 0;font-family:'Courier New',monospace;font-size:13px;color:#111827;font-weight:600">${p.booking_id.slice(0, 8).toUpperCase()}</td></tr>
      </table>
    </td></tr>
  </table>

  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0fdf4;border:1px solid #86efac;border-radius:12px;margin-bottom:32px">
    <tr><td align="center" style="padding:20px">
      <p style="margin:0 0 4px;font-size:11px;color:#166534;text-transform:uppercase;letter-spacing:1px;font-weight:600">Montant total</p>
      <p style="margin:0;font-size:32px;font-weight:800;color:#16a34a">${p.total_price === 0 ? "Gratuit" : `${p.total_price} ${p.currency}`}</p>
    </td></tr>
  </table>

  ${(p.ticket_codes && p.ticket_codes.length > 0) ? `
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
    <tr><td style="background-color:#111827;padding:14px 24px">
      <p style="margin:0;font-size:14px;font-weight:700;color:#ffffff">🎫 Vos billets électroniques</p>
    </td></tr>
    <tr><td style="padding:4px 24px 20px">
      <p style="margin:12px 0 16px;font-size:12px;color:#6b7280;line-height:1.5">Présentez le QR code ci-dessous à l'entrée de l'événement. Chaque billet est unique et ne peut être utilisé qu'une seule fois.</p>
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        ${ticketRows}
      </table>
    </td></tr>
  </table>
  ` : ""}
</td></tr>

<!-- Footer -->
<tr><td style="background-color:#f9fafb;padding:28px 40px;border-radius:0 0 16px 16px;border-top:1px solid #e5e7eb;text-align:center">
  <p style="margin:0 0 8px;font-size:14px;font-weight:700;color:#111827">Go212</p>
  <p style="margin:0 0 4px;font-size:12px;color:#6b7280">Votre plateforme d'événements au Maroc</p>
  <p style="margin:12px 0 0;font-size:11px;color:#9ca3af">Ce message est envoyé automatiquement suite à votre réservation.<br>En cas de question, contactez-nous à contact@go212.ma</p>
</td></tr>

</table>
</td></tr>
</table>
</body></html>`;
}

function adminEmailHtml(p: {
  full_name: string; email: string; phone: string; event_title: string;
  event_date: string; quantity: number; total_price: number; currency: string; booking_id: string;
}): string {
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f3f4f6;padding:40px 20px">
<tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%">
<tr><td style="background-color:#111827;padding:24px 32px;border-radius:12px 12px 0 0">
  <table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
    <td><p style="margin:0;font-size:18px;font-weight:700;color:#ffffff">📋 Nouvelle Réservation</p></td>
    <td align="right"><span style="font-size:11px;color:#9ca3af;font-family:'Courier New',monospace">${p.booking_id.slice(0, 8).toUpperCase()}</span></td>
  </tr></table>
</td></tr>
<tr><td style="background-color:#ffffff;padding:28px 32px">
  <table width="100%" cellpadding="0" cellspacing="0" border="0">
    ${[
      ["Événement", p.event_title],
      ["Date", p.event_date || "—"],
      ["Client", p.full_name],
      ["Email", p.email],
      ["Téléphone", p.phone],
      ["Billets", String(p.quantity)],
      ["Total", p.total_price === 0 ? "Gratuit" : `${p.total_price} ${p.currency}`],
    ].map(([label, val]) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#6b7280;width:100px">${label}</td>
      <td style="padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;color:#111827;font-weight:600">${esc(val)}</td>
    </tr>`).join("")}
  </table>
</td></tr>
<tr><td style="background-color:#f9fafb;padding:16px 32px;border-radius:0 0 12px 12px;text-align:center">
  <p style="margin:0;font-size:11px;color:#9ca3af">Go212 Admin — Notification automatique</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

function getFromAddress(): string {
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");
  if (fromEmail) return `Go212 Events <${fromEmail}>`;
  return "Go212 Events <onboarding@resend.dev>";
}

async function sendEmail(to: string, subject: string, html: string): Promise<{ ok: boolean; error?: string }> {
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  if (!RESEND_API_KEY) {
    console.error("RESEND_API_KEY not configured");
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: getFromAddress(), to: [to], subject, html }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("Resend error:", res.status, err);
    return { ok: false, error: err };
  }

  await res.text();
  return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const validationError = validate(body);
    if (validationError) {
      return new Response(JSON.stringify({ error: validationError }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { booking_id, event_id, event_title, full_name, email, phone, quantity, total_price, currency, event_date, event_location, tier_name, tier_id } = body;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Verify booking exists
    const { data: booking, error: bookingError } = await supabase
      .from("event_bookings")
      .select("id")
      .eq("id", booking_id)
      .single();

    if (bookingError || !booking) {
      return new Response(JSON.stringify({ error: "Réservation introuvable" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ══════ CREATE TICKETS SERVER-SIDE ══════
    // This bypasses RLS (service role) so we can reliably SELECT ticket_codes back
    const ticketInserts = Array.from({ length: quantity as number }, () => ({
      booking_id,
      event_id,
      ...(tier_id ? { tier_id } : {}),
    }));

    const { data: ticketsData, error: ticketsError } = await supabase
      .from("tickets")
      .insert(ticketInserts)
      .select("ticket_code");

    if (ticketsError) {
      console.error("Ticket creation error:", ticketsError);
      // Don't fail the whole request — booking is already created
    }

    const ticketCodes: string[] = ticketsData?.map((t: { ticket_code: string }) => t.ticket_code) || [];
    console.log(`Created ${ticketCodes.length} tickets for booking ${booking_id}`);

    // Send customer email
    const emailParams = {
      full_name, event_title, event_date: event_date || "", event_location: event_location || "",
      quantity, total_price, currency: currency || "DH", booking_id, ticket_codes: ticketCodes,
      tier_name: tier_name || undefined,
    };

    const customerEmailResult = await sendEmail(
      email,
      `✅ Réservation confirmée — ${event_title}`,
      customerEmailHtml(emailParams)
    );

    // Admin notification
    const { data: adminRoles } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin");

    let adminSent = false;
    if (adminRoles && adminRoles.length > 0) {
      const adminIds = adminRoles.map((r: { user_id: string }) => r.user_id);
      const { data: adminProfiles } = await supabase
        .from("profiles")
        .select("email")
        .in("id", adminIds);

      if (adminProfiles) {
        const adminParams = { full_name, email, phone, event_title, event_date: event_date || "", quantity, total_price, currency: currency || "DH", booking_id };
        for (const profile of adminProfiles) {
          if (profile.email) {
            const sent = await sendEmail(profile.email, `Nouvelle réservation: ${event_title}`, adminEmailHtml(adminParams));
            if (sent.ok) adminSent = true;
          }
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: customerEmailResult.ok,
        customer_email_sent: customerEmailResult.ok,
        admin_notified: adminSent,
        tickets_created: ticketCodes.length,
        ticket_codes: ticketCodes,
        email_error: customerEmailResult.ok ? undefined : customerEmailResult.error,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
