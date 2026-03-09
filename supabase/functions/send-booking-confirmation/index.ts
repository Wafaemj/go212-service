import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";
import { encode as b64encode } from "https://deno.land/std@0.224.0/encoding/base64.ts";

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

async function sendEmail(to: string, subject: string, html: string, attachments?: { filename: string; content: string }[]): Promise<{ ok: boolean; error?: string }> {
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  if (!RESEND_API_KEY) {
    console.error("RESEND_API_KEY not configured");
    return { ok: false, error: "RESEND_API_KEY not configured" };
  }

  const payload: Record<string, unknown> = { from: getFromAddress(), to: [to], subject, html };
  if (attachments && attachments.length > 0) {
    payload.attachments = attachments;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("Resend error:", res.status, err);
    return { ok: false, error: err };
  }

  const resBody = await res.text();
  console.log("Resend success:", resBody, attachments ? `with ${attachments.length} attachment(s)` : "no attachments");
  return { ok: true };
}

// ══════ PDF GENERATION ══════
async function generateTicketPdfBytes(p: {
  booking_id: string; event_title: string; event_date: string; event_location: string;
  tier_name: string | null; price: number; currency: string; ticket_codes: string[];
  full_name: string; quantity: number;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await doc.embedFont(StandardFonts.Courier);

  // Load logo (file is JPEG despite .png extension)
  let logoImage: Awaited<ReturnType<typeof doc.embedJpg>> | null = null;
  try {
    const logoRes = await fetch("https://nkkrvxxhohgqybgxsqms.supabase.co/storage/v1/object/public/event-images/go212-logo-green.png");
    if (logoRes.ok) {
      const logoBytes = new Uint8Array(await logoRes.arrayBuffer());
      // Try JPEG first (actual format), fall back to PNG
      try { logoImage = await doc.embedJpg(logoBytes); }
      catch { try { logoImage = await doc.embedPng(logoBytes); } catch { /* skip */ } }
    }
  } catch (e) { console.warn("Logo load failed:", e); }

  const GREEN = rgb(34 / 255, 197 / 255, 94 / 255);
  const DARK = rgb(17 / 255, 24 / 255, 39 / 255);
  const GRAY = rgb(107 / 255, 114 / 255, 128 / 255);
  const WHITE = rgb(1, 1, 1);
  const LIGHT = rgb(249 / 255, 250 / 255, 251 / 255);
  const now = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

  for (let i = 0; i < p.ticket_codes.length; i++) {
    const page = doc.addPage([595, 420]); // A5 landscape
    const { width: W, height: H } = page.getSize();

    // Top green bar
    page.drawRectangle({ x: 0, y: H - 8, width: W, height: 8, color: GREEN });

    // Logo
    if (logoImage) {
      page.drawImage(logoImage, { x: 20, y: H - 65, width: 45, height: 45 });
    }

    // Header text
    page.drawText("GO212 — BILLET ÉLECTRONIQUE", { x: 75, y: H - 35, size: 10, font: fontBold, color: GREEN });
    page.drawText(`COMMANDE N° ${p.booking_id.slice(0, 8).toUpperCase()}`, { x: 75, y: H - 50, size: 8, font, color: GRAY });
    page.drawText(`Billet ${i + 1} / ${p.ticket_codes.length}`, { x: 75, y: H - 62, size: 8, font, color: GRAY });

    // Order ref top-right
    page.drawText(now, { x: W - 100, y: H - 35, size: 8, font, color: GRAY });

    // Separator
    page.drawRectangle({ x: 20, y: H - 75, width: W - 40, height: 0.5, color: LIGHT });

    // QR Code (right side)
    const qrSize = 140;
    const qrX = W - qrSize - 30;
    const qrY = H - 80 - qrSize;
    try {
      const qrRes = await fetch(`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(p.ticket_codes[i])}&format=png&margin=8`);
      const qrBytes = new Uint8Array(await qrRes.arrayBuffer());
      const qrImg = await doc.embedPng(qrBytes);
      page.drawImage(qrImg, { x: qrX, y: qrY, width: qrSize, height: qrSize });
    } catch { /* skip */ }

    // Ticket code under QR
    const codeText = p.ticket_codes[i];
    const codeWidth = fontMono.widthOfTextAtSize(codeText, 5);
    page.drawText(codeText, { x: qrX + (qrSize - codeWidth) / 2, y: qrY - 12, size: 5, font: fontMono, color: GRAY });

    // Event title (left side)
    const leftW = qrX - 40;
    page.drawText(truncateText(p.event_title, fontBold, 16, leftW), { x: 25, y: H - 100, size: 16, font: fontBold, color: DARK });

    // Details grid
    const detailsStartY = H - 135;
    const details: [string, string][] = [
      ["Catégorie", p.tier_name || "Standard"],
      ["Prix", p.price === 0 ? "Gratuit" : `${p.price} ${p.currency}`],
      ["Lieu", p.event_location || "—"],
      ["Date", p.event_date || "—"],
      ["Acheteur", p.full_name],
      ["Date d'achat", now],
    ];

    details.forEach(([label, value], idx) => {
      const y = detailsStartY - idx * 20;
      page.drawText(label, { x: 25, y, size: 8, font, color: GRAY });
      page.drawText(truncateText(value, fontBold, 9, leftW - 90), { x: 110, y, size: 9, font: fontBold, color: DARK });
    });

    // Footer green bar
    page.drawRectangle({ x: 0, y: 0, width: W, height: 22, color: GREEN });
    const footerText = "SOLUTION BILLETTERIE © GO212.MA";
    const footerW = fontBold.widthOfTextAtSize(footerText, 7);
    page.drawText(footerText, { x: (W - footerW) / 2, y: 7, size: 7, font: fontBold, color: WHITE });
  }

  return await doc.save();
}

function truncateText(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number, maxW: number): string {
  if (font.widthOfTextAtSize(text, size) <= maxW) return text;
  let t = text;
  while (t.length > 3 && font.widthOfTextAtSize(t + "…", size) > maxW) t = t.slice(0, -1);
  return t + "…";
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

    // Generate PDF attachment
    let pdfAttachments: { filename: string; content: string }[] | undefined;
    if (ticketCodes.length > 0) {
      try {
        const pdfBytes = await generateTicketPdfBytes({
          booking_id, event_title, event_date: event_date || "", event_location: event_location || "",
          tier_name: tier_name || null, price: total_price / quantity, currency: currency || "DH",
          ticket_codes: ticketCodes, full_name, quantity,
        });
        // Convert to base64 for Resend using Deno std
        const base64 = b64encode(pdfBytes);
        pdfAttachments = [{ filename: `go212-billets-${booking_id.slice(0, 8).toUpperCase()}.pdf`, content: base64 }];
        console.log(`PDF generated: ${pdfBytes.length} bytes, base64: ${base64.length} chars`);
      } catch (pdfErr) {
        console.error("PDF generation error:", pdfErr);
      }
    }

    // Send customer email with PDF attachment
    const customerEmailResult = await sendEmail(
      email,
      `✅ Réservation confirmée — ${event_title}`,
      customerEmailHtml(emailParams),
      pdfAttachments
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
