import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import {
  Calendar, MapPin, Clock, Ticket, Share2, ArrowLeft,
  Facebook, Twitter, Copy, Check, Minus, Plus, Sparkles,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { z } from "zod";

const bookingSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(100, "Nom trop long"),
  email: z.string().trim().email("Adresse email invalide").max(255, "Email trop long"),
  phone: z.string().trim().min(6, "Numéro trop court").max(30, "Numéro trop long"),
});

interface EventDetail {
  id: string;
  title: string;
  description: string | null;
  short_description: string | null;
  image_url: string | null;
  location: string | null;
  city: string | null;
  venue: string | null;
  price: number;
  currency: string;
  total_tickets: number;
  sold_tickets: number;
  starts_at: string;
  ends_at: string | null;
  category: string | null;
}

const EventDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [similarEvents, setSimilarEvents] = useState<EventDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchEvent = async () => {
      if (!id) return;
      setLoading(true);
      const { data } = await supabase
        .from("events")
        .select("*")
        .eq("id", id)
        .eq("is_published", true)
        .single();
      if (data) {
        setEvent(data as EventDetail);
        // Fetch similar events (same category or city, exclude current)
        const { data: similar } = await supabase
          .from("events")
          .select("*")
          .eq("is_published", true)
          .neq("id", id)
          .limit(4);
        if (similar) {
          // Prioritize same category/city
          const sorted = (similar as EventDetail[]).sort((a, b) => {
            const aScore = (a.category === data.category ? 2 : 0) + (a.city === data.city ? 1 : 0);
            const bScore = (b.category === data.category ? 2 : 0) + (b.city === data.city ? 1 : 0);
            return bScore - aScore;
          });
          setSimilarEvents(sorted.slice(0, 3));
        }
      }
      setLoading(false);
    };
    fetchEvent();
  }, [id]);

  const available = event ? event.total_tickets - event.sold_tickets : 0;
  const soldOut = available <= 0;
  const total = event ? event.price * quantity : 0;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;

    // Client-side validation
    const validation = bookingSchema.safeParse({ name, email, phone });
    if (!validation.success) {
      const firstError = validation.error.errors[0]?.message || "Données invalides";
      toast({ title: "Erreur de validation", description: firstError, variant: "destructive" });
      return;
    }

    setSubmitting(true);

    // Insert booking
    const { data: bookingData, error } = await supabase.from("event_bookings").insert({
      event_id: event.id,
      full_name: validation.data.name,
      email: validation.data.email,
      phone: validation.data.phone,
      quantity,
      total_price: total,
    }).select("id").single();

    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
      setSubmitting(false);
      return;
    }

    // Insert individual tickets (one per quantity)
    const ticketInserts = Array.from({ length: quantity }, () => ({
      booking_id: bookingData.id,
      event_id: event.id,
    }));

    const { data: ticketsData, error: ticketsError } = await supabase
      .from("tickets")
      .insert(ticketInserts)
      .select("ticket_code");

    if (ticketsError) {
      console.warn("Ticket insert error:", ticketsError);
    }

    const ticketCodes = ticketsData?.map((t: { ticket_code: string }) => t.ticket_code) || [];

    // Update sold tickets
    await supabase.from("events").update({ sold_tickets: event.sold_tickets + quantity }).eq("id", event.id);

    // Send confirmation email with ticket codes (non-blocking, best-effort)
    let emailSent = false;
    try {
      const eventDate = format(new Date(event.starts_at), "EEEE d MMMM yyyy 'à' HH:mm", { locale: fr });
      const eventLocation = event.venue ? `${event.venue}, ${event.city || ""}` : (event.city || event.location || "");

      const { data: emailResult } = await supabase.functions.invoke("send-booking-confirmation", {
        body: {
          booking_id: bookingData.id,
          event_title: event.title,
          full_name: validation.data.name,
          email: validation.data.email,
          phone: validation.data.phone,
          quantity,
          total_price: total,
          currency: event.currency,
          event_date: eventDate,
          event_location: eventLocation,
          ticket_codes: ticketCodes,
        },
      });
      emailSent = emailResult?.success === true;
    } catch (emailErr) {
      console.warn("Email sending failed:", emailErr);
    }

    toast({
      title: "Réservation confirmée ! 🎉",
      description: emailSent
        ? `${quantity} billet(s) réservé(s) pour ${event.title}. Un email de confirmation a été envoyé.`
        : `${quantity} billet(s) réservé(s) pour ${event.title}. Vos billets sont disponibles dans votre réservation.`,
    });
    setBookingOpen(false);
    setEvent(prev => prev ? { ...prev, sold_tickets: prev.sold_tickets + quantity } : null);
    setSubmitting(false);
  };

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const shareText = event ? `${event.title} - ${format(new Date(event.starts_at), "d MMM yyyy", { locale: fr })}` : "";

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center pt-24">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      </Layout>
    );
  }

  if (!event) {
    return (
      <Layout>
        <div className="min-h-screen flex flex-col items-center justify-center pt-24 gap-4">
          <h2 className="font-display text-2xl font-bold">Événement introuvable</h2>
          <Link to="/goevent"><Button variant="outline"><ArrowLeft className="h-4 w-4 mr-2" /> Retour</Button></Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO title={`${event.title} | GoEvent`} description={event.short_description || event.description || ""} />

      <div className="min-h-screen pt-20">
        {/* Back navigation */}
        <div className="container mx-auto px-4 pt-4 pb-2">
          <Link
            to="/goevent"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm transition-colors group"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
            Tous les événements
          </Link>
        </div>

        {/* Main content: Image left + Details right */}
        <section className="container mx-auto px-4 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* LEFT: Full image */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="relative"
            >
              <div className="relative rounded-2xl overflow-hidden aspect-[4/5] lg:aspect-[3/4] shadow-elevated">
                {event.image_url ? (
                  <img
                    src={event.image_url}
                    alt={event.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full gradient-go flex items-center justify-center">
                    <Sparkles className="h-16 w-16 text-primary-foreground/50" />
                  </div>
                )}
                {/* Category badge floating */}
                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-md border border-border/50 text-xs font-semibold uppercase tracking-wider">
                    {event.category || "Événement"}
                  </span>
                </div>
                {soldOut && (
                  <div className="absolute top-4 right-4">
                    <span className="px-3 py-1.5 rounded-full bg-destructive text-destructive-foreground text-xs font-bold uppercase">
                      Complet
                    </span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* RIGHT: Details + Booking */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="flex flex-col gap-6"
            >
              {/* Title */}
              <div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground tracking-tight leading-tight">
                  {event.title}
                </h1>
                {event.short_description && (
                  <p className="mt-3 text-muted-foreground text-lg leading-relaxed">
                    {event.short_description}
                  </p>
                )}
              </div>

              {/* Info pills */}
              <div className="flex flex-wrap gap-2.5">
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent/60 border border-border/50">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">
                    {format(new Date(event.starts_at), "EEEE d MMMM yyyy", { locale: fr })}
                  </span>
                </div>
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent/60 border border-border/50">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">
                    {format(new Date(event.starts_at), "HH:mm")}
                    {event.ends_at && ` — ${format(new Date(event.ends_at), "HH:mm")}`}
                  </span>
                </div>
                {event.city && (
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent/60 border border-border/50">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">
                      {event.venue ? `${event.venue}, ${event.city}` : event.city}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent/60 border border-border/50">
                  <Ticket className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">
                    {soldOut ? "Complet" : `${available} places`}
                  </span>
                </div>
              </div>

              {/* Price + CTA card */}
              <Card className="border-border/50 overflow-hidden shadow-card">
                <div className="p-5 flex items-center justify-between bg-accent/30">
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Prix par billet</p>
                    <p className="font-display text-3xl font-bold text-foreground mt-0.5">
                      {event.price === 0 ? "Gratuit" : `${event.price} ${event.currency}`}
                    </p>
                  </div>
                  {!bookingOpen && (
                    <Button
                      disabled={soldOut}
                      className="gradient-go text-primary-foreground shadow-go px-6 h-12 text-base font-semibold"
                      onClick={() => setBookingOpen(true)}
                    >
                      {soldOut ? "Complet" : "Réserver"}
                    </Button>
                  )}
                </div>

                {bookingOpen && (
                  <CardContent className="p-5 border-t border-border/50">
                    <form onSubmit={handleBook} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Nom complet</Label>
                          <Input value={name} onChange={e => setName(e.target.value)} required placeholder="Votre nom" />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Téléphone</Label>
                          <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} required placeholder="+212..." />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Email</Label>
                        <Input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="email@exemple.com" />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Quantité</Label>
                        <div className="flex items-center gap-3">
                          <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => setQuantity(q => Math.max(1, q - 1))}>
                            <Minus className="h-3.5 w-3.5" />
                          </Button>
                          <span className="font-display text-lg font-bold w-6 text-center">{quantity}</span>
                          <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => setQuantity(q => Math.min(available, q + 1))}>
                            <Plus className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-border/50">
                        <span className="text-sm text-muted-foreground">Total</span>
                        <span className="font-display text-2xl font-bold text-primary">
                          {event.price === 0 ? "Gratuit" : `${total} ${event.currency}`}
                        </span>
                      </div>
                      <div className="flex gap-3">
                        <Button type="button" variant="ghost" className="flex-1" onClick={() => setBookingOpen(false)}>Annuler</Button>
                        <Button type="submit" disabled={submitting} className="flex-1 gradient-go text-primary-foreground shadow-go">
                          {submitting ? "Réservation..." : "Confirmer"}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                )}
              </Card>

              {/* Description */}
              {event.description && (
                <div>
                  <h2 className="font-display text-lg font-bold mb-3 text-foreground">À propos</h2>
                  <div className="text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
                    {event.description}
                  </div>
                </div>
              )}

              {/* Location */}
              {event.location && (
                <Card className="border-border/50">
                  <CardContent className="p-4 flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-accent"><MapPin className="h-4 w-4 text-primary" /></div>
                    <div>
                      {event.venue && <p className="font-semibold text-sm">{event.venue}</p>}
                      <p className="text-xs text-muted-foreground">{event.location}</p>
                      {event.city && <p className="text-xs text-muted-foreground">{event.city}</p>}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Share row */}
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="rounded-full" asChild>
                  <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">
                    <Facebook className="h-3.5 w-3.5 mr-1.5" /> Facebook
                  </a>
                </Button>
                <Button variant="outline" size="sm" className="rounded-full" asChild>
                  <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
                    <Twitter className="h-3.5 w-3.5 mr-1.5" /> Twitter
                  </a>
                </Button>
                <Button variant="outline" size="sm" className="rounded-full" asChild>
                  <a href={`https://wa.me/?text=${encodeURIComponent(shareText + " " + shareUrl)}`} target="_blank" rel="noopener noreferrer">
                    <Share2 className="h-3.5 w-3.5 mr-1.5" /> WhatsApp
                  </a>
                </Button>
                <Button variant="outline" size="sm" className="rounded-full" onClick={copyLink}>
                  {copied ? <Check className="h-3.5 w-3.5 mr-1.5" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
                  {copied ? "Copié !" : "Copier"}
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Similar Events */}
        {similarEvents.length > 0 && (
          <section className="border-t border-border/50 bg-accent/20 py-12">
            <div className="container mx-auto px-4">
              <h2 className="font-display text-2xl font-bold mb-8 text-foreground">
                Événements similaires
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {similarEvents.map((evt, i) => (
                  <motion.div
                    key={evt.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: i * 0.1 }}
                  >
                    <Link to={`/goevent/${evt.id}`} className="block group">
                      <Card className="overflow-hidden border-border/50 hover:shadow-elevated transition-shadow duration-300">
                        <div className="relative aspect-[16/9] overflow-hidden">
                          {evt.image_url ? (
                            <img
                              src={evt.image_url}
                              alt={evt.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full gradient-go" />
                          )}
                          <div className="absolute bottom-3 left-3">
                            <span className="px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-md text-xs font-semibold">
                              {evt.price === 0 ? "Gratuit" : `${evt.price} ${evt.currency}`}
                            </span>
                          </div>
                        </div>
                        <CardContent className="p-4">
                          <h3 className="font-display font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                            {evt.title}
                          </h3>
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {format(new Date(evt.starts_at), "d MMM", { locale: fr })}
                            </span>
                            {evt.city && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {evt.city}
                              </span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
};

export default EventDetailPage;
