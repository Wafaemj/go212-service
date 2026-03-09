import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog, DialogContent, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  Drawer, DrawerContent, DrawerTitle, DrawerDescription,
} from "@/components/ui/drawer";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Minus, Plus, Ticket, User, Mail, Phone,
  PartyPopper, ArrowRight, ArrowLeft, CheckCircle2,
  Crown, Star, Gem, Sparkles,
} from "lucide-react";
import { z } from "zod";

const bookingSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(100),
  email: z.string().trim().email("Adresse email invalide").max(255),
  phone: z.string().trim().min(6, "Numéro trop court").max(30),
});

export interface BookingTier {
  id: string;
  name: string;
  price: number;
  quantity: number;
  sold_count: number;
  image_url?: string | null;
  buy_link?: string | null;
}

type Step = "tier" | "tickets" | "info" | "success";

interface BookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventTitle: string;
  eventPrice: number;
  eventCurrency: string;
  available: number;
  tiers?: BookingTier[];
  onConfirm: (data: { name: string; email: string; phone: string; quantity: number; tier_id?: string; tier_name?: string; tier_price?: number }) => Promise<void>;
}

const stepVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0, scale: 0.97 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0, scale: 0.97 }),
};

const floatingParticles = Array.from({ length: 6 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  delay: Math.random() * 2,
  size: 4 + Math.random() * 8,
}));

const tierIconMap = [Ticket, Star, Crown, Gem, Sparkles];
const tierGradients = [
  "from-blue-500/10 to-blue-600/5 border-blue-500/30 hover:border-blue-500/60",
  "from-amber-500/10 to-amber-600/5 border-amber-500/30 hover:border-amber-500/60",
  "from-purple-500/10 to-purple-600/5 border-purple-500/30 hover:border-purple-500/60",
  "from-emerald-500/10 to-emerald-600/5 border-emerald-500/30 hover:border-emerald-500/60",
  "from-rose-500/10 to-rose-600/5 border-rose-500/30 hover:border-rose-500/60",
];
const tierSelectedGradients = [
  "from-blue-500/20 to-blue-600/10 border-blue-500 ring-2 ring-blue-500/30",
  "from-amber-500/20 to-amber-600/10 border-amber-500 ring-2 ring-amber-500/30",
  "from-purple-500/20 to-purple-600/10 border-purple-500 ring-2 ring-purple-500/30",
  "from-emerald-500/20 to-emerald-600/10 border-emerald-500 ring-2 ring-emerald-500/30",
  "from-rose-500/20 to-rose-600/10 border-rose-500 ring-2 ring-rose-500/30",
];

export default function BookingDialog({
  open, onOpenChange, eventTitle, eventPrice, eventCurrency, available, tiers, onConfirm,
}: BookingDialogProps) {
  const isMobile = useIsMobile();
  const hasTiers = tiers && tiers.length > 0;
  const initialStep: Step = hasTiers ? "tier" : "tickets";

  const [step, setStep] = useState<Step>(initialStep);
  const [dir, setDir] = useState(1);
  const [selectedTier, setSelectedTier] = useState<BookingTier | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedName, setConfirmedName] = useState("");

  const activePrice = selectedTier ? selectedTier.price : eventPrice;
  const activeAvailable = selectedTier ? (selectedTier.quantity - selectedTier.sold_count) : available;
  const total = activePrice * quantity;

  const steps: Step[] = hasTiers ? ["tier", "tickets", "info", "success"] : ["tickets", "info", "success"];
  const stepIndex = steps.indexOf(step);
  const progressSteps = steps.filter(s => s !== "success");

  const goNext = () => {
    setDir(1);
    const nextIdx = stepIndex + 1;
    if (nextIdx < steps.length) setStep(steps[nextIdx]);
  };
  const goBack = () => {
    setDir(-1);
    const prevIdx = stepIndex - 1;
    if (prevIdx >= 0) setStep(steps[prevIdx]);
  };

  const reset = () => {
    setStep(initialStep);
    setSelectedTier(null);
    setQuantity(1);
    setName("");
    setEmail("");
    setPhone("");
    setError("");
    setSubmitting(false);
    setConfirmedName("");
  };

  const handleClose = (val: boolean) => {
    if (!val) reset();
    onOpenChange(val);
  };

  const handleSubmit = async () => {
    const validation = bookingSchema.safeParse({ name, email, phone });
    if (!validation.success) {
      setError(validation.error.errors[0]?.message || "Données invalides");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await onConfirm({
        name: validation.data.name,
        email: validation.data.email,
        phone: validation.data.phone,
        quantity,
        tier_id: selectedTier?.id,
        tier_name: selectedTier?.name,
        tier_price: selectedTier?.price,
      });
      setConfirmedName(validation.data.name.split(" ")[0]);
      goNext();
    } catch {
      setError("Une erreur est survenue. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const headerContent = (
    <div className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-primary/60" />
      {floatingParticles.map((p) => (
        <motion.div
          key={p.id}
          className="absolute rounded-full bg-primary-foreground/20"
          style={{ width: p.size, height: p.size, left: `${p.x}%`, top: `${p.y}%` }}
          animate={{ y: [-10, 10, -10], opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 3, repeat: Infinity, delay: p.delay, ease: "easeInOut" }}
        />
      ))}
      <div className="relative px-5 py-4 sm:px-6 sm:py-5">
        {isMobile ? (
          <h2 className="text-primary-foreground font-display text-lg font-bold">
            {step === "success" ? "🎉 Confirmé !" : eventTitle}
          </h2>
        ) : (
          <DialogTitle className="text-primary-foreground font-display text-xl font-bold">
            {step === "success" ? "🎉 Confirmé !" : eventTitle}
          </DialogTitle>
        )}
        {step !== "success" && (
          <p className="text-primary-foreground/70 text-xs sm:text-sm mt-1">
            {step === "tier" ? "Choisissez votre niveau" : activePrice === 0 ? "Événement gratuit" : `${activePrice} ${eventCurrency} / billet`}
          </p>
        )}
        {step !== "success" && (
          <div className="flex gap-2 mt-3 sm:mt-4">
            {progressSteps.map((_, i) => (
              <div key={i} className="flex-1 h-1 rounded-full overflow-hidden bg-primary-foreground/20">
                <motion.div
                  className="h-full bg-primary-foreground rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: stepIndex >= i ? "100%" : "0%" }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const bodyContent = (
    <div className="relative min-h-[280px] sm:min-h-[320px] px-5 py-4 sm:px-6 sm:py-5">
      <AnimatePresence mode="wait" custom={dir}>
        {/* ═══ TIER SELECTION ═══ */}
        {step === "tier" && hasTiers && (
          <motion.div
            key="tier"
            custom={dir}
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="space-y-4"
          >
            <div className="text-center space-y-1">
              <motion.div
                className="mx-auto w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-accent flex items-center justify-center"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                <Gem className="h-7 w-7 sm:h-8 sm:w-8 text-primary" />
              </motion.div>
              <h3 className="font-display text-base sm:text-lg font-bold text-foreground">
                Choisissez votre expérience
              </h3>
            </div>

            <div className="space-y-2.5">
              {tiers!.map((tier, i) => {
                const Icon = tierIconMap[i % tierIconMap.length];
                const isSelected = selectedTier?.id === tier.id;
                const tierAvailable = tier.quantity - tier.sold_count;
                const isSoldOut = tierAvailable <= 0;
                const gradient = isSelected
                  ? tierSelectedGradients[i % tierSelectedGradients.length]
                  : tierGradients[i % tierGradients.length];

                // If tier has a buy_link, clicking opens external link
                const handleTierClick = () => {
                  if (isSoldOut) return;
                  if (tier.buy_link) {
                    window.open(tier.buy_link, "_blank", "noopener");
                    return;
                  }
                  setSelectedTier(tier);
                };

                return (
                  <motion.button
                    key={tier.id}
                    type="button"
                    disabled={isSoldOut}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className={`w-full text-left rounded-xl border-2 bg-gradient-to-r transition-all duration-200 overflow-hidden ${gradient} ${isSoldOut ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                    onClick={handleTierClick}
                    whileTap={!isSoldOut ? { scale: 0.98 } : undefined}
                  >
                    {/* Tier image */}
                    {tier.image_url && (
                      <div className="relative h-24 sm:h-28 w-full overflow-hidden">
                        <img
                          src={tier.image_url}
                          alt={tier.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                      </div>
                    )}
                    <div className="p-3.5 sm:p-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${isSelected ? "bg-primary/20" : "bg-background/60"} transition-colors`}>
                          <Icon className={`h-5 w-5 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-display font-bold text-sm sm:text-base text-foreground">
                              {tier.name}
                            </span>
                            <span className="font-display font-black text-base sm:text-lg text-primary">
                              {tier.price === 0 ? "Gratuit" : `${tier.price} ${eventCurrency}`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-0.5">
                            <span className="text-[11px] text-muted-foreground">
                              {isSoldOut ? "Complet" : `${tierAvailable} place${tierAvailable > 1 ? "s" : ""}`}
                            </span>
                            {tier.buy_link && !isSoldOut && (
                              <span className="text-[10px] font-bold text-primary flex items-center gap-0.5">
                                Acheter ↗
                              </span>
                            )}
                            {isSelected && !tier.buy_link && (
                              <motion.span
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                className="text-[10px] font-bold text-primary uppercase tracking-wider"
                              >
                                ✓ Sélectionné
                              </motion.span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            <Button
              className="w-full h-11 sm:h-12 gradient-go text-primary-foreground shadow-go font-semibold text-sm sm:text-base rounded-xl"
              disabled={!selectedTier}
              onClick={goNext}
            >
              Continuer <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </motion.div>
        )}

        {/* ═══ QUANTITY ═══ */}
        {step === "tickets" && (
          <motion.div
            key="tickets"
            custom={dir}
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="space-y-5 sm:space-y-6"
          >
            <div className="text-center space-y-2">
              <motion.div
                className="mx-auto w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-accent flex items-center justify-center"
                animate={{ rotate: [0, -5, 5, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                <Ticket className="h-7 w-7 sm:h-8 sm:w-8 text-primary" />
              </motion.div>
              <h3 className="font-display text-base sm:text-lg font-bold text-foreground">
                Combien de billets ?
              </h3>
              {selectedTier && (
                <p className="text-xs text-primary font-semibold bg-primary/10 inline-block px-3 py-1 rounded-full">
                  {selectedTier.name} — {selectedTier.price === 0 ? "Gratuit" : `${selectedTier.price} ${eventCurrency}`}
                </p>
              )}
              <p className="text-xs sm:text-sm text-muted-foreground">
                {activeAvailable} place{activeAvailable > 1 ? "s" : ""} disponible{activeAvailable > 1 ? "s" : ""}
              </p>
            </div>

            <div className="flex items-center justify-center gap-5 sm:gap-6">
              <Button
                type="button" variant="outline" size="icon"
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl border-2 hover:border-primary transition-colors"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus className="h-5 w-5" />
              </Button>
              <motion.span
                key={quantity}
                initial={{ scale: 1.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="font-display text-4xl sm:text-5xl font-black text-foreground w-14 sm:w-16 text-center"
              >
                {quantity}
              </motion.span>
              <Button
                type="button" variant="outline" size="icon"
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl border-2 hover:border-primary transition-colors"
                onClick={() => setQuantity((q) => Math.min(activeAvailable, q + 1))}
              >
                <Plus className="h-5 w-5" />
              </Button>
            </div>

            <motion.div className="text-center p-3 sm:p-4 rounded-2xl bg-accent/50 border border-border/50" layout>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-1">Total</p>
              <motion.p
                key={total}
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                className="font-display text-2xl sm:text-3xl font-black text-primary"
              >
                {activePrice === 0 ? "Gratuit" : `${total} ${eventCurrency}`}
              </motion.p>
            </motion.div>

            <div className="flex gap-3">
              {hasTiers && (
                <Button type="button" variant="outline" className="flex-1 h-11 sm:h-12 rounded-xl text-sm" onClick={goBack}>
                  <ArrowLeft className="h-4 w-4 mr-1" /> Retour
                </Button>
              )}
              <Button
                className={`${hasTiers ? "flex-1" : "w-full"} h-11 sm:h-12 gradient-go text-primary-foreground shadow-go font-semibold text-sm sm:text-base rounded-xl`}
                onClick={goNext}
              >
                Continuer <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ═══ INFO ═══ */}
        {step === "info" && (
          <motion.div
            key="info"
            custom={dir}
            variants={stepVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="space-y-4 sm:space-y-5"
          >
            <div className="text-center space-y-1">
              <h3 className="font-display text-base sm:text-lg font-bold text-foreground">
                Vos informations
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Pour recevoir vos billets par email
              </p>
            </div>

            <div className="space-y-3 sm:space-y-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Nom complet
                </Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Votre nom complet"
                  className="h-10 sm:h-11 rounded-xl border-2 focus-visible:ring-primary/30 text-sm" />
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" /> Email
                </Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemple.com"
                  className="h-10 sm:h-11 rounded-xl border-2 focus-visible:ring-primary/30 text-sm" />
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" /> Téléphone
                </Label>
                <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+212 6XX XXX XXX"
                  className="h-10 sm:h-11 rounded-xl border-2 focus-visible:ring-primary/30 text-sm" />
              </div>
            </div>

            {error && (
              <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}
                className="text-xs sm:text-sm text-destructive text-center font-medium">
                {error}
              </motion.p>
            )}

            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1 h-10 sm:h-11 rounded-xl text-sm" onClick={goBack}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Retour
              </Button>
              <Button
                className="flex-1 h-10 sm:h-11 gradient-go text-primary-foreground shadow-go font-semibold rounded-xl text-sm"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? (
                  <motion.div className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                    animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} />
                ) : (
                  <>Confirmer <CheckCircle2 className="h-4 w-4 ml-1" /></>
                )}
              </Button>
            </div>
          </motion.div>
        )}

        {/* ═══ SUCCESS ═══ */}
        {step === "success" && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: "backOut" }}
            className="flex flex-col items-center justify-center text-center space-y-4 sm:space-y-5 py-2 sm:py-4"
          >
            <div className="relative">
              <motion.div
                animate={{ scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center"
              >
                <PartyPopper className="h-8 w-8 sm:h-10 sm:w-10 text-primary" />
              </motion.div>
            </div>

            <div className="space-y-2">
              <motion.h3 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                className="font-display text-xl sm:text-2xl font-black text-foreground">
                Merci {confirmedName} ! 🎉
              </motion.h3>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
                className="text-muted-foreground text-xs sm:text-sm leading-relaxed max-w-[280px] sm:max-w-xs mx-auto">
                Votre réservation pour{" "}
                <span className="font-semibold text-foreground">{eventTitle}</span>{" "}
                est confirmée ! Vos billets arrivent par email.
              </motion.p>
            </div>

            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="w-full space-y-2.5 sm:space-y-3 pt-1 sm:pt-2">
              {selectedTier && (
                <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-accent/50 border border-border/50 text-xs sm:text-sm">
                  <span className="text-muted-foreground">Niveau</span>
                  <span className="font-bold text-foreground">{selectedTier.name}</span>
                </div>
              )}
              <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-accent/50 border border-border/50 text-xs sm:text-sm">
                <span className="text-muted-foreground">Billets</span>
                <span className="font-bold text-foreground">{quantity}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-accent/50 border border-border/50 text-xs sm:text-sm">
                <span className="text-muted-foreground">Total</span>
                <span className="font-bold text-primary">
                  {activePrice === 0 ? "Gratuit" : `${total} ${eventCurrency}`}
                </span>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
              <Button className="gradient-go text-primary-foreground shadow-go px-6 sm:px-8 h-10 sm:h-11 rounded-xl font-semibold text-sm"
                onClick={() => handleClose(false)}>
                Parfait !
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleClose}>
        <DrawerContent className="border-border/50 bg-background max-h-[90dvh]">
          <VisuallyHidden.Root>
            <DrawerTitle>Réservation - {eventTitle}</DrawerTitle>
            <DrawerDescription>Réservez vos billets pour {eventTitle}</DrawerDescription>
          </VisuallyHidden.Root>
          <div className="overflow-y-auto">
            {headerContent}
            {bodyContent}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden border-border/50 bg-background gap-0">
        <VisuallyHidden.Root>
          <DialogTitle>Réservation - {eventTitle}</DialogTitle>
          <DialogDescription>Réservez vos billets pour {eventTitle}</DialogDescription>
        </VisuallyHidden.Root>
        {headerContent}
        {bodyContent}
      </DialogContent>
    </Dialog>
  );
}
