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
  Gem, ExternalLink, Download, Loader2,
} from "lucide-react";
import { generateTicketPdf, type TicketPdfData } from "@/lib/generate-ticket-pdf";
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

export interface BookingResult {
  bookingRef: string;
  ticketCodes: string[];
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
  bookingResult?: BookingResult | null;
  eventDate?: string;
  eventLocation?: string;
  eventImageUrl?: string | null;
  onConfirm: (data: { name: string; email: string; phone: string; quantity: number; tier_id?: string; tier_name?: string; tier_price?: number }) => Promise<void>;
}

const stepVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 40 : -40, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -40 : 40, opacity: 0 }),
};

export default function BookingDialog({
  open, onOpenChange, eventTitle, eventPrice, eventCurrency, available, tiers,
  bookingResult, eventDate, eventLocation, eventImageUrl, onConfirm,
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
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const activePrice = selectedTier ? selectedTier.price : eventPrice;
  const activeAvailable = selectedTier ? (selectedTier.quantity - selectedTier.sold_count) : available;
  const total = activePrice * quantity;

  const steps: Step[] = hasTiers ? ["tier", "tickets", "info", "success"] : ["tickets", "info", "success"];
  const stepIndex = steps.indexOf(step);
  const progressSteps = steps.filter(s => s !== "success");

  const goNext = () => { setDir(1); const n = stepIndex + 1; if (n < steps.length) setStep(steps[n]); };
  const goBack = () => { setDir(-1); const p = stepIndex - 1; if (p >= 0) setStep(steps[p]); };

  const reset = () => {
    setStep(initialStep); setSelectedTier(null); setQuantity(1);
    setName(""); setEmail(""); setPhone(""); setError(""); setSubmitting(false); setConfirmedName(""); setGeneratingPdf(false);
  };

  const handleClose = (val: boolean) => { if (!val) reset(); onOpenChange(val); };

  const handleSubmit = async () => {
    const validation = bookingSchema.safeParse({ name, email, phone });
    if (!validation.success) { setError(validation.error.errors[0]?.message || "Données invalides"); return; }
    setError(""); setSubmitting(true);
    try {
      await onConfirm({
        name: validation.data.name, email: validation.data.email, phone: validation.data.phone,
        quantity, tier_id: selectedTier?.id, tier_name: selectedTier?.name, tier_price: selectedTier?.price,
      });
      setConfirmedName(validation.data.name.split(" ")[0]);
      goNext();
    } catch { setError("Une erreur est survenue. Réessayez."); } finally { setSubmitting(false); }
  };

  /* ─── Header ─── */
  const headerContent = (
    <div className="relative px-6 pt-6 pb-4">
      {/* Step indicator dots */}
      {step !== "success" && (
        <div className="flex items-center gap-1.5 mb-5">
          {progressSteps.map((_, i) => (
            <motion.div
              key={i}
              className={`h-1 rounded-full ${i <= progressSteps.indexOf(step as Exclude<Step, "success">) ? "bg-primary" : "bg-border"}`}
              initial={false}
              animate={{ flex: i === progressSteps.indexOf(step as Exclude<Step, "success">) ? 3 : 1 }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
      )}

      {step !== "success" ? (
        <>
          <h2 className="font-display text-xl font-bold text-foreground leading-tight line-clamp-1">
            {eventTitle}
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {step === "tier" ? "Choisissez votre niveau" : step === "tickets" ? "Nombre de billets" : "Vos coordonnées"}
          </p>
        </>
      ) : null}
    </div>
  );

  /* ─── Body ─── */
  const bodyContent = (
    <div className="px-6 pb-6">
      <AnimatePresence mode="wait" custom={dir}>

        {/* ═══ TIER SELECTION ═══ */}
        {step === "tier" && hasTiers && (
          <motion.div key="tier" custom={dir} variants={stepVariants} initial="enter" animate="center" exit="exit"
            transition={{ duration: 0.25 }} className="space-y-3">

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {tiers!.map((tier, i) => {
                const isSelected = selectedTier?.id === tier.id;
                const tierAvailable = tier.quantity - tier.sold_count;
                const isSoldOut = tierAvailable <= 0;

                const handleTierClick = () => {
                  if (isSoldOut) return;
                  if (tier.buy_link) { window.open(tier.buy_link, "_blank", "noopener"); return; }
                  setSelectedTier(tier);
                };

                return (
                  <motion.button
                    key={tier.id}
                    type="button"
                    disabled={isSoldOut}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 }}
                    onClick={handleTierClick}
                    className={`w-full text-left rounded-2xl border-2 transition-all duration-200 overflow-hidden
                      ${isSoldOut ? "opacity-40 cursor-not-allowed border-border bg-muted/30" :
                        isSelected ? "border-primary bg-primary/5 shadow-[0_0_0_1px_hsl(var(--primary)/0.2)]" :
                        "border-border hover:border-primary/40 bg-card"}`}
                    whileTap={!isSoldOut ? { scale: 0.98 } : undefined}
                  >
                    {/* Tier image */}
                    {tier.image_url && (
                      <div className="relative h-28 w-full overflow-hidden">
                        <img src={tier.image_url} alt={tier.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                        {isSelected && <div className="absolute inset-0 bg-primary/10" />}
                      </div>
                    )}
                    <div className="p-4 flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors
                        ${isSelected ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground"}`}>
                        <Ticket className="h-4.5 w-4.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm text-foreground truncate">{tier.name}</span>
                          <span className="font-display font-black text-base text-primary whitespace-nowrap">
                            {tier.price === 0 ? "Gratuit" : `${tier.price} ${eventCurrency}`}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-0.5">
                          <span className="text-[11px] text-muted-foreground">
                            {isSoldOut ? "Complet" : `${tierAvailable} place${tierAvailable > 1 ? "s" : ""}`}
                          </span>
                          {tier.buy_link && !isSoldOut && (
                            <span className="text-[10px] font-semibold text-primary flex items-center gap-0.5">
                              Acheter <ExternalLink className="h-2.5 w-2.5" />
                            </span>
                          )}
                          {isSelected && !tier.buy_link && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                              className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                              <CheckCircle2 className="h-3 w-3 text-primary-foreground" />
                            </motion.div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            <Button className="w-full h-12 gradient-go text-primary-foreground shadow-go font-semibold rounded-xl"
              disabled={!selectedTier} onClick={goNext}>
              Continuer <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </motion.div>
        )}

        {/* ═══ QUANTITY ═══ */}
        {step === "tickets" && (
          <motion.div key="tickets" custom={dir} variants={stepVariants} initial="enter" animate="center" exit="exit"
            transition={{ duration: 0.25 }} className="space-y-6">

            {selectedTier && (
              <div className="text-center">
                <span className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full">
                  {selectedTier.name} — {selectedTier.price === 0 ? "Gratuit" : `${selectedTier.price} ${eventCurrency}`}
                </span>
              </div>
            )}

            <div className="flex flex-col items-center gap-5 py-2">
              <p className="text-sm text-muted-foreground">
                {activeAvailable} place{activeAvailable > 1 ? "s" : ""} disponible{activeAvailable > 1 ? "s" : ""}
              </p>

              <div className="flex items-center gap-6">
                <button type="button"
                  className="w-12 h-12 rounded-full border-2 border-border hover:border-primary flex items-center justify-center transition-colors active:scale-95"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
                  <Minus className="h-5 w-5 text-foreground" />
                </button>
                <motion.span key={quantity} initial={{ scale: 1.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  className="font-display text-5xl font-black text-foreground w-16 text-center tabular-nums">
                  {quantity}
                </motion.span>
                <button type="button"
                  className="w-12 h-12 rounded-full border-2 border-border hover:border-primary flex items-center justify-center transition-colors active:scale-95"
                  onClick={() => setQuantity((q) => Math.min(activeAvailable, q + 1))}>
                  <Plus className="h-5 w-5 text-foreground" />
                </button>
              </div>

              <div className="w-full p-4 rounded-2xl bg-accent/40 border border-border/50 text-center">
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium mb-1">Total</p>
                <motion.p key={total} initial={{ scale: 1.05 }} animate={{ scale: 1 }}
                  className="font-display text-2xl font-black text-primary">
                  {activePrice === 0 ? "Gratuit" : `${total} ${eventCurrency}`}
                </motion.p>
              </div>
            </div>

            <div className="flex gap-3">
              {hasTiers && (
                <Button type="button" variant="outline" className="flex-1 h-12 rounded-xl" onClick={goBack}>
                  <ArrowLeft className="h-4 w-4 mr-1.5" /> Retour
                </Button>
              )}
              <Button className={`${hasTiers ? "flex-1" : "w-full"} h-12 gradient-go text-primary-foreground shadow-go font-semibold rounded-xl`}
                onClick={goNext}>
                Continuer <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ═══ INFO ═══ */}
        {step === "info" && (
          <motion.div key="info" custom={dir} variants={stepVariants} initial="enter" animate="center" exit="exit"
            transition={{ duration: 0.25 }} className="space-y-4">

            {/* Summary pill */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-accent/40 border border-border/50 text-sm">
              <span className="text-muted-foreground">{quantity} billet{quantity > 1 ? "s" : ""}{selectedTier ? ` · ${selectedTier.name}` : ""}</span>
              <span className="font-bold text-primary">{activePrice === 0 ? "Gratuit" : `${total} ${eventCurrency}`}</span>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <User className="h-3 w-3" /> Nom complet
                </Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Votre nom complet"
                  className="h-11 rounded-xl border-2 focus-visible:border-primary focus-visible:ring-0" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Mail className="h-3 w-3" /> Email
                </Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemple.com"
                  className="h-11 rounded-xl border-2 focus-visible:border-primary focus-visible:ring-0" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                  <Phone className="h-3 w-3" /> Téléphone
                </Label>
                <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+212 6XX XXX XXX"
                  className="h-11 rounded-xl border-2 focus-visible:border-primary focus-visible:ring-0" />
              </div>
            </div>

            {error && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                className="text-sm text-destructive text-center font-medium">
                {error}
              </motion.p>
            )}

            <div className="flex gap-3 pt-1">
              <Button type="button" variant="outline" className="flex-1 h-12 rounded-xl" onClick={goBack}>
                <ArrowLeft className="h-4 w-4 mr-1.5" /> Retour
              </Button>
              <Button className="flex-1 h-12 gradient-go text-primary-foreground shadow-go font-semibold rounded-xl"
                disabled={submitting} onClick={handleSubmit}>
                {submitting ? (
                  <motion.div className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                    animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} />
                ) : (
                  <>Confirmer <CheckCircle2 className="h-4 w-4 ml-1.5" /></>
                )}
              </Button>
            </div>
          </motion.div>
        )}

        {/* ═══ SUCCESS ═══ */}
        {step === "success" && (
          <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: "backOut" }}
            className="flex flex-col items-center text-center py-4 space-y-5">

            <motion.div
              animate={{ scale: [1, 1.08, 1], rotate: [0, 3, -3, 0] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
              className="w-20 h-20 rounded-3xl gradient-go flex items-center justify-center shadow-go">
              <PartyPopper className="h-10 w-10 text-primary-foreground" />
            </motion.div>

            <div className="space-y-2">
              <motion.h3 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                className="font-display text-2xl font-black text-foreground">
                Merci {confirmedName} ! 🎉
              </motion.h3>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
                className="text-muted-foreground text-sm leading-relaxed max-w-[280px] mx-auto">
                Votre réservation pour{" "}
                <span className="font-semibold text-foreground">{eventTitle}</span>{" "}
                est confirmée. Vos billets arrivent par email.
              </motion.p>
            </div>

            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
              className="w-full space-y-2">
              {selectedTier && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-accent/40 border border-border/50 text-sm">
                  <span className="text-muted-foreground">Niveau</span>
                  <span className="font-bold text-foreground">{selectedTier.name}</span>
                </div>
              )}
              <div className="flex items-center justify-between p-3 rounded-xl bg-accent/40 border border-border/50 text-sm">
                <span className="text-muted-foreground">Billets</span>
                <span className="font-bold text-foreground">{quantity}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-accent/40 border border-border/50 text-sm">
                <span className="text-muted-foreground">Total</span>
                <span className="font-bold text-primary">{activePrice === 0 ? "Gratuit" : `${total} ${eventCurrency}`}</span>
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
              className="w-full space-y-3">
              {/* PDF Download Button */}
              {bookingResult && bookingResult.ticketCodes.length > 0 && (
                <Button
                  className="w-full h-12 rounded-xl font-semibold gradient-go text-primary-foreground shadow-go"
                  disabled={generatingPdf}
                  onClick={async () => {
                    setGeneratingPdf(true);
                    try {
                      await generateTicketPdf({
                        bookingRef: bookingResult.bookingRef,
                        eventTitle,
                        eventDate: eventDate || "",
                        eventLocation: eventLocation || "",
                        eventImageUrl: eventImageUrl || null,
                        tierName: selectedTier?.name || null,
                        price: activePrice,
                        currency: eventCurrency,
                        ticketCodes: bookingResult.ticketCodes,
                        buyerName: confirmedName,
                      });
                    } catch (e) { console.error("PDF generation error:", e); }
                    setGeneratingPdf(false);
                  }}
                >
                  {generatingPdf ? (
                    <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Génération…</>
                  ) : (
                    <><Download className="h-4 w-4 mr-2" /> Télécharger mes billets (PDF)</>
                  )}
                </Button>
              )}
              <Button variant="outline" className="w-full h-12 rounded-xl font-semibold"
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
        <DrawerContent className="border-border/50 bg-background max-h-[92dvh] rounded-t-3xl">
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
      <DialogContent className="sm:max-w-[440px] p-0 overflow-hidden border-border/50 bg-background gap-0 rounded-2xl">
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
