import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME = 100;
const MAX_EMAIL = 255;
const MAX_PHONE = 30;

function validate(body: Record<string, unknown>): string | null {
  const { booking_id, event_title, full_name, email, phone, quantity, total_price } = body;
  if (!booking_id || typeof booking_id !== "string") return "booking_id requis";
  if (!event_title || typeof event_title !== "string") return "event_title requis";
  if (!full_name || typeof full_name !== "string" || full_name.length > MAX_NAME) return "Nom invalide";
  if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email) || email.length > MAX_EMAIL) return "Email invalide";
  if (!phone || typeof phone !== "string" || phone.length > MAX_PHONE) return "Téléphone invalide";
  if (typeof quantity !== "number" || quantity < 1 || quantity > 50) return "Quantité invalide";
  if (typeof total_price !== "number" || total_price < 0) return "Prix invalide";
  return null;
}

function ticketQrUrl(code: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(code)}&format=png`;
}

function ticketsHtml(ticketCodes: string[]): string {
  if (!ticketCodes || ticketCodes.length === 0) return "";
  return `
    <div style="margin-top:24px;padding-top:20px;border-top:1px solid #f0f0f0">
      <h2 style="margin:0 0 16px;font-size:18px;color:#18181b;text-align:center">🎫 Vos Billets</h2>
      <p style="color:#71717a;font-size:13px;text-align:center;margin-bottom:20px">Présentez le QR code à l'entrée de l'événement. Chaque billet est unique et ne peut être utilisé qu'une seule fois.</p>
      ${ticketCodes.map((code, i) => `
        <div style="border:2px solid #f0f0f0;border-radius:12px;padding:16px;margin-bottom:12px;text-align:center;background:#fafafa">
          <div style="color:#71717a;font-size:11px;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Billet ${i + 1}/${ticketCodes.length}</div>
          <img src="${ticketQrUrl(code)}" alt="QR Code Billet ${i + 1}" width="200" height="200" style="display:block;margin:0 auto 8px"/>
          <div style="font-family:monospace;font-size:11px;color:#a1a1aa;word-break:break-all">${code}</div>
        </div>
      `).join("")}
    </div>`;
}

function customerEmailHtml(p: {
  full_name: string; event_title: string; event_date: string;
  event_location: string; quantity: number; total_price: number;
  currency: string; booking_id: string; ticket_codes: string[];
}): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}
.c{max-width:560px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
.h{background:linear-gradient(135deg,#f97316,#fb923c);padding:32px;text-align:center;color:#fff}
.h h1{margin:0;font-size:24px}.b{padding:32px}.row{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #f0f0f0}
.row:last-child{border:none}.label{color:#71717a;font-size:13px}.val{font-weight:600;font-size:14px;color:#18181b}
.total{background:#fff7ed;border-radius:12px;padding:16px;text-align:center;margin-top:20px}
.total .amount{font-size:28px;font-weight:700;color:#f97316}
.footer{text-align:center;padding:24px;color:#a1a1aa;font-size:12px}</style></head>
<body><div class="c">
<div class="h"><h1>🎉 Réservation Confirmée !</h1></div>
<div class="b">
<p style="color:#3f3f46;font-size:15px">Bonjour <strong>${p.full_name}</strong>,</p>
<p style="color:#71717a;font-size:14px">Merci pour votre réservation ! Voici les détails :</p>
<div class="row"><span class="label">Événement</span><span class="val">${p.event_title}</span></div>
<div class="row"><span class="label">Date</span><span class="val">${p.event_date}</span></div>
<div class="row"><span class="label">Lieu</span><span class="val">${p.event_location || "À confirmer"}</span></div>
<div class="row"><span class="label">Billets</span><span class="val">${p.quantity}</span></div>
<div class="row"><span class="label">Réf.</span><span class="val">${p.booking_id.slice(0, 8).toUpperCase()}</span></div>
<div class="total"><div style="color:#71717a;font-size:12px;margin-bottom:4px">TOTAL</div>
<div class="amount">${p.total_price === 0 ? "Gratuit" : `${p.total_price} ${p.currency}`}</div></div>
${ticketsHtml(p.ticket_codes)}
</div>
<div class="footer">GoEvent — Votre plateforme d'événements</div>
</div></body></html>`;
}

function adminEmailHtml(p: {
  full_name: string; email: string; phone: string; event_title: string;
  event_date: string; quantity: number; total_price: number; currency: string; booking_id: string;
}): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>body{margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif}
.c{max-width:560px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)}
.h{background:#18181b;padding:24px 32px;color:#fff}.b{padding:32px}
.row{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px}
.label{color:#71717a}.val{font-weight:600;color:#18181b}
.footer{text-align:center;padding:16px;color:#a1a1aa;font-size:12px}</style></head>
<body><div class="c">
<div class="h"><h1 style="margin:0;font-size:18px">📋 Nouvelle Réservation</h1></div>
<div class="b">
<div class="row"><span class="label">Événement</span><span class="val">${p.event_title}</span></div>
<div class="row"><span class="label">Date</span><span class="val">${p.event_date}</span></div>
<div class="row"><span class="label">Client</span><span class="val">${p.full_name}</span></div>
<div class="row"><span class="label">Email</span><span class="val">${p.email}</span></div>
<div class="row"><span class="label">Tél</span><span class="val">${p.phone}</span></div>
<div class="row"><span class="label">Billets</span><span class="val">${p.quantity}</span></div>
<div class="row"><span class="label">Total</span><span class="val">${p.total_price === 0 ? "Gratuit" : `${p.total_price} ${p.currency}`}</span></div>
<div class="row"><span class="label">Réf</span><span class="val">${p.booking_id.slice(0, 8).toUpperCase()}</span></div>
</div>
<div class="footer">GoEvent Admin</div>
</div></body></html>`;
}

type SendEmailResult = {
  ok: boolean;
  error?: string;
  status?: number;
};

function getFromAddress(): string {
  const fromEmail = Deno.env.get("RESEND_FROM_EMAIL")?.trim();
  const fromName = Deno.env.get("RESEND_FROM_NAME")?.trim() || "GoEvent";

  if (fromEmail) {
    return `${fromName} <${fromEmail}>`;
  }

  // Sandbox fallback (only works to account owner's email on Resend)
  return "GoEvent <onboarding@resend.dev>";
}

function getResendHint(status: number, errorText: string): string | undefined {
  const e = errorText.toLowerCase();
  if (status === 401 || status === 403) {
    if (e.includes("verify a domain") || e.includes("testing emails")) {
      return "Configurez un domaine vérifié dans Resend et ajoutez RESEND_FROM_EMAIL (ex: tickets@votredomaine.com).";
    }
    return "Vérifiez RESEND_API_KEY et l'adresse expéditeur RESEND_FROM_EMAIL.";
  }
  return undefined;
}

async function sendEmail(to: string, subject: string, html: string): Promise<SendEmailResult> {
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  if (!RESEND_API_KEY) {
    console.error("RESEND_API_KEY not configured");
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: getFromAddress(),
      to: [to],
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("Resend error:", res.status, err);
    const hint = getResendHint(res.status, err);
    return { ok: false, status: res.status, error: hint ? `${err} | ${hint}` : err };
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

    const { booking_id, event_title, full_name, email, phone, quantity, total_price, currency, event_date, event_location, ticket_codes } = body;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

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

    const emailParams = {
      full_name, event_title, event_date, event_location, quantity, total_price, currency, booking_id,
      ticket_codes: Array.isArray(ticket_codes) ? ticket_codes : [],
    };

    const customerEmailResult = await sendEmail(
      email,
      `Votre réservation pour ${event_title} est confirmée ! 🎉`,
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
        const adminEmailParams = { full_name, email, phone, event_title, event_date, quantity, total_price, currency, booking_id };
        for (const profile of adminProfiles) {
          if (profile.email) {
            const sent = await sendEmail(
              profile.email,
              `Nouvelle réservation: ${event_title}`,
              adminEmailHtml(adminEmailParams)
            );
            if (sent.ok) adminSent = true;
          }
        }
      }
    }

    if (!customerEmailResult.ok) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Échec de l'envoi de l'email client",
          details: customerEmailResult.error || "Erreur inconnue",
          admin_notified: adminSent,
        }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ success: true, customer_email_sent: true, admin_notified: adminSent }),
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
