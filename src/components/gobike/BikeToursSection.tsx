import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Users, Clock, MapPin, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLngExpression } from "leaflet";

/* ─── Tour data ─── */
interface Tour {
  id: string;
  name: string;
  description: string;
  skillLevel: number;
  approxTime: string;
  distance: string;
  color: string;
  colorRgb: string;
  accentGradient: string;
  route: LatLngExpression[];
  center: LatLngExpression;
  zoom: number;
  highlights: string[];
  elevation: number[];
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
    colorRgb: "#2ea043",
    accentGradient: "from-[hsl(142,72%,42%)] to-[hsl(142,60%,55%)]",
    center: [33.5850, -7.6600],
    zoom: 13,
    route: [
      [33.5950, -7.6700], [33.5935, -7.6680], [33.5910, -7.6650],
      [33.5880, -7.6630], [33.5860, -7.6600], [33.5840, -7.6560],
      [33.5830, -7.6520], [33.5825, -7.6480], [33.5830, -7.6440],
      [33.5850, -7.6410], [33.5870, -7.6390], [33.5900, -7.6380],
      [33.5930, -7.6390], [33.5950, -7.6420], [33.5960, -7.6460],
      [33.5955, -7.6500], [33.5940, -7.6540], [33.5920, -7.6570],
      [33.5900, -7.6600], [33.5880, -7.6640], [33.5870, -7.6670],
      [33.5880, -7.6690], [33.5900, -7.6700], [33.5920, -7.6710],
      [33.5940, -7.6705], [33.5950, -7.6700],
    ],
    highlights: ["Corniche", "Anfa Supérieure", "Vue océan"],
    elevation: [5, 8, 12, 18, 25, 35, 50, 65, 80, 95, 110, 120, 115, 100, 85, 70, 55, 40, 30, 20, 15, 10, 8, 6, 5, 5],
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
    colorRgb: "#e88c1a",
    accentGradient: "from-[hsl(32,95%,55%)] to-[hsl(32,80%,65%)]",
    center: [33.5450, -7.7500],
    zoom: 12,
    route: [
      [33.5900, -7.6200], [33.5850, -7.6350], [33.5800, -7.6500],
      [33.5750, -7.6650], [33.5700, -7.6800], [33.5650, -7.6950],
      [33.5600, -7.7100], [33.5550, -7.7250], [33.5500, -7.7400],
      [33.5450, -7.7550], [33.5400, -7.7700], [33.5350, -7.7850],
      [33.5300, -7.8000], [33.5250, -7.8100], [33.5200, -7.8200],
      [33.5150, -7.8300], [33.5100, -7.8400], [33.5050, -7.8500],
    ],
    highlights: ["Coach expérimenté", "Entraînement spécifique", "50km de route"],
    elevation: [10, 15, 25, 40, 60, 85, 110, 130, 145, 150, 140, 120, 95, 70, 50, 35, 20, 10],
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
    colorRgb: "#9b59b6",
    accentGradient: "from-[hsl(280,60%,55%)] to-[hsl(300,50%,65%)]",
    center: [33.5880, -7.6050],
    zoom: 13,
    route: [
      [33.5731, -7.6120], [33.5750, -7.6080], [33.5780, -7.6040],
      [33.5810, -7.6000], [33.5840, -7.5960], [33.5870, -7.5920],
      [33.5900, -7.5890], [33.5930, -7.5860], [33.5960, -7.5840],
      [33.5990, -7.5870], [33.6010, -7.5910], [33.6030, -7.5960],
      [33.6050, -7.6000], [33.6040, -7.6050], [33.6020, -7.6090],
      [33.5990, -7.6110], [33.5960, -7.6100], [33.5930, -7.6080],
      [33.5900, -7.6050], [33.5870, -7.6020], [33.5840, -7.6000],
      [33.5810, -7.6030], [33.5780, -7.6060], [33.5760, -7.6090],
      [33.5740, -7.6110], [33.5731, -7.6120],
    ],
    highlights: ["Sites historiques", "Ancienne Médina", "Habous"],
    elevation: [15, 20, 30, 45, 65, 90, 110, 125, 135, 140, 130, 115, 95, 80, 65, 50, 40, 35, 30, 28, 25, 22, 20, 18, 16, 15],
  },
];

/* ─── Animated route polyline that traces itself ─── */
function AnimatedRoute({ route, color, isPlaying, progress }: {
  route: LatLngExpression[];
  color: string;
  isPlaying: boolean;
  progress: number;
}) {
  const visibleCount = Math.max(2, Math.floor(route.length * progress));
  const visibleRoute = route.slice(0, visibleCount);
  const trailRoute = route.slice(0, Math.max(2, Math.floor(route.length * Math.max(0, progress - 0.15))));

  return (
    <>
      {/* Glow trail */}
      <Polyline
        positions={visibleRoute}
        pathOptions={{
          color: color,
          weight: 8,
          opacity: 0.15,
          lineCap: "round",
          lineJoin: "round",
        }}
      />
      {/* Main route */}
      <Polyline
        positions={visibleRoute}
        pathOptions={{
          color: color,
          weight: 4,
          opacity: 0.9,
          lineCap: "round",
          lineJoin: "round",
        }}
      />
      {/* Trail (faded past) */}
      {trailRoute.length >= 2 && (
        <Polyline
          positions={trailRoute}
          pathOptions={{
            color: color,
            weight: 3,
            opacity: 0.3,
            lineCap: "round",
            lineJoin: "round",
            dashArray: "4 8",
          }}
        />
      )}
      {/* Current position marker */}
      {visibleRoute.length > 0 && (
        <CircleMarker
          center={visibleRoute[visibleRoute.length - 1]}
          radius={isPlaying ? 7 : 6}
          pathOptions={{
            color: "white",
            weight: 3,
            fillColor: color,
            fillOpacity: 1,
          }}
        />
      )}
      {/* Start marker */}
      <CircleMarker
        center={route[0]}
        radius={5}
        pathOptions={{ color: "white", weight: 2, fillColor: color, fillOpacity: 0.8 }}
      >
        <Tooltip permanent direction="top" offset={[0, -8]}
          className="!bg-transparent !border-0 !shadow-none !p-0">
          <span className="px-2 py-0.5 rounded-full bg-black/80 text-white text-[10px] font-bold">
            DÉPART
          </span>
        </Tooltip>
      </CircleMarker>
      {/* End marker */}
      <CircleMarker
        center={route[route.length - 1]}
        radius={5}
        pathOptions={{ color: "white", weight: 2, fillColor: color, fillOpacity: 0.5 }}
      >
        <Tooltip permanent direction="top" offset={[0, -8]}
          className="!bg-transparent !border-0 !shadow-none !p-0">
          <span className="px-2 py-0.5 rounded-full bg-black/80 text-white text-[10px] font-bold">
            ARRIVÉE
          </span>
        </Tooltip>
      </CircleMarker>
    </>
  );
}

/* ─── Map view controller ─── */
function MapController({ center, zoom }: { center: LatLngExpression; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.2 });
  }, [center, zoom, map]);
  return null;
}

/* ─── Elevation chart ─── */
function ElevationProfile({ elevation, color, progress }: {
  elevation: number[];
  color: string;
  progress: number;
}) {
  const maxElev = Math.max(...elevation);
  const width = 100;
  const height = 40;
  const points = elevation.map((e, i) => {
    const x = (i / (elevation.length - 1)) * width;
    const y = height - (e / maxElev) * (height - 4);
    return `${x},${y}`;
  });
  const pathD = `M ${points.join(" L ")}`;
  const areaD = `${pathD} L ${width},${height} L 0,${height} Z`;
  const activeIndex = Math.floor(progress * (elevation.length - 1));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" preserveAspectRatio="none">
      {/* Filled area */}
      <defs>
        <linearGradient id={`elev-grad-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
        <clipPath id={`elev-clip-${color}`}>
          <rect x="0" y="0" width={`${progress * 100}%`} height={height} />
        </clipPath>
      </defs>
      {/* Full area (faded) */}
      <path d={areaD} fill={`url(#elev-grad-${color})`} opacity="0.3" />
      {/* Active area */}
      <path d={areaD} fill={`url(#elev-grad-${color})`} clipPath={`url(#elev-clip-${color})`} />
      {/* Line */}
      <path d={pathD} fill="none" stroke={color} strokeWidth="1" opacity="0.3" />
      {/* Active line */}
      <path d={pathD} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round"
        strokeDasharray={`${progress * 100}% 100%`} />
      {/* Current point */}
      {activeIndex < elevation.length && (
        <circle
          cx={(activeIndex / (elevation.length - 1)) * width}
          cy={height - (elevation[activeIndex] / maxElev) * (height - 4)}
          r="2" fill={color} stroke="white" strokeWidth="1"
        />
      )}
    </svg>
  );
}

/* ─── Skill bar ─── */
function SkillBar({ level, color }: { level: number; color: string }) {
  return (
    <div className="relative w-full h-1.5 rounded-full bg-border/40 overflow-hidden">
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

/* ─── Main section ─── */
export default function BikeToursSection() {
  const [activeTour, setActiveTour] = useState<string>(tours[0].id);
  const [expandedTour, setExpandedTour] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const animRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const sectionRef = useRef<HTMLElement>(null);
  const hasStarted = useRef(false);

  const currentTour = useMemo(() => tours.find(t => t.id === activeTour)!, [activeTour]);

  // Auto-play when section comes into view
  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStarted.current) {
          hasStarted.current = true;
          setIsPlaying(true);
        }
      },
      { threshold: 0.3 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Animation loop — loops continuously
  useEffect(() => {
    if (!isPlaying) return;
    const speed = 0.06;
    const animate = (time: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = time;
      const delta = (time - lastTimeRef.current) / 1000;
      lastTimeRef.current = time;
      setProgress(prev => {
        const next = prev + delta * speed;
        if (next >= 1) return 0; // loop
        return next;
      });
      animRef.current = requestAnimationFrame(animate);
    };
    lastTimeRef.current = 0;
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [isPlaying]);

  const handleTourChange = (tourId: string) => {
    setActiveTour(tourId);
    setExpandedTour(tourId);
    setProgress(0);
    setIsPlaying(true);
  };

  return (
    <section ref={sectionRef} className="py-24 md:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-go-surface" />
      <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-primary/[0.06] blur-[150px]" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[hsl(280,60%,55%)]/[0.04] blur-[120px]" />

      <div className="container mx-auto px-4 relative z-10">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="text-center mb-16">
          <motion.span initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
            className="inline-block px-4 py-1.5 rounded-full bg-primary/10 border border-primary/15 text-primary font-display font-semibold text-xs uppercase tracking-[0.2em] mb-5">
            Explorez Casablanca
          </motion.span>
          <h2 className="font-display text-3xl sm:text-4xl md:text-6xl font-bold tracking-tight text-foreground mb-4">
            Nos <span className="text-gradient">circuits</span>
          </h2>
          <p className="text-muted-foreground text-base md:text-lg max-w-xl mx-auto">
            Des parcours guidés uniques pour découvrir Casablanca à vélo. Le tracé s'anime en temps réel.
          </p>
        </motion.div>

        {/* Group Offer Banner */}
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="max-w-5xl mx-auto mb-14">
          <div className="relative rounded-2xl overflow-hidden border border-primary/15 bg-card">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary/[0.02] to-transparent" />
            <div className="relative flex flex-col sm:flex-row items-center gap-4 sm:gap-8 p-5 sm:p-6">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                <Users className="h-7 w-7 text-primary" />
              </div>
              <div className="flex-1 text-center sm:text-left">
                <h3 className="font-display font-bold text-lg text-foreground mb-1">
                  Offre Groupe — Jusqu'à <span className="text-primary">-30%</span>
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Réservez à 4+ et bénéficiez de tarifs dégressifs. Idéal pour les équipes, familles ou groupes d'amis.
                </p>
              </div>
              <motion.a href="https://wa.me/212660880110?text=Bonjour%2C%20je%20souhaite%20r%C3%A9server%20un%20tour%20en%20groupe%20GoBike."
                target="_blank" rel="noopener" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="shrink-0 gradient-go px-5 py-2.5 rounded-xl font-display font-semibold text-primary-foreground text-sm shadow-go inline-flex items-center gap-2 whitespace-nowrap">
                Réserver un groupe <ArrowRight className="h-4 w-4" />
              </motion.a>
            </div>
          </div>
        </motion.div>

        {/* Main layout: tours + live map */}
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.3fr] gap-6 lg:gap-10 items-start">

          {/* Left: Tour cards */}
          <div className="space-y-3">
            {tours.map((tour, i) => {
              const isActive = activeTour === tour.id;
              const isExpanded = expandedTour === tour.id;
              return (
                <motion.div key={tour.id} initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                  <button
                    onClick={() => handleTourChange(tour.id)}
                    className={cn(
                      "w-full text-left rounded-2xl border transition-all duration-300 overflow-hidden group",
                      isActive ? "border-white/20 bg-white/[0.06]" : "border-white/8 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]"
                    )}>
                    <div className="p-4 md:p-5">
                      {/* Header row */}
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative">
                            <div className="w-3 h-3 rounded-full shrink-0" style={{ background: tour.color }} />
                            {isActive && (
                              <motion.div className="absolute inset-0 rounded-full" style={{ background: tour.color }}
                                animate={{ scale: [1, 1.8, 1], opacity: [0.6, 0, 0.6] }}
                                transition={{ duration: 2, repeat: Infinity }} />
                            )}
                          </div>
                          <h3 className="font-display font-bold text-sm md:text-base text-white truncate">{tour.name}</h3>
                        </div>
                        <motion.div animate={{ rotate: isExpanded ? 180 : 0 }} transition={{ duration: 0.3 }}>
                          <ChevronDown className="h-4 w-4 text-white/30" />
                        </motion.div>
                      </div>

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {tour.highlights.map(h => (
                          <span key={h} className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/8 text-[10px] font-medium text-white/50">
                            {h}
                          </span>
                        ))}
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2 mb-2">
                        {[
                          { label: "Niveau", value: `${tour.skillLevel}%` },
                          { label: "Durée", value: tour.approxTime },
                          { label: "Distance", value: tour.distance },
                        ].map(stat => (
                          <div key={stat.label} className="text-center py-1.5 rounded-lg bg-white/[0.03]">
                            <div className="font-display font-bold text-xs text-white">{stat.value}</div>
                            <div className="text-[9px] uppercase tracking-wider text-white/25 font-medium">{stat.label}</div>
                          </div>
                        ))}
                      </div>

                      <SkillBar level={tour.skillLevel} color={tour.colorRgb} />
                    </div>

                    {/* Expanded details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden">
                          <div className="px-4 md:px-5 pb-4 md:pb-5 pt-0">
                            <div className="border-t border-white/8 pt-3">
                              <p className="text-xs text-white/40 leading-relaxed mb-3">{tour.description}</p>
                              <motion.a
                                href={`https://wa.me/212660880110?text=${encodeURIComponent(`Bonjour, je souhaite réserver le tour "${tour.name}" GoBike.`)}`}
                                target="_blank" rel="noopener" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                className={cn("inline-flex items-center gap-2 px-4 py-2 rounded-xl font-display font-semibold text-xs text-white shadow-lg bg-gradient-to-r", tour.accentGradient)}
                                onClick={e => e.stopPropagation()}>
                                Réserver ce tour <ArrowRight className="h-3.5 w-3.5" />
                              </motion.a>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                </motion.div>
              );
            })}

            {/* Mobile group pricing */}
            <div className="lg:hidden mt-4 rounded-2xl bg-white/[0.04] border border-white/10 p-4">
              <h4 className="font-display font-bold text-sm text-white text-center mb-3">Tarifs Groupe</h4>
              <div className="grid grid-cols-3 gap-2">
                {[{ count: "4-6", discount: "-15%" }, { count: "7-10", discount: "-20%" }, { count: "10+", discount: "-30%" }].map(g => (
                  <div key={g.count} className="text-center py-2.5 rounded-xl bg-primary/10 border border-primary/15">
                    <div className="font-display font-bold text-primary text-sm">{g.discount}</div>
                    <div className="text-[10px] text-white/40 mt-0.5">{g.count} pers.</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Interactive map */}
          <div className="sticky top-24">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }} transition={{ duration: 0.5 }}
              className="rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-go-dark">

              {/* Map header with controls */}
              <div className="bg-white/[0.04] border-b border-white/8 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full" style={{ background: currentTour.colorRgb }} />
                  <span className="font-display font-semibold text-sm text-white">{currentTour.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-white/30 flex items-center gap-1">
                    <Clock className="h-3 w-3" />{currentTour.approxTime}
                  </span>
                  <span className="text-[11px] text-white/30">{currentTour.distance}</span>
                </div>
              </div>

              {/* Map */}
              <div className="relative aspect-[4/3] md:aspect-[16/10]">
                <MapContainer
                  center={currentTour.center}
                  zoom={currentTour.zoom}
                  className="w-full h-full"
                  zoomControl={false}
                  attributionControl={false}
                  scrollWheelZoom={false}
                  dragging={true}
                  doubleClickZoom={false}
                  style={{ background: "#0d1117" }}
                >
                  <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    maxZoom={19}
                  />
                  <MapController center={currentTour.center} zoom={currentTour.zoom} />
                  <AnimatedRoute
                    route={currentTour.route}
                    color={currentTour.colorRgb}
                    isPlaying={isPlaying}
                    progress={progress}
                  />
                </MapContainer>

                {/* Play overlay when not started */}
                {progress === 0 && !isPlaying && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[1px] cursor-pointer z-[500]"
                    onClick={handlePlay}
                  >
                    <motion.div
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      className="w-16 h-16 rounded-full flex items-center justify-center shadow-2xl"
                      style={{ background: currentTour.colorRgb }}
                    >
                      <Play className="h-7 w-7 text-white ml-1" fill="white" />
                    </motion.div>
                  </motion.div>
                )}
              </div>

              {/* Elevation profile + controls */}
              <div className="bg-white/[0.03] border-t border-white/8 px-4 py-3">
                {/* Controls row */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <button onClick={handlePlay} disabled={isPlaying}
                      className={cn("w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                        isPlaying ? "bg-white/5 text-white/20" : "bg-white/10 text-white hover:bg-white/15")}>
                      <Play className="h-3.5 w-3.5 ml-0.5" fill="currentColor" />
                    </button>
                    <button onClick={handleReset}
                      className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white hover:bg-white/15 transition-all">
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-[11px] text-white/30 font-mono ml-1">
                      {Math.round(progress * 100)}%
                    </span>
                  </div>
                  <div className="text-[10px] text-white/20 uppercase tracking-wider font-medium">
                    Profil d'élévation
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1 rounded-full bg-white/5 mb-2 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ width: `${progress * 100}%`, background: currentTour.colorRgb }}
                  />
                </div>

                {/* Elevation chart */}
                <div className="h-10">
                  <ElevationProfile
                    elevation={currentTour.elevation}
                    color={currentTour.colorRgb}
                    progress={progress}
                  />
                </div>
              </div>

              {/* Tour navigation dots */}
              <div className="bg-white/[0.02] border-t border-white/5 px-4 py-2.5 flex items-center justify-center gap-2">
                {tours.map(tour => (
                  <button key={tour.id} onClick={() => handleTourChange(tour.id)}
                    className={cn("h-1.5 rounded-full transition-all duration-300",
                      activeTour === tour.id ? "w-8" : "w-1.5 hover:bg-white/25")}
                    style={{ background: activeTour === tour.id ? tour.colorRgb : "rgba(255,255,255,0.1)" }} />
                ))}
              </div>
            </motion.div>

            {/* Desktop group discount */}
            <motion.div initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: 0.3 }} className="hidden lg:block mt-5 rounded-2xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/12 p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
                  <Users className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h4 className="font-display font-bold text-xs text-white">Offre Groupe</h4>
                  <p className="text-[10px] text-white/30">4+ personnes = tarif réduit</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 mt-2">
                {[{ count: "4-6", discount: "-15%" }, { count: "7-10", discount: "-20%" }, { count: "10+", discount: "-30%" }].map(g => (
                  <div key={g.count} className="text-center py-1.5 rounded-lg bg-white/[0.04] border border-white/8">
                    <div className="font-display font-bold text-primary text-xs">{g.discount}</div>
                    <div className="text-[9px] text-white/30">{g.count} pers.</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
