import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify admin JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Non autorisé" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Use getUser instead of getClaims for better compatibility
    const { data: { user: authUser }, error: authError } = await anonClient.auth.getUser();
    if (authError || !authUser) {
      console.error("Auth error:", authError);
      return new Response(JSON.stringify({ error: "Token invalide" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = authUser.id;

    // Check admin role using service client
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: isAdmin } = await serviceClient.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });

    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Accès admin requis" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse ticket code — accept any non-empty trimmed string
    const body = await req.json();
    const ticketCode = (body.ticket_code || "").trim();

    if (!ticketCode || ticketCode.length < 4) {
      return new Response(JSON.stringify({ error: "Code de ticket invalide" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Normalize to lowercase for hex codes
    const normalizedCode = ticketCode.toLowerCase();

    // Look up the ticket — try exact match first, then prefix match
    let ticket;
    let ticketError;

    // Exact match (32-char hex)
    const exactResult = await serviceClient
      .from("tickets")
      .select("id, ticket_code, is_scanned, scanned_at, booking_id, event_id")
      .eq("ticket_code", normalizedCode)
      .maybeSingle();

    if (exactResult.data) {
      ticket = exactResult.data;
    } else {
      // Prefix match for partial codes
      const prefixResult = await serviceClient
        .from("tickets")
        .select("id, ticket_code, is_scanned, scanned_at, booking_id, event_id")
        .like("ticket_code", `${normalizedCode}%`)
        .limit(2);

      if (prefixResult.data && prefixResult.data.length === 1) {
        ticket = prefixResult.data[0];
      } else if (prefixResult.data && prefixResult.data.length > 1) {
        return new Response(JSON.stringify({ error: "Code trop court — plusieurs tickets correspondent. Veuillez scanner le QR code complet.", valid: false }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } else {
        ticketError = prefixResult.error || { message: "not found" };
      }
    }

    if (ticketError || !ticket) {
      return new Response(JSON.stringify({ error: "Ticket introuvable", valid: false }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Already scanned?
    if (ticket.is_scanned) {
      return new Response(
        JSON.stringify({
          valid: false,
          already_scanned: true,
          scanned_at: ticket.scanned_at,
          message: "Ce ticket a déjà été scanné",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Atomically mark as scanned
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
      return new Response(
        JSON.stringify({ valid: false, already_scanned: true, message: "Ce ticket a déjà été scanné (concurrent)" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get booking + event info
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

    return new Response(
      JSON.stringify({
        valid: true,
        message: "Ticket validé avec succès ✅",
        ticket_code: ticket.ticket_code,
        attendee: booking?.full_name || "Inconnu",
        email: booking?.email || "",
        event_title: event?.title || "",
        event_date: event?.starts_at || "",
        venue: event?.venue || "",
        city: event?.city || "",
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
