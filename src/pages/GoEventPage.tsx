import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { SEO } from "@/components/SEO";
import AnimatedSection from "@/components/AnimatedSection";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Calendar, MapPin, Ticket, ArrowRight, Clock, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface Event {
  id: string;
  title: string;
  short_description: string | null;
  image_url: string | null;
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

const GoEventPage = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("");

  useEffect(() => {
    const fetchEvents = async () => {
      const { data } = await supabase
        .from("events")
        .select("id, title, short_description, image_url, city, venue, price, currency, total_tickets, sold_tickets, starts_at, ends_at, category")
        .eq("is_published", true)
        .order("starts_at", { ascending: true });
      if (data) setEvents(data as Event[]);
      setLoading(false);
    };
    fetchEvents();
  }, []);

  const cities = [...new Set(events.map(e => e.city).filter(Boolean))];

  const filtered = events.filter(e => {
    const matchSearch = !search || e.title.toLowerCase().includes(search.toLowerCase());
    const matchCity = !cityFilter || e.city === cityFilter;
    return matchSearch && matchCity;
  });

  return (
    <Layout>
      <SEO
        title="GoEvent - Découvrez les événements au Maroc | Go 212"
        description="Trouvez et réservez les meilleurs événements au Maroc. Concerts, festivals, conférences et plus encore avec Go 212."
      />

      {/* Hero */}
      <section className="relative pt-28 pb-16 md:pt-36 md:pb-24 overflow-hidden">
        <div className="absolute inset-0 gradient-dark" />
        <motion.div
          className="absolute top-[10%] right-[5%] w-[500px] h-[500px] rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, hsl(142 72% 42% / 0.12), transparent 70%)" }}
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/20 border border-primary/30 text-primary-foreground text-xs font-display font-semibold tracking-wider uppercase mb-6">
              <Calendar className="h-3.5 w-3.5" /> GoEvent
            </span>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-primary-foreground tracking-tight mb-4">
              Événements <span className="text-gradient">inoubliables</span>
            </h1>
            <p className="text-primary-foreground/70 text-lg md:text-xl max-w-xl leading-relaxed">
              Concerts, festivals, conférences — découvrez et réservez les meilleurs événements au Maroc.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filters */}
      <section className="py-6 border-b sticky top-[64px] z-30 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Rechercher un événement..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <Button variant={cityFilter === "" ? "default" : "outline"} size="sm" onClick={() => setCityFilter("")}>Toutes</Button>
            {cities.map(c => (
              <Button key={c} variant={cityFilter === c ? "default" : "outline"} size="sm" onClick={() => setCityFilter(c!)}>
                {c}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Events grid */}
      <section className="py-12 md:py-20">
        <div className="container mx-auto px-4">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="rounded-2xl bg-muted animate-pulse h-[400px]" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <div className="text-center py-24 px-6">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-accent mb-6">
                <Calendar className="h-10 w-10 text-primary" />
              </div>
              <h3 className="font-display text-2xl font-bold mb-3">Nos événements arrivent bientôt !</h3>
              <p className="text-muted-foreground max-w-md mx-auto mb-6 leading-relaxed">
                Nous préparons des événements exceptionnels pour vous. Restez connectés, de nouvelles expériences seront disponibles très prochainement.
              </p>
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
                </span>
                En cours de préparation
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20">
              <Calendar className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-display text-xl font-bold mb-2">Aucun événement trouvé</h3>
              <p className="text-muted-foreground">Essayez de modifier vos filtres de recherche.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((event, i) => {
                const available = event.total_tickets - event.sold_tickets;
                const soldOut = available <= 0;
                return (
                  <motion.div
                    key={event.id}
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: i * 0.1 }}
                  >
                    <Link to={`/goevent/${event.id}`}>
                      <Card className="group overflow-hidden border-border/50 hover:shadow-elevated transition-all duration-300 hover:-translate-y-1">
                        <div className="relative aspect-[16/10] overflow-hidden">
                          {event.image_url ? (
                            <img src={event.image_url} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                          ) : (
                            <div className="w-full h-full gradient-go flex items-center justify-center">
                              <Calendar className="h-16 w-16 text-primary-foreground/40" />
                            </div>
                          )}
                          {soldOut && (
                            <div className="absolute inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center">
                              <span className="font-display font-bold text-destructive text-lg">COMPLET</span>
                            </div>
                          )}
                          <div className="absolute top-3 left-3">
                            <span className="px-3 py-1 rounded-full bg-background/80 backdrop-blur-sm text-xs font-semibold">
                              {event.category || "Événement"}
                            </span>
                          </div>
                          <div className="absolute top-3 right-3">
                            <span className="px-3 py-1.5 rounded-full gradient-go text-primary-foreground text-sm font-display font-bold shadow-go">
                              {event.price === 0 ? "Gratuit" : `${event.price} ${event.currency}`}
                            </span>
                          </div>
                        </div>
                        <CardContent className="p-5">
                          <h3 className="font-display text-lg font-bold mb-2 group-hover:text-primary transition-colors line-clamp-1">{event.title}</h3>
                          {event.short_description && (
                            <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{event.short_description}</p>
                          )}
                          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-primary" />
                              {format(new Date(event.starts_at), "d MMM yyyy", { locale: fr })}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-primary" />
                              {format(new Date(event.starts_at), "HH:mm")}
                            </span>
                            {event.city && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-primary" />
                                {event.city}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Ticket className="h-3.5 w-3.5 text-primary" />
                              {soldOut ? "Complet" : `${available} restants`}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default GoEventPage;
