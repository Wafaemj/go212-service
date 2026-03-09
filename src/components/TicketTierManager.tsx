import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  Plus, Trash2, GripVertical, Crown, Star, Gem, Ticket,
  ImagePlus, ExternalLink, X, Loader2,
} from "lucide-react";

export interface TicketTier {
  id?: string;
  name: string;
  price: number;
  quantity: number;
  sort_order: number;
  image_url?: string | null;
  buy_link?: string | null;
}

interface TicketTierManagerProps {
  tiers: TicketTier[];
  onChange: (tiers: TicketTier[]) => void;
}

const tierIcons = [Ticket, Star, Crown, Gem];
const tierColors = [
  "from-blue-500/20 to-blue-600/10 border-blue-500/30",
  "from-amber-500/20 to-amber-600/10 border-amber-500/30",
  "from-purple-500/20 to-purple-600/10 border-purple-500/30",
  "from-emerald-500/20 to-emerald-600/10 border-emerald-500/30",
];

const presets = [
  { name: "Standard", price: 100 },
  { name: "VIP", price: 250 },
  { name: "Premium", price: 500 },
];

const compressTierImage = (file: File): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      const max = 800;
      if (width > max || height > max) {
        const r = Math.min(max / width, max / height);
        width = Math.round(width * r);
        height = Math.round(height * r);
      }
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      c.getContext("2d")!.drawImage(img, 0, 0, width, height);
      c.toBlob(b => (b ? resolve(b) : reject(new Error("compress fail"))), "image/webp", 0.75);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });

export default function TicketTierManager({ tiers, onChange }: TicketTierManagerProps) {
  const [showPresets, setShowPresets] = useState(tiers.length === 0);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const fileRefs = useRef<(HTMLInputElement | null)[]>([]);

  const addTier = (tier?: Partial<TicketTier>) => {
    const newTier: TicketTier = {
      name: tier?.name || "",
      price: tier?.price || 0,
      quantity: tier?.quantity || 50,
      sort_order: tiers.length,
      image_url: null,
      buy_link: null,
    };
    onChange([...tiers, newTier]);
    setShowPresets(false);
  };

  const updateTier = (index: number, updates: Partial<TicketTier>) => {
    const updated = tiers.map((t, i) => (i === index ? { ...t, ...updates } : t));
    onChange(updated);
  };

  const removeTier = (index: number) => {
    const updated = tiers.filter((_, i) => i !== index).map((t, i) => ({ ...t, sort_order: i }));
    onChange(updated);
    if (updated.length === 0) setShowPresets(true);
  };

  const applyPresets = () => {
    onChange(presets.map((p, i) => ({ ...p, quantity: 50, sort_order: i, image_url: null, buy_link: null })));
    setShowPresets(false);
  };

  const handleImageUpload = useCallback(async (index: number, file: File) => {
    setUploadingIdx(index);
    try {
      const compressed = await compressTierImage(file);
      const path = `tiers/${Date.now()}-${index}.webp`;
      const { error } = await supabase.storage.from("event-images").upload(path, compressed, {
        contentType: "image/webp",
        cacheControl: "31536000",
      });
      if (error) throw error;
      const { data } = supabase.storage.from("event-images").getPublicUrl(path);
      updateTier(index, { image_url: data.publicUrl });
      const savings = Math.round((1 - compressed.size / file.size) * 100);
      if (savings > 0) {
        toast({ title: "Image optimisée", description: `Réduite de ${savings}%` });
      }
    } catch (e: any) {
      toast({ title: "Erreur upload", description: e.message, variant: "destructive" });
    }
    setUploadingIdx(null);
  }, [tiers, onChange]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-base font-display font-bold flex items-center gap-2">
          <Gem className="h-4 w-4 text-primary" />
          Niveaux de billets
        </Label>
        <Button type="button" variant="outline" size="sm" onClick={() => addTier()} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Ajouter
        </Button>
      </div>

      {/* Presets suggestion */}
      <AnimatePresence>
        {showPresets && tiers.length === 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border-2 border-dashed border-border p-5 text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Commencez avec des niveaux prédéfinis ou créez les vôtres
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={applyPresets} className="gap-1.5">
                  <Star className="h-3.5 w-3.5" /> Standard + VIP + Premium
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => addTier({ name: "Général", price: 0 })}>
                  Créer manuellement
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tier list */}
      <AnimatePresence mode="popLayout">
        {tiers.map((tier, index) => {
          const Icon = tierIcons[index % tierIcons.length];
          const color = tierColors[index % tierColors.length];
          const isUploading = uploadingIdx === index;

          return (
            <motion.div
              key={`tier-${index}`}
              layout
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.2 }}
              className={`relative rounded-xl border bg-gradient-to-r ${color} p-4`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-1.5 cursor-grab opacity-40 hover:opacity-70">
                  <GripVertical className="h-4 w-4" />
                </div>

                <div className="flex-1 space-y-3">
                  {/* Row 1: Name, Price, Quantity */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium flex items-center gap-1">
                        <Icon className="h-3 w-3" /> Nom du niveau
                      </Label>
                      <Input
                        value={tier.name}
                        onChange={(e) => updateTier(index, { name: e.target.value })}
                        placeholder="Ex: VIP, Gold, Pelouse..."
                        className="h-9 text-sm font-medium bg-background/60"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                        Prix (DH)
                      </Label>
                      <Input
                        type="number"
                        min={0}
                        value={tier.price}
                        onChange={(e) => updateTier(index, { price: Number(e.target.value) })}
                        className="h-9 text-sm font-bold bg-background/60"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
                        Places
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={tier.quantity}
                        onChange={(e) => updateTier(index, { quantity: Number(e.target.value) })}
                        className="h-9 text-sm bg-background/60"
                      />
                    </div>
                  </div>

                  {/* Row 2: Image + Buy Link */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Image upload */}
                    <div className="space-y-1.5">
                      <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium flex items-center gap-1">
                        <ImagePlus className="h-3 w-3" /> Image (optionnel)
                      </Label>
                      <input
                        ref={(el) => { fileRefs.current[index] = el; }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleImageUpload(index, f);
                        }}
                      />
                      {tier.image_url ? (
                        <div className="relative group">
                          <img
                            src={tier.image_url}
                            alt={tier.name}
                            loading="lazy"
                            decoding="async"
                            className="h-16 w-full object-cover rounded-lg border border-border/50"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                            <Button
                              type="button" variant="ghost" size="icon"
                              className="h-7 w-7 text-white hover:bg-white/20"
                              onClick={() => fileRefs.current[index]?.click()}
                            >
                              <ImagePlus className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button" variant="ghost" size="icon"
                              className="h-7 w-7 text-white hover:bg-destructive/60"
                              onClick={() => updateTier(index, { image_url: null })}
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          type="button" variant="outline" size="sm"
                          className="w-full h-9 text-xs gap-1.5 bg-background/60"
                          disabled={isUploading}
                          onClick={() => fileRefs.current[index]?.click()}
                        >
                          {isUploading ? (
                            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Optimisation...</>
                          ) : (
                            <><ImagePlus className="h-3.5 w-3.5" /> Ajouter image</>
                          )}
                        </Button>
                      )}
                    </div>

                    {/* Buy link */}
                    <div className="space-y-1.5">
                      <Label className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium flex items-center gap-1">
                        <ExternalLink className="h-3 w-3" /> Lien d'achat (optionnel)
                      </Label>
                      <Input
                        type="url"
                        value={tier.buy_link || ""}
                        onChange={(e) => updateTier(index, { buy_link: e.target.value || null })}
                        placeholder="https://..."
                        className="h-9 text-sm bg-background/60"
                      />
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="flex-shrink-0 h-8 w-8 text-destructive/60 hover:text-destructive hover:bg-destructive/10"
                  onClick={() => removeTier(index)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {tiers.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          Total : {tiers.reduce((s, t) => s + t.quantity, 0)} places sur {tiers.length} niveau{tiers.length > 1 ? "x" : ""}
        </p>
      )}
    </div>
  );
}
