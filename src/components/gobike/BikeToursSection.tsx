import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Users, Clock, MapPin, Zap, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface Tour {
  id: string;
  name: string;
  description: string;
  skillLevel: number;
  approxTime: string;
  distance: string;
  color: string;
  accentGradient: string;
  mapEmbedUrl: string;
  highlights: string[];
}

const tours: Tour[] = [
  {
    id: "smiley",
    name: "Smiley Bike Tour",
    description:
      "Un tour agréable pour ceux et celles qui veulent tester et apprécier les bienfaits et avantages des vélos à assistance électrique, et en même temps profiter d'une balade exceptionnelle autour de la corniche, ensuite arpenter les pentes de la Colline d'ANFA supérieure.",
    skillLevel: 20,
    approxTime: "1H30",
    distance: "20km",
    color: "hsl(142 72% 42%)",
    accentGradient: "from-[hsl(142,72%,42%)] to-[hsl(142,60%,55%)]",
    mapEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m28!1m12!1m3!1d26636.5!2d-7.66!3d33.59!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m13!3e1!4m5!1s-7.6652%2C33.5950!2sCorniche%20Casablanca!3m2!1d33.595!2d-7.6652!4m5!1s-7.6500%2C33.5700!2sAnfa%20Superieure%20Casablanca!3m2!1d33.57!2d-7.65!5e0!3m2!1sen!2sma!4v1700000000000",
    highlights: ["Corniche", "Anfa Supérieure", "Vue océan"],
  },
  {
    id: "guided-road",
    name: "Guided Road Bike Tour",
    description:
      "Pour ce tour, nous fournissons uniquement les VTT semi-rigide à assistance électrique et les vélos de route sont fournis par le client. Ce tour est guidé par un coach expérimenté avec un entraînement spécifique.",
    skillLevel: 48,
    approxTime: "2H / 3H",
    distance: "50km",
    color: "hsl(32 95% 55%)",
    accentGradient: "from-[hsl(32,95%,55%)] to-[hsl(32,80%,65%)]",
    mapEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m28!1m12!1m3!1d53273!2d-7.7!3d33.55!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m13!3e1!4m5!1s-7.6200%2C33.5900!2sCasablanca%20Centre!3m2!1d33.59!2d-7.62!4m5!1s-7.8500%2C33.5000!2sDar%20Bouazza!3m2!1d33.50!2d-7.85!5e0!3m2!1sen!2sma!4v1700000000001",
    highlights: ["Coach expérimenté", "Entraînement spécifique", "50km de route"],
  },
  {
    id: "nostalgia",
    name: "Nostalgia Guided Tour",
    description:
      "Un tour exceptionnel bien défini en compagnie de notre coach passionné du vélo pour découvrir des endroits magiques et l'histoire de la capitale économique.",
    skillLevel: 60,
    approxTime: "2H30 / 3H",
    distance: "30km",
    color: "hsl(280 60% 55%)",
    accentGradient: "from-[hsl(280,60%,55%)] to-[hsl(300,50%,65%)]",
    mapEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m28!1m12!1m3!1d26636.5!2d-7.58!3d33.58!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m13!3e1!4m5!1s-7.6120%2C33.5731!2sHabous%20Casablanca!3m2!1d33.5731!2d-7.612!4m5!1s-7.5890%2C33.6050!2sAncienne%20Medina%20Casablanca!3m2!1d33.605!2d-7.589!5e0!3m2!1sen!2sma!4v1700000000002",
    highlights: ["Sites historiques", "Ancienne Médina", "Habous"],
  },
];

function SkillBar({ level, color }: { level: number; color: string }) {
  return (
    <div className="relative w-full h-2 rounded-full bg-border/60 overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        whileInView={{ width: `${level}%` }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
        className="absolute inset-y-0 left-0 rounded-full"
        style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
      />
    </div>
  );
}

export default function BikeToursSection() {
  const [expandedTour, setExpandedTour] = useState<string | null>(null);
  const [activeMap, setActiveMap] = useState<string>(tours[0].id);

  return (
    <section className="py-24 md:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-go-dark" />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-primary/[0.04] blur-[150px]" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[hsl(280,60%,55%)]/[0.03] blur-[120px]" />

      <div className="container mx-auto px-4 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-block px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary font-display font-semibold text-xs uppercase tracking-[0.2em] mb-5"
          >
            Explorez Casablanca
          </motion.span>
          <h2 className="font-display text-3xl sm:text-4xl md:text-6xl font-bold tracking-tight text-white mb-4">
            Nos <span className="text-gradient">circuits</span>
          </h2>
          <p className="text-white/50 text-base md:text-lg max-w-xl mx-auto">
            Des parcours guidés uniques pour découvrir Casablanca à vélo. Rejoignez un groupe ou réservez un tour privé.
          </p>
        </motion.div>

        {/* Group Offer Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto mb-14"
        >
          <div className="relative rounded-2xl overflow-hidden border border-primary/20">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent" />
            <div className="relative flex flex-col sm:flex-row items-center gap-4 sm:gap-8 p-5 sm:p-6">
              <div className="w-14 h-14 rounded-2xl bg-primary/15 flex items-center justify-center shrink-0">
                <Users className="h-7 w-7 text-primary" />
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h3 className="font-display font-bold text-lg text-white mb-1">
                  Offre Groupe — Jusqu'à <span className="text-primary">-30%</span>
                </h3>
                <p className="text-white/50 text-sm leading-relaxed">
                  Réservez à 4+ et bénéficiez de tarifs dégressifs. Idéal pour les équipes, familles ou groupes d'amis. 
                  Plus vous êtes nombreux, moins c'est cher.
                </p>
              </div>
              <motion.a
                href="https://wa.me/212660880110?text=Bonjour%2C%20je%20souhaite%20r%C3%A9server%20un%20tour%20en%20groupe%20GoBike."
                target="_blank"
                rel="noopener"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="shrink-0 gradient-go px-5 py-2.5 rounded-xl font-display font-semibold text-primary-foreground text-sm shadow-go inline-flex items-center gap-2 whitespace-nowrap"
              >
                Réserver un groupe <ArrowRight className="h-4 w-4" />
              </motion.a>
            </div>
          </div>
        </motion.div>

        {/* Tours Grid with Interactive Map */}
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.1fr] gap-8 lg:gap-12 items-start">
          {/* Left: Tour cards */}
          <div className="space-y-4">
            {tours.map((tour, i) => {
              const isActive = activeMap === tour.id;
              const isExpanded = expandedTour === tour.id;
              return (
                <motion.div
                  key={tour.id}
                  initial={{ opacity: 0, x: -30 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.12 }}
                >
                  <button
                    onClick={() => {
                      setActiveMap(tour.id);
                      setExpandedTour(isExpanded ? null : tour.id);
                    }}
                    className={cn(
                      "w-full text-left rounded-2xl border transition-all duration-300 overflow-hidden group",
                      isActive
                        ? "border-primary/40 bg-white/[0.06]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                    )}
                  >
                    {/* Card header */}
                    <div className="p-5 md:p-6">
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <div
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ background: tour.color }}
                            />
                            <h3 className="font-display font-bold text-base md:text-lg text-white truncate">
                              {tour.name}
                            </h3>
                          </div>
                          {/* Highlights tags */}
                          <div className="flex flex-wrap gap-1.5">
                            {tour.highlights.map((h) => (
                              <span
                                key={h}
                                className="px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-medium text-white/60"
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        </div>
                        <motion.div
                          animate={{ rotate: isExpanded ? 180 : 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <ChevronDown className="h-5 w-5 text-white/40" />
                        </motion.div>
                      </div>

                      {/* Stats row */}
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: "Niveau", value: `${tour.skillLevel}/100` },
                          { label: "Durée", value: tour.approxTime },
                          { label: "Distance", value: tour.distance },
                        ].map((stat) => (
                          <div key={stat.label} className="text-center">
                            <div className="font-display font-bold text-sm md:text-base text-white">
                              {stat.value}
                            </div>
                            <div className="text-[10px] uppercase tracking-wider text-white/30 font-medium">
                              {stat.label}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Skill bar */}
                      <div className="mt-3">
                        <SkillBar level={tour.skillLevel} color={tour.color} />
                      </div>
                    </div>

                    {/* Expandable details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.35, ease: "easeInOut" }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 md:px-6 pb-5 md:pb-6 pt-0">
                            <div className="border-t border-white/10 pt-4">
                              <p className="text-sm text-white/50 leading-relaxed mb-4">
                                {tour.description}
                              </p>
                              <motion.a
                                href={`https://wa.me/212660880110?text=${encodeURIComponent(
                                  `Bonjour, je souhaite réserver le tour "${tour.name}" GoBike.`
                                )}`}
                                target="_blank"
                                rel="noopener"
                                whileHover={{ scale: 1.03 }}
                                whileTap={{ scale: 0.97 }}
                                className={cn(
                                  "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-display font-semibold text-sm text-white shadow-lg bg-gradient-to-r",
                                  tour.accentGradient
                                )}
                                onClick={(e) => e.stopPropagation()}
                              >
                                Réserver ce tour <ArrowRight className="h-4 w-4" />
                              </motion.a>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>

                  {/* Mobile map (visible only on mobile, under each active card) */}
                  <AnimatePresence>
                    {isActive && isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35 }}
                        className="lg:hidden overflow-hidden mt-3"
                      >
                        <div className="rounded-2xl overflow-hidden border border-white/10 aspect-[4/3]">
                          <iframe
                            src={tour.mapEmbedUrl}
                            width="100%"
                            height="100%"
                            style={{ border: 0 }}
                            allowFullScreen
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            title={`Carte ${tour.name}`}
                            className="w-full h-full"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          {/* Right: Sticky map (desktop only) */}
          <div className="hidden lg:block sticky top-24">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="rounded-3xl overflow-hidden border border-white/10 shadow-2xl"
            >
              {/* Map header */}
              <div className="bg-white/[0.04] border-b border-white/10 px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span className="font-display font-semibold text-sm text-white">
                    {tours.find((t) => t.id === activeMap)?.name}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-white/40">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {tours.find((t) => t.id === activeMap)?.approxTime}
                  </span>
                  <span>{tours.find((t) => t.id === activeMap)?.distance}</span>
                </div>
              </div>

              {/* Map */}
              <div className="relative aspect-[4/3]">
                <AnimatePresence mode="wait">
                  {tours.map(
                    (tour) =>
                      activeMap === tour.id && (
                        <motion.div
                          key={tour.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.4 }}
                          className="absolute inset-0"
                        >
                          <iframe
                            src={tour.mapEmbedUrl}
                            width="100%"
                            height="100%"
                            style={{ border: 0 }}
                            allowFullScreen
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            title={`Carte ${tour.name}`}
                            className="w-full h-full"
                          />
                        </motion.div>
                      )
                  )}
                </AnimatePresence>
              </div>

              {/* Map navigation dots */}
              <div className="bg-white/[0.04] border-t border-white/10 px-5 py-3 flex items-center justify-center gap-2">
                {tours.map((tour) => (
                  <button
                    key={tour.id}
                    onClick={() => {
                      setActiveMap(tour.id);
                      setExpandedTour(tour.id);
                    }}
                    className={cn(
                      "h-2 rounded-full transition-all duration-300",
                      activeMap === tour.id ? "w-8" : "w-2 hover:bg-white/30"
                    )}
                    style={{
                      background:
                        activeMap === tour.id ? tour.color : "rgba(255,255,255,0.15)",
                    }}
                  />
                ))}
              </div>
            </motion.div>

            {/* Group discount CTA under map */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="mt-6 rounded-2xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/15 p-5"
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-sm text-white">Offre Groupe</h4>
                  <p className="text-[11px] text-white/40">4+ personnes = tarif réduit</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3">
                {[
                  { count: "4-6", discount: "-15%" },
                  { count: "7-10", discount: "-20%" },
                  { count: "10+", discount: "-30%" },
                ].map((g) => (
                  <div
                    key={g.count}
                    className="text-center py-2 rounded-lg bg-white/[0.04] border border-white/10"
                  >
                    <div className="font-display font-bold text-primary text-sm">
                      {g.discount}
                    </div>
                    <div className="text-[10px] text-white/40">{g.count} pers.</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Mobile group pricing (visible only on mobile) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="lg:hidden mt-10 max-w-md mx-auto"
        >
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
            <h4 className="font-display font-bold text-base text-white text-center mb-3">
              Tarifs Groupe
            </h4>
            <div className="grid grid-cols-3 gap-2">
              {[
                { count: "4-6", discount: "-15%" },
                { count: "7-10", discount: "-20%" },
                { count: "10+", discount: "-30%" },
              ].map((g) => (
                <div
                  key={g.count}
                  className="text-center py-3 rounded-xl bg-primary/10 border border-primary/15"
                >
                  <div className="font-display font-bold text-primary text-lg">
                    {g.discount}
                  </div>
                  <div className="text-[11px] text-white/50 mt-0.5">{g.count} pers.</div>
                </div>
              ))}
            </div>
            <motion.a
              href="https://wa.me/212660880110?text=Bonjour%2C%20je%20souhaite%20r%C3%A9server%20un%20tour%20en%20groupe%20GoBike."
              target="_blank"
              rel="noopener"
              whileTap={{ scale: 0.95 }}
              className="w-full mt-4 gradient-go px-5 py-3 rounded-xl font-display font-semibold text-primary-foreground text-sm shadow-go inline-flex items-center justify-center gap-2"
            >
              Réserver un groupe <ArrowRight className="h-4 w-4" />
            </motion.a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
