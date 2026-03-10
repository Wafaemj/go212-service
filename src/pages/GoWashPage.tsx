import React, { useState, useRef } from "react";
import Layout from "@/components/Layout";
import { motion, AnimatePresence } from "framer-motion";
import { Droplets, ArrowRight, Check, ChevronRight, Leaf, Clock, Shield, Sparkles, MapPin, Phone, Car, Calendar, CheckCircle2, MessageCircle, User, Zap, Crown, Diamond, Star, Search, HelpCircle, Navigation, Loader2, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { locateUser } from "@/lib/geolocation";

import { SEO } from "@/components/SEO";
import AnimatedSection from "@/components/AnimatedSection";
import washHero from "@/assets/wash-hero.jpg";
import vehicleCitadine from "@/assets/vehicle-citadine.png";
import vehicleBerline from "@/assets/vehicle-berline.png";
import vehicleSuvMoyen from "@/assets/vehicle-suv-moyen.png";
import vehicleSuvGrand from "@/assets/vehicle-suv-grand.png";
import vehicleMoto from "@/assets/vehicle-moto.png";

import brandAudi from "@/assets/brands/audi.png";
import brandBmw from "@/assets/brands/bmw.png";
import brandCitroen from "@/assets/brands/citroen.png";
import brandDacia from "@/assets/brands/dacia.png";
import brandFiat from "@/assets/brands/fiat.png";
import brandFord from "@/assets/brands/ford.png";
import brandHonda from "@/assets/brands/honda.png";
import brandHyundai from "@/assets/brands/hyundai.png";
import brandJaguar from "@/assets/brands/jaguar.png";
import brandJeep from "@/assets/brands/jeep.png";
import brandKia from "@/assets/brands/kia.png";
import brandLandRover from "@/assets/brands/land-rover.png";
import brandLexus from "@/assets/brands/lexus.png";
import brandMazda from "@/assets/brands/mazda.png";
import brandMercedes from "@/assets/brands/mercedes-benz.png";
import brandMini from "@/assets/brands/mini.png";
import brandMitsubishi from "@/assets/brands/mitsubishi.png";
import brandNissan from "@/assets/brands/nissan.png";
import brandOpel from "@/assets/brands/opel.png";
import brandPeugeot from "@/assets/brands/peugeot.png";
import brandPorsche from "@/assets/brands/porsche.png";
import brandRenault from "@/assets/brands/renault.png";
import brandSeat from "@/assets/brands/seat.png";
import brandSkoda from "@/assets/brands/skoda.png";
import brandSuzuki from "@/assets/brands/suzuki.png";
import brandTesla from "@/assets/brands/tesla.png";
import brandToyota from "@/assets/brands/toyota.png";
import brandVolkswagen from "@/assets/brands/volkswagen.png";
import brandVolvo from "@/assets/brands/volvo.png";
import brandAlfaRomeo from "@/assets/brands/alfa-romeo.png";
import brandChevrolet from "@/assets/brands/chevrolet.png";
import brandMg from "@/assets/brands/mg.png";
import brandSubaru from "@/assets/brands/subaru.png";
import brandCupra from "@/assets/brands/cupra.png";
import brandDs from "@/assets/brands/ds.png";

type VehicleType = "citadine" | "berline" | "suv_moyen" | "suv_grand" | "moto_petite" | "moto_grande";

interface WashPack {
  name: string;
  price: number;
  services: string[];
  popular?: boolean;
}

const vehicleTypes = [
  { id: "citadine" as VehicleType, label: "Citadine", img: vehicleCitadine },
  { id: "berline" as VehicleType, label: "Berline", img: vehicleBerline },
  { id: "suv_moyen" as VehicleType, label: "SUV Moyen", img: vehicleSuvMoyen },
  { id: "suv_grand" as VehicleType, label: "Grand SUV", img: vehicleSuvGrand },
  { id: "moto_petite" as VehicleType, label: "Moto", img: vehicleMoto },
];

const packsByVehicle: Record<string, WashPack[]> = {
  citadine: [
    { name: "Essentiel", price: 60, services: ["Lavage carrosserie", "Nettoyage Intérieurs", "Aspiration Habitacle / Coffre", "Nettoyage Vitres", "Nettoyage Jantes", "Cirage Pneus"] },
    { name: "Extra", price: 110, services: ["Traitement taches Sièges / Tapis", "Lavage Carrosserie", "Aspiration Habitacle / Coffre", "Rénovation Plastique", "Nettoyage Vitres", "Décrassage Jantes", "Cirage Pneus"], popular: true },
    { name: "Premium", price: 150, services: ["Traitement taches Sièges / Tapis", "Traitement taches toit", "Rénovation Plastique", "Nettoyage Vitres", "Décrassage Jantes", "Cirage Pneus"] },
  ],
  berline: [
    { name: "Essentiel", price: 60, services: ["Lavage carrosserie", "Nettoyage Intérieurs", "Aspiration Habitacle / Coffre", "Nettoyage Vitres", "Nettoyage Jantes", "Cirage Pneus"] },
    { name: "Extra", price: 110, services: ["Traitement taches Sièges / Tapis", "Lavage Carrosserie", "Aspiration Habitacle / Coffre", "Rénovation Plastique", "Nettoyage Vitres", "Décrassage Jantes", "Cirage Pneus"], popular: true },
    { name: "Premium", price: 150, services: ["Traitement taches Sièges / Tapis", "Traitement taches toit", "Rénovation Plastique", "Nettoyage Vitres", "Décrassage Jantes", "Cirage Pneus"] },
  ],
  suv_moyen: [
    { name: "Essentiel", price: 70, services: ["Lavage carrosserie", "Nettoyage Intérieurs", "Aspiration Habitacle / Coffre", "Nettoyage Vitres", "Nettoyage Jantes", "Cirage Pneus"] },
    { name: "Extra", price: 120, services: ["Traitement taches Sièges / Tapis", "Lavage Carrosserie", "Aspiration Habitacle / Coffre", "Rénovation Plastique", "Nettoyage Vitres", "Décrassage Jantes", "Cirage Pneus"], popular: true },
    { name: "Premium", price: 160, services: ["Traitement taches Sièges / Tapis", "Traitement taches toit", "Rénovation Plastique", "Nettoyage Vitres", "Décrassage Jantes", "Cirage Pneus"] },
  ],
  suv_grand: [
    { name: "Essentiel", price: 80, services: ["Lavage carrosserie", "Nettoyage Intérieurs", "Aspiration Habitacle / Coffre", "Nettoyage Vitres", "Nettoyage Jantes", "Cirage Pneus"] },
    { name: "Extra", price: 130, services: ["Traitement taches Sièges / Tapis", "Lavage Carrosserie", "Aspiration Habitacle / Coffre", "Rénovation Plastique", "Nettoyage Vitres", "Décrassage Jantes", "Cirage Pneus"], popular: true },
    { name: "Premium", price: 170, services: ["Traitement taches Sièges / Tapis", "Traitement taches toit", "Rénovation Plastique", "Nettoyage Vitres", "Décrassage Jantes", "Cirage Pneus"] },
  ],
  moto_petite: [
    { name: "Lavage Complet", price: 35, services: ["Lavage complet sans eau", "Nettoyage jantes", "Polish carrosserie"], popular: true },
  ],
  moto_grande: [
    { name: "Lavage Complet", price: 45, services: ["Lavage complet sans eau", "Nettoyage jantes", "Polish carrosserie", "Protection cire"], popular: true },
  ],
};

const carBrands: { name: string; logo: string }[] = [
  { name: "Audi", logo: brandAudi },
  { name: "BMW", logo: brandBmw },
  { name: "Citroën", logo: brandCitroen },
  { name: "Dacia", logo: brandDacia },
  { name: "Fiat", logo: brandFiat },
  { name: "Ford", logo: brandFord },
  { name: "Honda", logo: brandHonda },
  { name: "Hyundai", logo: brandHyundai },
  { name: "Jaguar", logo: brandJaguar },
  { name: "Jeep", logo: brandJeep },
  { name: "Kia", logo: brandKia },
  { name: "Land Rover", logo: brandLandRover },
  { name: "Lexus", logo: brandLexus },
  { name: "Mazda", logo: brandMazda },
  { name: "Mercedes", logo: brandMercedes },
  { name: "Mini", logo: brandMini },
  { name: "Mitsubishi", logo: brandMitsubishi },
  { name: "Nissan", logo: brandNissan },
  { name: "Opel", logo: brandOpel },
  { name: "Peugeot", logo: brandPeugeot },
  { name: "Porsche", logo: brandPorsche },
  { name: "Renault", logo: brandRenault },
  { name: "Seat", logo: brandSeat },
  { name: "Škoda", logo: brandSkoda },
  { name: "Suzuki", logo: brandSuzuki },
  { name: "Tesla", logo: brandTesla },
  { name: "Toyota", logo: brandToyota },
  { name: "Volkswagen", logo: brandVolkswagen },
  { name: "Volvo", logo: brandVolvo },
  { name: "Alfa Romeo", logo: brandAlfaRomeo },
  { name: "Chevrolet", logo: brandChevrolet },
  { name: "MG", logo: brandMg },
  { name: "Subaru", logo: brandSubaru },
  { name: "Cupra", logo: brandCupra },
  { name: "DS", logo: brandDs },
];

const GoWashPage = () => {
  const [step, setStep] = useState(1);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType | null>(null);
  const [selectedPack, setSelectedPack] = useState<WashPack | null>(null);
  const [brand, setBrand] = useState("");
  const [customBrand, setCustomBrand] = useState("");
  const [brandSearch, setBrandSearch] = useState("");
  const [year, setYear] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("Casablanca");
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [showMotoChoice, setShowMotoChoice] = useState(false);
  const bookingRef = useRef<HTMLDivElement>(null);
  const infoFormRef = useRef<HTMLDivElement>(null);
  const totalSteps = 4;

  const filteredBrands = brandSearch.trim()
    ? carBrands.filter(b => b.name.toLowerCase().includes(brandSearch.toLowerCase()))
    : carBrands;

  const scrollToBooking = () => {
    setTimeout(() => {
      bookingRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };
  const isMoto = selectedVehicle === "moto_petite" || selectedVehicle === "moto_grande";

  const handleVehicleSelect = (v: VehicleType) => {
    if (v === "moto_petite") {
      // "moto_petite" is the generic moto card id – show sub-choice
      setShowMotoChoice(true);
      return;
    }
    setShowMotoChoice(false);
    setSelectedVehicle(v);
    setSelectedPack(null);
    setBrand("");
    setStep(2);
    scrollToBooking();
  };

  const handleMotoSelect = (v: VehicleType) => {
    setShowMotoChoice(false);
    setSelectedVehicle(v);
    setSelectedPack(null);
    setBrand("");
    setStep(2);
    scrollToBooking();
  };

  const handlePackSelect = (p: WashPack) => {
    setSelectedPack(p);
    setStep(3);
    scrollToBooking();
  };

  const handlePlaceOrder = () => {
    setStep(4);
    scrollToBooking();
  };

  const handleLocateMe = async () => {
    setLocating(true);
    try {
      const result = await locateUser();
      if (result) {
        setLocationCoords({ lat: result.lat, lng: result.lng });
        setAddress(result.address);
      }
    } finally {
      setLocating(false);
    }
  };

  const handleConfirmWhatsApp = () => {
    const vehicleLabel = selectedVehicle === "moto_petite" ? "Petite Moto" : selectedVehicle === "moto_grande" ? "Grande Moto" : vehicleTypes.find(v => v.id === selectedVehicle)?.label;
    const brandName = brand === "__other__" ? `Autre (${customBrand})` : brand;
    const brandLine = isMoto ? "" : `\n🏷️ Marque: ${brandName} (${year})`;
    const mapsLink = locationCoords ? `\n📌 Google Maps: https://www.google.com/maps?q=${locationCoords.lat},${locationCoords.lng}` : "";
    const msg = `Bonjour, je confirme ma commande GoWash :\n\n🚗 Véhicule: ${vehicleLabel}${brandLine}\n✨ Formule: ${selectedPack?.name}\n💰 Prix: ${selectedPack?.price} DH\n\n👤 ${name}\n📞 ${phone}\n🏙️ Ville: ${city}\n📍 ${address}${mapsLink}\n📅 Date: ${date}\n🕐 Heure: ${hour}`;
    window.open(`https://wa.me/212660880110?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <Layout>
      <SEO
        title="GoWash - Lavage Auto Écologique à Domicile | Nettoyage GO212"
        description="Lavage de voiture sans eau à domicile. Avec GoWash, économisez du temps et de l'eau. Réservez votre nettoyage automobile professionnel dès aujourd'hui."
        canonical="https://go212.ma/gowash"
        schema={{
          "@context": "https://schema.org",
          "@type": "Service",
          "name": "Lavage Auto écologique GoWash",
          "provider": {
            "@type": "Organization",
            "name": "GO212"
          }
        }}
      />
      <div className="pt-24" />

      {/* Booking Flow */}
      <AnimatedSection className="py-24">
        <div ref={bookingRef} className="container mx-auto px-4 max-w-4xl scroll-mt-24">
          {/* Progress bar */}
          <div className="flex items-center justify-center gap-2 mb-12">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold text-sm transition-colors ${
                  step >= s ? "gradient-go text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}>
                  {step > s ? <Check className="h-4 w-4" /> : s}
                </div>
                {s < 4 && <div className={`w-8 h-0.5 transition-colors ${step > s ? "bg-primary" : "bg-muted"}`} />}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* Step 1: Vehicle type */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 className="font-display text-3xl font-bold text-center mb-8">Quel est votre type de véhicule ?</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
                  {vehicleTypes.map((v, i) => (
                    <motion.button key={v.id} onClick={() => handleVehicleSelect(v.id)}
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                      className={`glass-card p-5 rounded-2xl text-center hover:border-primary/50 hover:shadow-go transition-all group cursor-pointer ${
                        selectedVehicle === v.id ? "border-primary ring-2 ring-primary/20" : ""
                      }`}>
                      <div className="h-24 flex items-center justify-center mb-3">
                        <img src={v.img} alt={v.label} className="h-full w-auto object-contain group-hover:scale-110 transition-transform duration-300" loading="lazy" decoding="async" />
                      </div>
                      <span className="font-display font-semibold text-sm">{v.label}</span>
                    </motion.button>
                  ))}
                </div>

                {/* Moto sub-choice overlay */}
                <AnimatePresence>
                  {showMotoChoice && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 20 }}
                      className="mt-8"
                    >
                      <h3 className="font-display text-xl font-bold text-center mb-4">Quel type de moto ?</h3>
                      <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                        <motion.button
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          onClick={() => handleMotoSelect("moto_petite")}
                          className="glass-card p-5 rounded-2xl text-center hover:border-primary/50 hover:shadow-go transition-all group cursor-pointer"
                        >
                          <div className="h-24 flex items-center justify-center mb-3">
                            <img src={vehicleMoto} alt="Petite Moto" className="h-full w-auto object-contain group-hover:scale-110 transition-transform duration-300 opacity-80" loading="lazy" decoding="async" />
                          </div>
                          <span className="font-display font-semibold text-sm">Petite Moto</span>
                        </motion.button>
                        <motion.button
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          onClick={() => handleMotoSelect("moto_grande")}
                          className="glass-card p-5 rounded-2xl text-center hover:border-primary/50 hover:shadow-go transition-all group cursor-pointer"
                        >
                          <div className="h-24 flex items-center justify-center mb-3">
                            <img src={vehicleMoto} alt="Grande Moto" className="h-full w-auto object-contain group-hover:scale-110 transition-transform duration-300" loading="lazy" decoding="async" />
                          </div>
                          <span className="font-display font-semibold text-sm">Grande Moto</span>
                        </motion.button>
                      </div>
                      <button onClick={() => setShowMotoChoice(false)} className="block mx-auto mt-4 text-sm text-muted-foreground hover:text-foreground">
                        ← Annuler
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {/* Step 2: Pack selection */}
            {step === 2 && selectedVehicle && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <button onClick={() => { setStep(1); setShowMotoChoice(false); }} className="text-sm text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1">
                  ← Changer de véhicule
                </button>
                <h2 className="font-display text-3xl font-bold text-center mb-8">Choisissez votre formule</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {packsByVehicle[selectedVehicle].map((p) => (
                    <button key={p.name} onClick={() => handlePackSelect(p)}
                      className={`glass-card p-6 rounded-2xl text-left hover:border-primary/50 transition-all relative ${
                        p.popular ? "border-primary ring-2 ring-primary/20" : ""
                      }`}>
                      {p.popular && (
                        <span className="absolute -top-3 right-4 px-3 py-1 rounded-full gradient-go text-primary-foreground text-xs font-semibold">
                          Populaire
                        </span>
                      )}
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-display text-xl font-bold">{p.name}</h3>
                        <span className="font-display text-2xl font-bold">{p.price} <span className="text-sm font-normal text-muted-foreground">DH</span></span>
                      </div>
                      <ul className="space-y-2">
                        {p.services.map((s) => (
                          <li key={s} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <Check className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                            {s}
                          </li>
                        ))}
                      </ul>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Step 3: Creative info form with brand logos */}
            {step === 3 && selectedPack && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <button onClick={() => setStep(2)} className="text-sm text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1">
                  ← Changer de formule
                </button>
                <h2 className="font-display text-3xl font-bold text-center mb-2">Détails de votre véhicule</h2>
                <p className="text-center text-muted-foreground mb-8">
                  {vehicleTypes.find(v => v.id === selectedVehicle)?.label} · {selectedPack.name} · <span className="text-primary font-semibold">{selectedPack.price} DH</span>
                </p>

                <div className="max-w-2xl mx-auto">
                  {/* Brand selection with logos - only for cars */}
                  {!isMoto && (
                    <div className="mb-8">
                      <label className="text-sm font-display font-semibold mb-4 flex items-center gap-2">
                        <Car className="h-4 w-4 text-primary" /> Sélectionnez la marque
                      </label>

                      {/* Selected brand chip */}
                      <AnimatePresence>
                        {brand && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ type: "spring", damping: 20, stiffness: 300 }}
                            className="mb-4 inline-flex items-center gap-3 px-5 py-3 rounded-2xl border-2 border-primary bg-primary/5 shadow-go"
                          >
                            {brand === "__other__" ? (
                              <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center">
                                <HelpCircle className="w-5 h-5 text-primary" />
                              </div>
                            ) : (
                              <img
                                src={carBrands.find(b => b.name === brand)?.logo}
                                alt={brand}
                                className="w-8 h-8 object-contain"
                              />
                            )}
                            <span className="font-display font-semibold text-sm">
                              {brand === "__other__" ? `Autre · ${customBrand || "..."}` : brand}
                            </span>
                            <button
                              onClick={() => { setBrand(""); setCustomBrand(""); setBrandSearch(""); }}
                              className="ml-1 p-1 rounded-full hover:bg-primary/10 transition-colors text-muted-foreground hover:text-foreground text-xs"
                            >
                              ✕
                            </button>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Custom brand input (when "Autre" is selected) */}
                      <AnimatePresence>
                        {brand === "__other__" && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden mb-4"
                          >
                            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                              Nom de la marque *
                            </label>
                            <input
                              type="text"
                              value={customBrand}
                              onChange={(e) => setCustomBrand(e.target.value)}
                              placeholder="Saisissez le nom de votre marque..."
                              className="w-full p-3.5 rounded-xl border-2 border-primary/30 bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                              autoFocus
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Brand grid - collapses when brand is selected */}
                      <AnimatePresence>
                        {!brand && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
                            className="overflow-hidden"
                          >
                            {/* Search bar */}
                            <div className="relative mb-4">
                              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <input
                                type="text"
                                value={brandSearch}
                                onChange={(e) => setBrandSearch(e.target.value)}
                                placeholder="Rechercher une marque..."
                                className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                              />
                            </div>

                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                              {filteredBrands.map((b, i) => (
                                <motion.button
                                  key={b.name}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: i * 0.015 }}
                                  onClick={() => {
                                    setBrand(b.name);
                                    setBrandSearch("");
                                    setTimeout(() => {
                                      infoFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                                    }, 450);
                                  }}
                                  className="relative p-4 rounded-2xl flex flex-col items-center justify-center gap-2.5 border-2 transition-all duration-200 cursor-pointer group border-border/60 bg-card hover:border-primary/40 hover:bg-accent/30 hover:shadow-md"
                                >
                                  <div className="w-12 h-12 flex items-center justify-center">
                                    <img
                                      src={b.logo}
                                      alt={b.name}
                                      className="max-w-full max-h-full object-contain group-hover:scale-110 transition-transform duration-200"
                                    />
                                  </div>
                                  <span className="text-xs font-medium text-foreground/80 leading-tight text-center truncate w-full">{b.name}</span>
                                </motion.button>
                              ))}

                              {/* "Autre marque" card */}
                              <motion.button
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: filteredBrands.length * 0.015 }}
                                onClick={() => {
                                  setBrand("__other__");
                                  setBrandSearch("");
                                  setTimeout(() => {
                                    infoFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                                  }, 450);
                                }}
                                className="relative p-4 rounded-2xl flex flex-col items-center justify-center gap-2.5 border-2 border-dashed transition-all duration-200 cursor-pointer group border-primary/40 bg-primary/5 hover:border-primary hover:bg-primary/10 hover:shadow-go"
                              >
                                <div className="w-12 h-12 flex items-center justify-center rounded-full bg-primary/15 group-hover:bg-primary/25 transition-colors">
                                  <HelpCircle className="w-6 h-6 text-primary" />
                                </div>
                                <span className="text-xs font-semibold text-primary leading-tight text-center">Autre marque</span>
                              </motion.button>
                            </div>

                            {/* No results */}
                            {filteredBrands.length === 0 && brandSearch.trim() && (
                              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-sm text-muted-foreground mt-4">
                                Aucune marque trouvée · Sélectionnez "Autre marque"
                              </motion.p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* Year + personal info in a sleek card */}
                  <motion.div
                    ref={infoFormRef}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="glass-card rounded-2xl p-6 space-y-4 scroll-mt-28"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-primary" /> Nom complet
                        </label>
                        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Votre nom"
                          className="w-full p-3.5 rounded-xl border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 text-primary" /> Téléphone
                        </label>
                        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+212 6 XX XX XX XX"
                          className="w-full p-3.5 rounded-xl border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-primary" /> Ville
                        </label>
                        <div className="flex gap-2">
                          <button type="button" className="flex-1 p-3.5 rounded-xl border-2 border-primary bg-primary/5 text-foreground font-semibold text-sm">
                            Casablanca
                          </button>
                          <button type="button" disabled className="flex-1 p-3.5 rounded-xl border border-border bg-muted/50 text-muted-foreground text-sm opacity-60 cursor-not-allowed relative">
                            Rabat <span className="block text-[10px] text-primary/60 font-medium">Bientôt</span>
                          </button>
                          <button type="button" disabled className="flex-1 p-3.5 rounded-xl border border-border bg-muted/50 text-muted-foreground text-sm opacity-60 cursor-not-allowed relative">
                            Marrakech <span className="block text-[10px] text-primary/60 font-medium">Bientôt</span>
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-primary" /> Adresse complète
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Votre adresse complète"
                            className="flex-1 p-3.5 rounded-xl border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all min-w-0" />
                          <button
                            type="button"
                            onClick={handleLocateMe}
                            disabled={locating}
                            className="px-4 py-3.5 rounded-xl gradient-go text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all disabled:opacity-50 inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-go"
                          >
                            {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
                            {locating ? "Localisation..." : "📍 Me localiser"}
                          </button>
                        </div>
                        {locationCoords && (
                          <p className="text-xs text-primary mt-1.5 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Position GPS capturée · lien Maps inclus
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-primary" /> Date
                        </label>
                        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
                          className="w-full p-3.5 rounded-xl border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-primary" /> Heure
                        </label>
                        <input type="time" value={hour} onChange={(e) => setHour(e.target.value)}
                          className="w-full p-3.5 rounded-xl border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" />
                      </div>
                    </div>

                    <button onClick={handlePlaceOrder} disabled={(!isMoto && (!brand || (brand === "__other__" && !customBrand.trim()))) || !phone || !address || !name || !city || !date || !hour}
                      className="w-full gradient-go px-8 py-4 rounded-2xl font-display font-semibold text-primary-foreground shadow-go hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 mt-2">
                      Passer la commande <ArrowRight className="h-5 w-5" />
                    </button>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* Step 4: Order confirmation */}
            {step === 4 && selectedPack && (
              <motion.div key="step4" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-lg mx-auto">
                <div className="text-center mb-8">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }}
                    className="inline-flex p-4 rounded-full bg-primary/10 mb-4">
                    <CheckCircle2 className="h-12 w-12 text-primary" />
                  </motion.div>
                  <h2 className="font-display text-3xl font-bold mb-2">Récapitulatif</h2>
                  <p className="text-muted-foreground">Vérifiez vos informations avant de confirmer</p>
                </div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                  className="glass-card rounded-2xl p-6 space-y-4 mb-6">
                  {/* Vehicle image */}
                  <div className="flex items-center gap-4 pb-4 border-b border-border">
                    <div className="h-16 w-20 flex-shrink-0">
                      <img src={isMoto ? vehicleMoto : vehicleTypes.find(v => v.id === selectedVehicle)?.img} alt="" className="h-full w-auto object-contain" />
                    </div>
                    <div>
                      <p className="font-display font-bold">{selectedVehicle === "moto_petite" ? "Petite Moto" : selectedVehicle === "moto_grande" ? "Grande Moto" : vehicleTypes.find(v => v.id === selectedVehicle)?.label}</p>
                      {!isMoto && <p className="text-sm text-muted-foreground">{brand} · {year}</p>}
                    </div>
                  </div>

                  {/* Order details */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-2"><Check className="h-3.5 w-3.5" /> Formule</span>
                      <span className="font-display font-semibold">{selectedPack.name}</span>
                    </div>
                    {!isMoto && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-2"><Car className="h-3.5 w-3.5" /> Marque</span>
                      <span className="font-medium">{brand}</span>
                    </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-2"><User className="h-3.5 w-3.5" /> Client</span>
                      <span className="font-medium">{name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> Téléphone</span>
                      <span className="font-medium">{phone}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> Ville</span>
                      <span className="font-medium">{city}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> Adresse</span>
                      <span className="font-medium text-right max-w-[200px] truncate">{address}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-2"><Calendar className="h-3.5 w-3.5" /> Date</span>
                      <span className="font-medium">{date}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-2"><Clock className="h-3.5 w-3.5" /> Heure</span>
                      <span className="font-medium">{hour}</span>
                    </div>
                  </div>

                  {/* Total */}
                  <div className="pt-4 border-t border-border flex items-center justify-between">
                    <span className="font-display font-bold text-lg">Total</span>
                    <span className="font-display font-bold text-2xl text-primary">{selectedPack.price} DH</span>
                  </div>
                </motion.div>

                <div className="space-y-3">
                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    onClick={handleConfirmWhatsApp}
                    className="w-full bg-[#25D366] hover:bg-[#1fb855] px-8 py-4 rounded-2xl font-display font-semibold text-white shadow-lg hover:shadow-xl transition-all inline-flex items-center justify-center gap-3"
                  >
                    <MessageCircle className="h-5 w-5" /> Confirmer via WhatsApp
                  </motion.button>
                  <button onClick={() => setStep(3)}
                    className="w-full px-8 py-3 rounded-2xl font-medium text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-all">
                    ← Modifier mes informations
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </AnimatedSection>

      {/* Pourquoi GoWash */}
      <section className="py-14 md:py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-10"
          >
            <h2 className="font-display text-2xl md:text-3xl font-bold">
              Pourquoi <span className="text-primary">GoWash</span> ?
            </h2>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-border rounded-2xl overflow-hidden border border-border">
            {[
              { num: "150L", label: "d'eau économisés par lavage" },
              { num: "30min", label: "de service rapide à domicile" },
              { num: "100%", label: "produits certifiés et sûrs" },
              { num: "5★", label: "résultats garantis" },
            ].map((item, i) => (
              <motion.div
                key={item.num}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="bg-card p-5 md:p-8 text-center"
              >
                <span className="font-display text-2xl md:text-3xl font-extrabold text-primary block mb-1">{item.num}</span>
                <span className="text-xs md:text-sm text-muted-foreground leading-tight">{item.label}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default GoWashPage;
