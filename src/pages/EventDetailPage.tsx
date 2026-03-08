import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import {
  Calendar, MapPin, Clock, Ticket, Share2, ArrowLeft,
  Facebook, Twitter, Copy, Check, Users, Minus, Plus,
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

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
  const [loading, setLoading] = useState(true);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      if (!id) return;
      const { data } = await supabase
        .from("events")
        .select("*")
        .eq("id", id)
        .eq("is_published", true)
        .single();
      if (data) setEvent(data as EventDetail);
      setLoading(false);
    };
    fetch();
  }, [id]);

  const available = event ? event.total_tickets - event.sold_tickets : 0;
  const soldOut = available <= 0;
  const total = event ? event.price * quantity : 0;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setSubmitting(true);

    const { error } = await supabase.from("event_bookings").insert({
      event_id: event.id,
      full_name: name,
      email,
      phone,
      quantity,
      total_price: total,
    });

    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      // Update sold tickets
      await supabase.from("events").update({ sold_tickets: event.sold_tickets + quantity }).eq("id", event.id);
      toast({ title: "Réservation confirmée ! 🎉", description: `${quantity} billet(s) réservé(s) pour ${event.title}` });
      setBookingOpen(false);
      setEvent(prev => prev ? { ...prev, sold_tickets: prev.sold_tickets + quantity } : null);
    }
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
          <Link to="/goevent"><Button variant="outline"><ArrowLeft className="h-4 w-4 mr-2" /> Retour aux événements</Button></Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEO title={`${event.title} | GoEvent - Go 212`} description={event.short_description || event.description || ""} />

      {/* Hero image */}
      <section className="relative pt-20">
        <div className="relative h-[50vh] md:h-[60vh] overflow-hidden">
          {event.image_url ? (
            <img src={event.image_url} alt={event.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full gradient-go" />
          )}
          <div className="absolute inset-0 hero-overlay" />
          <div className="absolute bottom-0 left-0 right-0 p-6 md:p-12">
            <div className="container mx-auto">
              <Link to="/goevent" className="inline-flex items-center gap-2 text-primary-foreground/70 hover:text-primary-foreground text-sm mb-4 transition-colors">
                <ArrowLeft className="h-4 w-4" /> Tous les événements
              </Link>
              <div className="flex items-center gap-3 mb-3">
                <span className="px-3 py-1 rounded-full bg-primary/30 border border-primary/40 text-primary-foreground text-xs font-semibold uppercase">{event.category || "Événement"}</span>
                {soldOut && <span className="px-3 py-1 rounded-full bg-destructive/80 text-primary-foreground text-xs font-semibold">COMPLET</span>}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-primary-foreground tracking-tight">{event.title}</h1>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-10 md:py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left: Details */}
            <div className="lg:col-span-2 space-y-8">
              {/* Info chips */}
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent border border-border">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">{format(new Date(event.starts_at), "EEEE d MMMM yyyy", { locale: fr })}</span>
                </div>
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent border border-border">
                  <Clock className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">
                    {format(new Date(event.starts_at), "HH:mm")}
                    {event.ends_at && ` — ${format(new Date(event.ends_at), "HH:mm")}`}
                  </span>
                </div>
                {event.city && (
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent border border-border">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">{event.venue ? `${event.venue}, ${event.city}` : event.city}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent border border-border">
                  <Ticket className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">{soldOut ? "Complet" : `${available} billets restants`}</span>
                </div>
              </div>

              {/* Description */}
              {event.description && (
                <div>
                  <h2 className="font-display text-xl font-bold mb-4">À propos de l'événement</h2>
                  <div className="prose prose-sm max-w-none text-muted-foreground whitespace-pre-line leading-relaxed">
                    {event.description}
                  </div>
                </div>
              )}

              {/* Location map placeholder */}
              {event.location && (
                <div>
                  <h2 className="font-display text-xl font-bold mb-4">Lieu</h2>
                  <Card className="border-border/50">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-accent"><MapPin className="h-5 w-5 text-primary" /></div>
                        <div>
                          {event.venue && <p className="font-semibold">{event.venue}</p>}
                          <p className="text-sm text-muted-foreground">{event.location}</p>
                          {event.city && <p className="text-sm text-muted-foreground">{event.city}</p>}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Share */}
              <div>
                <h2 className="font-display text-xl font-bold mb-4">Partager</h2>
                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" size="sm" asChild>
                    <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">
                      <Facebook className="h-4 w-4 mr-2" /> Facebook
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer">
                      <Twitter className="h-4 w-4 mr-2" /> Twitter
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a href={`https://wa.me/?text=${encodeURIComponent(shareText + " " + shareUrl)}`} target="_blank" rel="noopener noreferrer">
                      <Share2 className="h-4 w-4 mr-2" /> WhatsApp
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" onClick={copyLink}>
                    {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                    {copied ? "Copié !" : "Copier le lien"}
                  </Button>
                </div>
              </div>
            </div>

            {/* Right: Booking card */}
            <div className="lg:col-span-1">
              <div className="sticky top-24">
                <Card className="border-border/50 shadow-elevated overflow-hidden">
                  <div className="gradient-go p-5">
                    <p className="text-primary-foreground/80 text-sm">Prix par billet</p>
                    <p className="font-display text-3xl font-bold text-primary-foreground">
                      {event.price === 0 ? "Gratuit" : `${event.price} ${event.currency}`}
                    </p>
                  </div>
                  <CardContent className="p-5">
                    {!bookingOpen ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Disponibilité</span>
                          <span className="font-semibold">{soldOut ? "Complet" : `${available} billets`}</span>
                        </div>
                        <Button
                          disabled={soldOut}
                          className="w-full gradient-go text-primary-foreground shadow-go"
                          onClick={() => setBookingOpen(true)}
                        >
                          {soldOut ? "Complet" : "Réserver maintenant"}
                        </Button>
                      </div>
                    ) : (
                      <form onSubmit={handleBook} className="space-y-4">
                        <div className="space-y-2">
                          <Label>Nom complet *</Label>
                          <Input value={name} onChange={e => setName(e.target.value)} required />
                        </div>
                        <div className="space-y-2">
                          <Label>Email *</Label>
                          <Input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                        </div>
                        <div className="space-y-2">
                          <Label>Téléphone *</Label>
                          <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} required />
                        </div>
                        <div className="space-y-2">
                          <Label>Quantité</Label>
                          <div className="flex items-center gap-3">
                            <Button type="button" variant="outline" size="icon" onClick={() => setQuantity(q => Math.max(1, q - 1))}>
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="font-display text-xl font-bold w-8 text-center">{quantity}</span>
                            <Button type="button" variant="outline" size="icon" onClick={() => setQuantity(q => Math.min(available, q + 1))}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="border-t pt-3">
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Total</span>
                            <span className="font-display text-2xl font-bold text-primary">
                              {event.price === 0 ? "Gratuit" : `${total} ${event.currency}`}
                            </span>
                          </div>
                        </div>
                        <Button type="submit" disabled={submitting} className="w-full gradient-go text-primary-foreground shadow-go">
                          {submitting ? "Réservation..." : "Confirmer la réservation"}
                        </Button>
                        <Button type="button" variant="ghost" className="w-full" onClick={() => setBookingOpen(false)}>Annuler</Button>
                      </form>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default EventDetailPage;
