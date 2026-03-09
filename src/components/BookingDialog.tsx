import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Minus, Plus, Ticket, User, Mail, Phone,
  PartyPopper, Sparkles, ArrowRight, ArrowLeft, CheckCircle2,
} from "lucide-react";
import { z } from "zod";

const bookingSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères").max(100),
  email: z.string().trim().email("Adresse email invalide").max(255),
  phone: z.string().trim().min(6, "Numéro trop court").max(30),
});

type Step = "tickets" | "info" | "success";

interface BookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eventTitle: string;
  eventPrice: number;
  eventCurrency: string;
  available: number;
  onConfirm: (data: { name: string; email: string; phone: string; quantity: number }) => Promise<void>;
}

const stepVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 80 : -80, opacity: 0, scale: 0.95 }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -80 : 80, opacity: 0, scale: 0.95 }),
};

const floatingParticles = Array.from({ length: 6 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  delay: Math.random() * 2,
  size: 4 + Math.random() * 8,
}));

export default function BookingDialog({
  open, onOpenChange, eventTitle, eventPrice, eventCurrency, available, onConfirm,
}: BookingDialogProps) {
  const [step, setStep] = useState<Step>("tickets");
  const [dir, setDir] = useState(1);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedName, setConfirmedName] = useState("");

  const total = eventPrice * quantity;

  const goNext = () => { setDir(1); setStep(step === "tickets" ? "info" : "success"); };
  const goBack = () => { setDir(-1); setStep("info" === step ? "tickets" : "tickets"); };

  const reset = () => {
    setStep("tickets");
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
      await onConfirm({ name: validation.data.name, email: validation.data.email, phone: validation.data.phone, quantity });
      setConfirmedName(validation.data.name.split(" ")[0]);
      goNext();
    } catch {
      setError("Une erreur est survenue. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  };

  const stepIndex = step === "tickets" ? 0 : step === "info" ? 1 : 2;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden border-border/50 bg-background gap-0">
        {/* Animated gradient header */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-primary/60" />
          {/* Floating particles */}
          {floatingParticles.map((p) => (
            <motion.div
              key={p.id}
              className="absolute rounded-full bg-primary-foreground/20"
              style={{ width: p.size, height: p.size, left: `${p.x}%`, top: `${p.y}%` }}
              animate={{ y: [-10, 10, -10], opacity: [0.2, 0.6, 0.2] }}
              transition={{ duration: 3, repeat: Infinity, delay: p.delay, ease: "easeInOut" }}
            />
          ))}
          <div className="relative px-6 py-5">
            <DialogTitle className="text-primary-foreground font-display text-xl font-bold">
              {step === "success" ? "🎉 Confirmé !" : eventTitle}
            </DialogTitle>
            {step !== "success" && (
              <p className="text-primary-foreground/70 text-sm mt-1">
                {eventPrice === 0 ? "Événement gratuit" : `${eventPrice} ${eventCurrency} / billet`}
              </p>
            )}
            {/* Step indicator */}
            {step !== "success" && (
              <div className="flex gap-2 mt-4">
                {[0, 1].map((i) => (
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

        {/* Step content */}
        <div className="relative min-h-[320px] px-6 py-5">
          <AnimatePresence mode="wait" custom={dir}>
            {step === "tickets" && (
              <motion.div
                key="tickets"
                custom={dir}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="space-y-6"
              >
                <div className="text-center space-y-2">
                  <motion.div
                    className="mx-auto w-16 h-16 rounded-2xl bg-accent flex items-center justify-center"
                    animate={{ rotate: [0, -5, 5, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <Ticket className="h-8 w-8 text-primary" />
                  </motion.div>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Combien de billets ?
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {available} place{available > 1 ? "s" : ""} disponible{available > 1 ? "s" : ""}
                  </p>
                </div>

                {/* Quantity selector */}
                <div className="flex items-center justify-center gap-6">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 rounded-xl border-2 hover:border-primary transition-colors"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus className="h-5 w-5" />
                  </Button>
                  <motion.span
                    key={quantity}
                    initial={{ scale: 1.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-display text-5xl font-black text-foreground w-16 text-center"
                  >
                    {quantity}
                  </motion.span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 rounded-xl border-2 hover:border-primary transition-colors"
                    onClick={() => setQuantity((q) => Math.min(available, q + 1))}
                  >
                    <Plus className="h-5 w-5" />
                  </Button>
                </div>

                {/* Price display */}
                <motion.div
                  className="text-center p-4 rounded-2xl bg-accent/50 border border-border/50"
                  layout
                >
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-1">Total</p>
                  <motion.p
                    key={total}
                    initial={{ scale: 1.1 }}
                    animate={{ scale: 1 }}
                    className="font-display text-3xl font-black text-primary"
                  >
                    {eventPrice === 0 ? "Gratuit" : `${total} ${eventCurrency}`}
                  </motion.p>
                </motion.div>

                <Button
                  className="w-full h-12 gradient-go text-primary-foreground shadow-go font-semibold text-base rounded-xl"
                  onClick={goNext}
                >
                  Continuer <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </motion.div>
            )}

            {step === "info" && (
              <motion.div
                key="info"
                custom={dir}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="space-y-5"
              >
                <div className="text-center space-y-1">
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Vos informations
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Pour recevoir vos billets par email
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5" /> Nom complet
                    </Label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Votre nom complet"
                      className="h-11 rounded-xl border-2 focus-visible:ring-primary/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" /> Email
                    </Label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@exemple.com"
                      className="h-11 rounded-xl border-2 focus-visible:ring-primary/30"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" /> Téléphone
                    </Label>
                    <Input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+212 6XX XXX XXX"
                      className="h-11 rounded-xl border-2 focus-visible:ring-primary/30"
                    />
                  </div>
                </div>

                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm text-destructive text-center font-medium"
                  >
                    {error}
                  </motion.p>
                )}

                <div className="flex gap-3 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 h-11 rounded-xl"
                    onClick={goBack}
                  >
                    <ArrowLeft className="h-4 w-4 mr-1" /> Retour
                  </Button>
                  <Button
                    className="flex-1 h-11 gradient-go text-primary-foreground shadow-go font-semibold rounded-xl"
                    disabled={submitting}
                    onClick={handleSubmit}
                  >
                    {submitting ? (
                      <motion.div
                        className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                      />
                    ) : (
                      <>Confirmer <CheckCircle2 className="h-4 w-4 ml-1" /></>
                    )}
                  </Button>
                </div>
              </motion.div>
            )}

            {step === "success" && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: "backOut" }}
                className="flex flex-col items-center justify-center text-center space-y-5 py-4"
              >
                {/* Animated celebration */}
                <div className="relative">
                  <motion.div
                    animate={{ scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center"
                  >
                    <PartyPopper className="h-10 w-10 text-primary" />
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                    className="absolute -top-2 -right-2"
                  >
                    <Sparkles className="h-6 w-6 text-primary/60" />
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.5, type: "spring", stiffness: 200 }}
                    className="absolute -bottom-1 -left-3"
                  >
                    <Sparkles className="h-5 w-5 text-primary/40" />
                  </motion.div>
                </div>

                <div className="space-y-2">
                  <motion.h3
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="font-display text-2xl font-black text-foreground"
                  >
                    Merci {confirmedName} ! 🎉
                  </motion.h3>
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="text-muted-foreground text-sm leading-relaxed max-w-xs mx-auto"
                  >
                    Votre réservation pour{" "}
                    <span className="font-semibold text-foreground">{eventTitle}</span>{" "}
                    est confirmée ! Vos billets arrivent par email.
                  </motion.p>
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  className="w-full space-y-3 pt-2"
                >
                  <div className="flex items-center justify-between p-3 rounded-xl bg-accent/50 border border-border/50 text-sm">
                    <span className="text-muted-foreground">Billets</span>
                    <span className="font-bold text-foreground">{quantity}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-accent/50 border border-border/50 text-sm">
                    <span className="text-muted-foreground">Total</span>
                    <span className="font-bold text-primary">
                      {eventPrice === 0 ? "Gratuit" : `${total} ${eventCurrency}`}
                    </span>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.8 }}
                >
                  <Button
                    className="gradient-go text-primary-foreground shadow-go px-8 h-11 rounded-xl font-semibold"
                    onClick={() => handleClose(false)}
                  >
                    Parfait !
                  </Button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
