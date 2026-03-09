import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Auth — verify admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Non autorisé", valid: false }, 401);
    }

    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: claims, error: claimsError } = await anonClient.auth.getClaims(
      authHeader.replace("Bearer ", "")
    );
    if (claimsError || !claims?.claims?.sub) {
      return json({ error: "Token invalide", valid: false }, 401);
    }

    const userId = claims.claims.sub as string;

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: isAdmin } = await serviceClient.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });

    const { data: isStaff } = await serviceClient.rpc("has_role", {
      _user_id: userId,
      _role: "staff",
    });

    if (!isAdmin && !isStaff) {
      return json({ error: "Accès admin ou staff requis", valid: false }, 403);
    }

    // 2. Parse ticket code
    const body = await req.json();
    const rawCode = (body.ticket_code || "").trim();

    if (!rawCode) {
      return json({ error: "Code de ticket requis", valid: false }, 400);
    }

    // Normalize: lowercase, strip whitespace
    const ticketCode = rawCode.toLowerCase().replace(/\s+/g, "");

    // 3. Exact match lookup
    const { data: ticket, error: ticketError } = await serviceClient
      .from("tickets")
      .select("id, ticket_code, is_scanned, scanned_at, booking_id, event_id")
      .eq("ticket_code", ticketCode)
      .maybeSingle();

    if (ticketError) {
      console.error("DB error:", ticketError);
      return json({ error: "Erreur base de données", valid: false }, 500);
    }

    if (!ticket) {
      return json({
        error: "Ticket introuvable. Vérifiez le code ou scannez le QR code.",
        valid: false,
      }, 404);
    }

    // 4. Already scanned?
    if (ticket.is_scanned) {
      return json({
        valid: false,
        already_scanned: true,
        scanned_at: ticket.scanned_at,
        message: "Ce ticket a déjà été scanné",
      });
    }

    // 5. Atomically mark as scanned
    const { data: updated, error: updateError } = await serviceClient
      .from("tickets")
      .update({
        is_scanned: true,
        scanned_at: new Date().toISOString(),
        scanned_by: userId,
      })
      .eq("id", ticket.id)
      .eq("is_scanned", false)
      .select("id")
      .single();

    if (updateError || !updated) {
      return json({
        valid: false,
        already_scanned: true,
        message: "Ce ticket a déjà été scanné (concurrent)",
      });
    }

    // 6. Get booking + event info
    const { data: booking } = await serviceClient
      .from("event_bookings")
      .select("full_name, email, phone")
      .eq("id", ticket.booking_id)
      .single();

    const { data: event } = await serviceClient
      .from("events")
      .select("title, starts_at, venue, city")
      .eq("id", ticket.event_id)
      .single();

    return json({
      valid: true,
      message: "Ticket validé avec succès ✅",
      ticket_code: ticket.ticket_code,
      attendee: booking?.full_name || "Inconnu",
      email: booking?.email || "",
      event_title: event?.title || "",
      event_date: event?.starts_at || "",
      venue: event?.venue || "",
      city: event?.city || "",
    });
  } catch (error: unknown) {
    console.error("Error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return json({ error: message, valid: false }, 500);
  }
});
