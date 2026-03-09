import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Layout from "@/components/Layout";
import { SEO } from "@/components/SEO";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion, useScroll, useTransform } from "framer-motion";
import { Calendar, MapPin, Ticket, Clock, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import heroImg from "@/assets/goevent-hero.jpg";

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

  const cities = [...new Set(events.map((e) => e.city).filter(Boolean))];

  const filtered = events.filter((e) => {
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
      <GoEventHero />

      {/* Filters */}
      <section className="py-6 border-b sticky top-[64px] z-30 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Rechercher un événement..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <Button variant={cityFilter === "" ? "default" : "outline"} size="sm" onClick={() => setCityFilter("")}>Toutes</Button>
            {cities.map((c) => (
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
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl bg-muted animate-pulse h-[400px]" />
              ))}
            </div>
          ) : events.length === 0 ? (
            <EmptyState />
          ) : filtered.length === 0 ? (
            <div className="text-center py-20">
              <Calendar className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-display text-xl font-bold mb-2">Aucun événement trouvé</h3>
              <p className="text-muted-foreground">Essayez de modifier vos filtres de recherche.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((event, i) => (
                <EventCard key={event.id} event={event} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

/* ─── Hero ─── */
function GoEventHero() {
  const { scrollY } = useScroll();
  const imgY = useTransform(scrollY, [0, 600], [0, 150]);
  const imgScale = useTransform(scrollY, [0, 600], [1, 1.15]);
  const overlayOpacity = useTransform(scrollY, [0, 400], [0.55, 0.85]);

  const titleWords = ["Vivez", "des", "moments", "inoubliables"];

  return (
    <section className="relative h-[85vh] min-h-[550px] max-h-[800px] overflow-hidden">
      {/* Parallax image */}
      <motion.div className="absolute inset-0" style={{ y: imgY, scale: imgScale }}>
        <img src={heroImg} alt="GoEvent hero" className="w-full h-full object-cover" />
      </motion.div>

      {/* Gradient overlay */}
      <motion.div
        className="absolute inset-0"
        style={{
          opacity: overlayOpacity,
          background: "linear-gradient(to top, hsl(var(--go-dark)), hsl(var(--go-dark) / 0.4) 50%, hsl(var(--go-dark) / 0.2))",
        }}
      />

      {/* Animated light streaks */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(5)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute h-[1px] bg-gradient-to-r from-transparent via-primary/40 to-transparent"
            style={{
              top: `${20 + i * 15}%`,
              left: "-10%",
              width: "120%",
            }}
            animate={{
              x: ["-100%", "100%"],
              opacity: [0, 0.6, 0],
            }}
            transition={{
              duration: 4 + i * 0.8,
              repeat: Infinity,
              delay: i * 1.2,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* Floating particles */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-primary/50"
            style={{
              left: `${8 + i * 8}%`,
              bottom: "10%",
            }}
            animate={{
              y: [0, -200 - Math.random() * 200],
              opacity: [0, 0.8, 0],
              scale: [0, 1.5, 0],
            }}
            transition={{
              duration: 3 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 4,
              ease: "easeOut",
            }}
          />
        ))}
      </div>

      {/* Content */}
      <div className="absolute inset-0 flex items-end pb-16 md:pb-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            {/* Badge */}
            <motion.span
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/40 text-primary-foreground text-xs font-display font-semibold tracking-wider uppercase mb-6"
              style={{ background: "hsl(var(--primary) / 0.15)", backdropFilter: "blur(8px)" }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              <Calendar className="h-3.5 w-3.5" /> GoEvent
            </motion.span>

            {/* Title with staggered word animation */}
            <h1 className="font-display text-4xl sm:text-5xl md:text-7xl font-bold text-primary-foreground tracking-tight mb-4 leading-[1.1]">
              {titleWords.map((word, i) => (
                <motion.span
                  key={i}
                  className={`inline-block mr-[0.3em] ${i === 3 ? "text-primary" : ""}`}
                  initial={{ opacity: 0, y: 50, rotateX: -40 }}
                  animate={{ opacity: 1, y: 0, rotateX: 0 }}
                  transition={{
                    delay: 0.4 + i * 0.12,
                    duration: 0.6,
                    type: "spring",
                    stiffness: 100,
                  }}
                >
                  {word}
                </motion.span>
              ))}
            </h1>

            {/* Subtitle */}
            <motion.p
              className="text-primary-foreground/70 text-lg md:text-xl max-w-xl leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.5 }}
            >
              Concerts, festivals, conférences — découvrez et réservez les meilleurs événements au Maroc.
            </motion.p>

            {/* Animated scroll indicator */}
            <motion.div
              className="mt-10 flex items-center gap-3 text-primary-foreground/50 text-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.4 }}
            >
              <motion.div
                className="w-5 h-8 rounded-full border-2 border-primary-foreground/30 flex justify-center pt-1"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <motion.div
                  className="w-1 h-2 rounded-full bg-primary"
                  animate={{ y: [0, 8, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                />
              </motion.div>
              Découvrir les événements
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ─── Event Card ─── */
function EventCard({ event, index }: { event: Event; index: number }) {
  const available = event.total_tickets - event.sold_tickets;
  const soldOut = available <= 0;
  const startTime = format(new Date(event.starts_at), "HH:mm");
  const hasTime = startTime !== "00:00";

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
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
              {hasTime && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  {startTime}
                </span>
              )}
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
}

/* ─── Empty State ─── */
function EmptyState() {
  return (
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
  );
}

export default GoEventPage;
