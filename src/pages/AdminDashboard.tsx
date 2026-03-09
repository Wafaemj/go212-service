import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import TicketTierManager, { TicketTier } from "@/components/TicketTierManager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Trash2, Edit3, LogOut, Calendar, MapPin, Ticket, Eye, EyeOff,
  Upload, X, BarChart3, Users, DollarSign, TrendingUp, Image as ImageIcon,
  QrCode, CheckCircle2, XCircle, Search, Camera, CameraOff,
} from "lucide-react";
import { format } from "date-fns";

interface Event {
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
  is_published: boolean;
  created_at: string;
}

interface TicketInfo {
  ticket_code: string;
  is_scanned: boolean;
}

interface Booking {
  id: string;
  event_id: string;
  full_name: string;
  email: string;
  phone: string;
  quantity: number;
  total_price: number;
  status: string;
  created_at: string;
  tickets?: TicketInfo[];
}

const emptyForm = {
  title: "",
  description: "",
  short_description: "",
  location: "",
  city: "",
  venue: "",
  price: 0,
  total_tickets: 100,
  starts_at: "",
  ends_at: "",
  category: "general",
  is_published: false,
};

const AdminDashboard = () => {
  const { user, isAdmin, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<Event[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [view, setView] = useState<"list" | "form" | "bookings" | "scanner">("list");
  const [scanCode, setScanCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [scanResult, setScanResult] = useState<null | { valid: boolean; message: string; attendee?: string; event_title?: string; email?: string; venue?: string; city?: string; already_scanned?: boolean; scanned_at?: string }>(null);
  const [recentScans, setRecentScans] = useState<Array<{ ticket_code: string; is_scanned: boolean; scanned_at: string | null; created_at: string }>>([]);
  const scannerRef = useRef<HTMLDivElement>(null);
  const html5QrScannerRef = useRef<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [tiers, setTiers] = useState<TicketTier[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      navigate("/login", { replace: true });
    }
  }, [user, isAdmin, authLoading, navigate]);

  useEffect(() => {
    if (isAdmin) {
      fetchEvents();
      fetchBookings();
      fetchRecentScans();
    }
  }, [isAdmin]);

  const fetchRecentScans = async () => {
    const { data } = await supabase
      .from("tickets")
      .select("ticket_code, is_scanned, scanned_at, created_at")
      .eq("is_scanned", true)
      .order("scanned_at", { ascending: false })
      .limit(20);
    if (data) setRecentScans(data);
  };

  const validateTicketCode = useCallback(async (code: string) => {
    const cleanCode = code.trim().toLowerCase();
    if (!cleanCode) return;
    setScanning(true);
    setScanResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("validate-ticket", {
        body: { ticket_code: cleanCode },
      });

      // supabase.functions.invoke puts non-2xx response body in `data` and sets `error`
      // But sometimes `error` is a FunctionsHttpError with the response inside
      if (error) {
        // Try to extract the JSON error from the response
        let msg = "Erreur de connexion";
        if (data && typeof data === "object") {
          msg = (data as any).error || (data as any).message || msg;
        } else if (error instanceof Error) {
          try {
            const parsed = JSON.parse(error.message);
            msg = parsed.error || parsed.message || msg;
          } catch {
            msg = error.message || msg;
          }
        }
        setScanResult({ valid: false, message: msg });
      } else if (data) {
        setScanResult(data);
        if (data?.valid) {
          setScanCode("");
          fetchRecentScans();
        }
      } else {
        setScanResult({ valid: false, message: "Réponse vide du serveur" });
      }
    } catch (e) {
      console.error("Network error:", e);
      setScanResult({ valid: false, message: "Erreur réseau — vérifiez votre connexion" });
    }
    setScanning(false);
  }, []);

  const handleScanTicket = async () => {
    await validateTicketCode(scanCode);
  };

  const stopCamera = useCallback(async () => {
    if (html5QrScannerRef.current) {
      try {
        await html5QrScannerRef.current.stop();
        html5QrScannerRef.current.clear();
      } catch { /* ignore */ }
      html5QrScannerRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setScanResult(null);
    setCameraActive(true);

    // Delay to allow DOM to render the container
    setTimeout(async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const scanner = new Html5Qrcode("qr-reader");
        html5QrScannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          async (decodedText: string) => {
            // Auto-validate when QR detected
            await stopCamera();
            await validateTicketCode(decodedText);
          },
          () => { /* ignore scan failures */ }
        );
      } catch (err) {
        console.error("Camera error:", err);
        toast({ title: "Erreur caméra", description: "Impossible d'accéder à la caméra. Vérifiez les permissions.", variant: "destructive" });
        setCameraActive(false);
      }
    }, 100);
  }, [stopCamera, validateTicketCode]);

  // Cleanup camera on unmount or view change
  useEffect(() => {
    return () => { stopCamera(); };
  }, [stopCamera]);

  useEffect(() => {
    if (view !== "scanner") { stopCamera(); }
  }, [view, stopCamera]);

  const fetchEvents = async () => {
    const { data } = await supabase.from("events").select("*").order("created_at", { ascending: false });
    if (data) setEvents(data as Event[]);
  };

  const fetchBookings = async () => {
    const { data } = await supabase
      .from("event_bookings")
      .select("*, tickets(ticket_code, is_scanned)")
      .order("created_at", { ascending: false });
    if (data) setBookings(data as unknown as Booking[]);
  };

  const compressImage = (file: File, maxWidth = 1400, maxHeight = 1400, quality = 0.7): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("Compression failed"))),
          "image/webp",
          quality
        );
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressed = await compressImage(file);
        const compressedFile = new File([compressed], `${file.name.split(".")[0]}.webp`, { type: "image/webp" });
        setImageFile(compressedFile);
        setImagePreview(URL.createObjectURL(compressed));
        const savings = Math.round((1 - compressed.size / file.size) * 100);
        if (savings > 0) {
          toast({ title: "Image optimisée", description: `Taille réduite de ${savings}% (${(file.size / 1024).toFixed(0)}KB → ${(compressed.size / 1024).toFixed(0)}KB)` });
        }
      } catch {
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
      }
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    const path = `${Date.now()}.webp`;
    const { error } = await supabase.storage.from("event-images").upload(path, file, {
      contentType: "image/webp",
      cacheControl: "31536000",
    });
    if (error) {
      toast({ title: "Erreur upload", description: error.message, variant: "destructive" });
      return null;
    }
    const { data } = supabase.storage.from("event-images").getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSave = async () => {
    if (!form.title || !form.starts_at) {
      toast({ title: "Champs requis", description: "Titre et date de début sont obligatoires.", variant: "destructive" });
      return;
    }
    setSaving(true);

    let image_url: string | null = null;
    if (imageFile) {
      image_url = await uploadImage(imageFile);
    }

    // If tiers exist, compute total_tickets from tiers and use min price
    const totalFromTiers = tiers.length > 0 ? tiers.reduce((s, t) => s + t.quantity, 0) : form.total_tickets;
    const priceFromTiers = tiers.length > 0 ? Math.min(...tiers.map(t => t.price)) : form.price;

    const payload = {
      title: form.title,
      description: form.description || null,
      short_description: form.short_description || null,
      location: form.location || null,
      city: form.city || null,
      venue: form.venue || null,
      price: priceFromTiers,
      total_tickets: totalFromTiers,
      starts_at: form.starts_at.includes("T") ? new Date(form.starts_at).toISOString() : new Date(form.starts_at + "T00:00:00").toISOString(),
      ends_at: form.ends_at ? (form.ends_at.includes("T") ? new Date(form.ends_at).toISOString() : new Date(form.ends_at + "T23:59:59").toISOString()) : null,
      category: form.category || "general",
      is_published: form.is_published,
      ...(image_url ? { image_url } : {}),
      ...(!editingId ? { created_by: user?.id } : {}),
    };

    let error;
    let eventId = editingId;
    if (editingId) {
      ({ error } = await supabase.from("events").update(payload).eq("id", editingId));
    } else {
      const newId = crypto.randomUUID();
      eventId = newId;
      ({ error } = await supabase.from("events").insert({ ...payload, id: newId }));
    }

    if (error) {
      setSaving(false);
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
      return;
    }

    // Save tiers: delete existing then re-insert
    if (eventId) {
      // Delete old tiers
      await supabase.from("event_ticket_tiers").delete().eq("event_id", eventId);

      // Insert new tiers
      if (tiers.length > 0) {
        const tierPayloads = tiers.map((t, i) => ({
          event_id: eventId!,
          name: t.name,
          price: t.price,
          quantity: t.quantity,
          sort_order: i,
          sold_count: t.id ? (t as any).sold_count || 0 : 0,
          image_url: t.image_url || null,
          buy_link: t.buy_link || null,
        }));
        await supabase.from("event_ticket_tiers").insert(tierPayloads);
      }
    }

    setSaving(false);
    toast({ title: editingId ? "Événement mis à jour" : "Événement créé" });
    setForm(emptyForm);
    setTiers([]);
    setEditingId(null);
    setImageFile(null);
    setImagePreview(null);
    setView("list");
    fetchEvents();
  };

  const handleEdit = async (event: Event) => {
    setForm({
      title: event.title,
      description: event.description || "",
      short_description: event.short_description || "",
      location: event.location || "",
      city: event.city || "",
      venue: event.venue || "",
      price: event.price,
      total_tickets: event.total_tickets,
      starts_at: event.starts_at ? format(new Date(event.starts_at), "yyyy-MM-dd'T'HH:mm") : "",
      ends_at: event.ends_at ? format(new Date(event.ends_at), "yyyy-MM-dd'T'HH:mm") : "",
      category: event.category || "general",
      is_published: event.is_published,
    });
    setImagePreview(event.image_url);
    setEditingId(event.id);

    // Load existing tiers
    const { data: tiersData } = await supabase
      .from("event_ticket_tiers")
      .select("*")
      .eq("event_id", event.id)
      .order("sort_order", { ascending: true });
    setTiers(tiersData ? tiersData.map(t => ({ id: t.id, name: t.name, price: t.price, quantity: t.quantity, sort_order: t.sort_order, sold_count: (t as any).sold_count || 0, image_url: t.image_url || null, buy_link: t.buy_link || null })) : []);

    setView("form");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cet événement ?")) return;
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Événement supprimé" });
      fetchEvents();
    }
  };

  const togglePublish = async (id: string, published: boolean) => {
    await supabase.from("events").update({ is_published: !published }).eq("id", id);
    fetchEvents();
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" /></div>;
  }

  const totalRevenue = bookings.reduce((sum, b) => sum + b.total_price, 0);
  const totalTicketsSold = bookings.reduce((sum, b) => sum + b.quantity, 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-display text-xl font-bold">Go <span className="text-gradient">212</span></span>
            <span className="text-xs text-muted-foreground bg-accent px-2 py-1 rounded-full font-medium">Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")}>Voir le site</Button>
            <Button variant="ghost" size="sm" onClick={signOut}><LogOut className="h-4 w-4 mr-1" /> Déconnexion</Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { icon: Calendar, label: "Événements", value: events.length, color: "text-primary", action: () => setView("list") },
            { icon: Ticket, label: "Billets vendus", value: totalTicketsSold, color: "text-blue-500", action: () => setView("scanner") },
            { icon: DollarSign, label: "Revenus", value: `${totalRevenue} DH`, action: () => setView("bookings"), color: "text-amber-500" },
            { icon: Users, label: "Réservations", value: bookings.length, color: "text-purple-500", action: () => setView("bookings") },
          ].map((s) => (
            <motion.div key={s.label} whileHover={{ y: -2 }} onClick={s.action} className="cursor-pointer">
              <Card className="border-border/50 hover:shadow-elevated transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl bg-accent ${s.color}`}><s.icon className="h-5 w-5" /></div>
                    <div>
                      <p className="text-2xl font-display font-bold">{s.value}</p>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Nav tabs */}
        <div className="flex gap-2 mb-6">
          <Button variant={view === "list" ? "default" : "outline"} size="sm" onClick={() => setView("list")}>
            <BarChart3 className="h-4 w-4 mr-1" /> Événements
          </Button>
          <Button variant={view === "bookings" ? "default" : "outline"} size="sm" onClick={() => setView("bookings")}>
            <Ticket className="h-4 w-4 mr-1" /> Réservations
          </Button>
          <Button variant={view === "scanner" ? "default" : "outline"} size="sm" onClick={() => { setView("scanner"); setScanResult(null); }}>
            <QrCode className="h-4 w-4 mr-1" /> Scanner
          </Button>
          <Button
            size="sm"
            className="gradient-go text-primary-foreground shadow-go ml-auto"
            onClick={() => { setForm(emptyForm); setEditingId(null); setImageFile(null); setImagePreview(null); setTiers([]); setView("form"); }}
          >
            <Plus className="h-4 w-4 mr-1" /> Ajouter un événement
          </Button>
        </div>

        <AnimatePresence mode="wait">
          {/* ══════ EVENT LIST ══════ */}
          {view === "list" && (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-4">
              {events.length === 0 && (
                <Card className="border-dashed border-2">
                  <CardContent className="p-12 text-center">
                    <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">Aucun événement. Créez-en un !</p>
                  </CardContent>
                </Card>
              )}
              {events.map((ev) => (
                <motion.div key={ev.id} layout whileHover={{ scale: 1.005 }}>
                  <Card className="overflow-hidden border-border/50 hover:shadow-elevated transition-shadow">
                    <div className="flex flex-col md:flex-row">
                      {ev.image_url && (
                        <div className="md:w-48 h-40 md:h-auto flex-shrink-0">
                          <img src={ev.image_url} alt={ev.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <CardContent className="flex-1 p-5">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-display text-lg font-bold">{ev.title}</h3>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${ev.is_published ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                                {ev.is_published ? "Publié" : "Brouillon"}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground line-clamp-1">{ev.short_description || ev.description}</p>
                          </div>
                          <div className="flex gap-1 flex-shrink-0">
                            <Button variant="ghost" size="icon" onClick={() => togglePublish(ev.id, ev.is_published)} title={ev.is_published ? "Masquer" : "Publier"}>
                              {ev.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(ev)}><Edit3 className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(ev.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground mt-3">
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {format(new Date(ev.starts_at), "dd/MM/yyyy HH:mm")}</span>
                          {ev.city && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {ev.city}</span>}
                          <span className="flex items-center gap-1"><Ticket className="h-3 w-3" /> {ev.sold_tickets}/{ev.total_tickets}</span>
                          <span className="font-semibold text-foreground">{ev.price} DH</span>
                        </div>
                      </CardContent>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* ══════ EVENT FORM ══════ */}
          {view === "form" && (
            <motion.div key="form" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
              <Card className="border-border/50 shadow-elevated">
                <CardHeader>
                  <CardTitle className="font-display flex items-center gap-2">
                    {editingId ? <Edit3 className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                    {editingId ? "Modifier l'événement" : "Nouvel événement"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Image upload */}
                  <div>
                    <Label className="mb-2 block">Image de couverture</Label>
                    <div className="relative">
                      {imagePreview ? (
                        <div className="relative rounded-2xl overflow-hidden aspect-video max-w-lg">
                          <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                          <button
                            onClick={() => { setImageFile(null); setImagePreview(null); }}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-background/80 backdrop-blur-sm hover:bg-destructive/20"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center w-full max-w-lg aspect-video border-2 border-dashed border-border rounded-2xl cursor-pointer hover:border-primary/50 hover:bg-accent/30 transition-colors">
                          <ImageIcon className="h-10 w-10 text-muted-foreground mb-2" />
                          <span className="text-sm text-muted-foreground">Cliquer pour ajouter une image</span>
                          <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                        </label>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label>Titre *</Label>
                      <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Festival de musique..." />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Description courte</Label>
                      <Input value={form.short_description} onChange={e => setForm(f => ({ ...f, short_description: e.target.value }))} placeholder="En une phrase..." />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Description complète</Label>
                      <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={4} placeholder="Détails de l'événement..." />
                    </div>
                    <div className="space-y-2">
                      <Label>Lieu / Adresse</Label>
                      <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="123 Bd Anfa..." />
                    </div>
                    <div className="space-y-2">
                      <Label>Ville</Label>
                      <Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="Casablanca" />
                    </div>
                    <div className="space-y-2">
                      <Label>Salle / Venue</Label>
                      <Input value={form.venue} onChange={e => setForm(f => ({ ...f, venue: e.target.value }))} placeholder="Théâtre Mohammed V..." />
                    </div>
                    <div className="space-y-2">
                      <Label>Catégorie</Label>
                      <Input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="musique, sport, culture..." />
                    </div>
                    <div className="space-y-2">
                      <Label>Date de début *</Label>
                      <Input type="date" value={form.starts_at?.split("T")[0] || ""} onChange={e => setForm(f => ({ ...f, starts_at: e.target.value + (f.starts_at?.includes("T") ? "T" + f.starts_at.split("T")[1] : "") }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Heure de début (optionnel)</Label>
                      <Input type="time" value={form.starts_at?.includes("T") ? form.starts_at.split("T")[1] : ""} onChange={e => setForm(f => ({ ...f, starts_at: (f.starts_at?.split("T")[0] || "") + (e.target.value ? "T" + e.target.value : "") }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Date de fin (optionnel)</Label>
                      <div className="flex gap-2">
                        <Input type="date" value={form.ends_at?.split("T")[0] || ""} onChange={e => setForm(f => ({ ...f, ends_at: e.target.value + (f.ends_at?.includes("T") ? "T" + f.ends_at.split("T")[1] : "") }))} className="flex-1" />
                        {form.ends_at && (
                          <Button type="button" variant="ghost" size="icon" className="h-10 w-10 text-muted-foreground hover:text-destructive" onClick={() => setForm(f => ({ ...f, ends_at: "" }))}>
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Heure de fin (optionnel)</Label>
                      <Input type="time" value={form.ends_at?.includes("T") ? form.ends_at.split("T")[1] : ""} disabled={!form.ends_at} onChange={e => setForm(f => ({ ...f, ends_at: (f.ends_at?.split("T")[0] || "") + (e.target.value ? "T" + e.target.value : "") }))} />
                    </div>
                    {tiers.length === 0 && (
                      <div className="space-y-2">
                        <Label>Prix (DH)</Label>
                        <Input type="number" min={0} value={form.price} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} />
                      </div>
                    )}
                    {tiers.length > 0 && (
                      <div className="space-y-2">
                        <Label>Prix (DH)</Label>
                        <Input
                          disabled
                          value={`${Math.min(...tiers.map(t => t.price))} — ${Math.max(...tiers.map(t => t.price))} DH`}
                          className="bg-muted text-muted-foreground cursor-not-allowed"
                        />
                        <p className="text-[11px] text-muted-foreground">Géré par les niveaux de billets</p>
                      </div>
                    )}
                    {tiers.length === 0 && (
                      <div className="space-y-2">
                        <Label>Nombre de billets</Label>
                        <Input type="number" min={1} value={form.total_tickets} onChange={e => setForm(f => ({ ...f, total_tickets: Number(e.target.value) }))} />
                      </div>
                    )}
                  </div>

                  {/* Ticket Tiers */}
                  <TicketTierManager tiers={tiers} onChange={setTiers} />

                  {tiers.length > 0 && (
                    <p className="text-xs text-muted-foreground bg-accent/50 p-3 rounded-lg">
                      💡 Les champs Prix et Nombre de billets sont gérés automatiquement par les niveaux ci-dessus.
                    </p>
                  )}

                  <div className="flex items-center gap-3 pt-2">
                    <Switch checked={form.is_published} onCheckedChange={(v) => setForm(f => ({ ...f, is_published: v }))} />
                    <Label>Publier immédiatement</Label>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <Button onClick={handleSave} disabled={saving} className="gradient-go text-primary-foreground shadow-go">
                      {saving ? "Enregistrement..." : editingId ? "Mettre à jour" : "Créer l'événement"}
                    </Button>
                    <Button variant="outline" onClick={() => setView("list")}>Annuler</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ══════ BOOKINGS LIST ══════ */}
          {view === "bookings" && (
            <motion.div key="bookings" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Card className="border-border/50">
                <CardContent className="p-0">
                  {bookings.length === 0 ? (
                    <div className="p-12 text-center text-muted-foreground">Aucune réservation pour le moment.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                         <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="text-left p-4 font-medium">Nom</th>
                            <th className="text-left p-4 font-medium">Email</th>
                            <th className="text-left p-4 font-medium">Téléphone</th>
                            <th className="text-left p-4 font-medium">Qté</th>
                            <th className="text-left p-4 font-medium">Total</th>
                            <th className="text-left p-4 font-medium">Status</th>
                            <th className="text-left p-4 font-medium">Tickets</th>
                            <th className="text-left p-4 font-medium">Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bookings.map((b) => (
                            <tr key={b.id} className="border-b hover:bg-accent/30 transition-colors">
                              <td className="p-4 font-medium">{b.full_name}</td>
                              <td className="p-4 text-muted-foreground">{b.email}</td>
                              <td className="p-4 text-muted-foreground">{b.phone}</td>
                              <td className="p-4">{b.quantity}</td>
                              <td className="p-4 font-semibold">{b.total_price} DH</td>
                              <td className="p-4">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  b.status === "confirmed" ? "bg-primary/10 text-primary" : "bg-amber-100 text-amber-700"
                                }`}>
                                  {b.status}
                                </span>
                              </td>
                              <td className="p-4">
                                {b.tickets && b.tickets.length > 0 ? (
                                  <div className="space-y-1">
                                    {b.tickets.map((t, i) => (
                                      <div key={i} className="flex items-center gap-1.5">
                                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${t.is_scanned ? "bg-primary" : "bg-amber-400"}`} />
                                        <button
                                          onClick={() => { setScanCode(t.ticket_code); setView("scanner"); }}
                                          className="font-mono text-[10px] text-muted-foreground hover:text-primary hover:underline truncate max-w-[120px]"
                                          title={`Cliquer pour valider: ${t.ticket_code}`}
                                        >
                                          {t.ticket_code.slice(0, 12)}…
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </td>
                              <td className="p-4 text-muted-foreground">{format(new Date(b.created_at), "dd/MM/yyyy")}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
          {/* ══════ TICKET SCANNER ══════ */}
          {view === "scanner" && (
            <motion.div key="scanner" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-2xl mx-auto space-y-5">
              
              {/* Main Scanner Card */}
              <div className="relative overflow-hidden rounded-3xl border border-border/50 bg-card shadow-lg">
                {/* Decorative gradient header */}
                <div className="relative h-28 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,hsl(var(--primary)/0.15),transparent_70%)]" />
                  <motion.div
                    className="absolute -top-8 -right-8 w-32 h-32 rounded-full border border-primary/20"
                    animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  />
                  <motion.div
                    className="absolute -bottom-4 -right-4 w-20 h-20 rounded-full border border-primary/10"
                    animate={{ scale: [1, 1.15, 1], opacity: [0.2, 0.4, 0.2] }}
                    transition={{ duration: 3, repeat: Infinity, delay: 0.5 }}
                  />
                  <div className="relative z-10 p-6 pb-0">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-2xl bg-primary/15 backdrop-blur-sm">
                        <QrCode className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h2 className="font-display text-xl font-bold">Scanner un billet</h2>
                        <p className="text-xs text-muted-foreground">Scannez le QR ou entrez le code manuellement</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5">
                  {/* Camera toggle */}
                  <motion.button
                    onClick={cameraActive ? stopCamera : startCamera}
                    className={`w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-medium text-sm transition-all ${
                      cameraActive
                        ? "bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/15"
                        : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/15"
                    }`}
                    whileTap={{ scale: 0.98 }}
                  >
                    {cameraActive ? (
                      <><CameraOff className="h-5 w-5" /> Arrêter la caméra</>
                    ) : (
                      <><Camera className="h-5 w-5" /> Ouvrir la caméra</>
                    )}
                  </motion.button>

                  {/* Camera feed */}
                  <AnimatePresence>
                    {cameraActive && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                      >
                        <div className="relative rounded-2xl overflow-hidden bg-black/95 border border-border/30">
                          <div id="qr-reader" className="w-full" />
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                            <p className="text-center text-xs text-white/80 font-medium">
                              Pointez vers le QR code du billet
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-border/60" />
                    <span className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">ou saisie manuelle</span>
                    <div className="flex-1 h-px bg-border/60" />
                  </div>

                  {/* Manual input */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={scanCode}
                        onChange={(e) => setScanCode(e.target.value)}
                        placeholder="Code du billet..."
                        className="pl-10 h-12 rounded-xl font-mono text-sm bg-muted/40 border-border/50 focus:bg-background"
                        onKeyDown={(e) => e.key === "Enter" && handleScanTicket()}
                      />
                    </div>
                    <motion.div whileTap={{ scale: 0.95 }}>
                      <Button
                        onClick={handleScanTicket}
                        disabled={scanning || !scanCode.trim()}
                        className="h-12 px-6 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-medium"
                      >
                        {scanning ? (
                          <motion.div
                            className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full"
                            animate={{ rotate: 360 }}
                            transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                          />
                        ) : "Vérifier"}
                      </Button>
                    </motion.div>
                  </div>

                  {/* Scan result */}
                  <AnimatePresence mode="wait">
                    {scanResult && (
                      <motion.div
                        key={scanResult.valid ? "valid" : "invalid"}
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.97 }}
                        transition={{ type: "spring", damping: 20, stiffness: 300 }}
                        className={`rounded-2xl overflow-hidden ${
                          scanResult.valid
                            ? "bg-primary/5 border border-primary/30"
                            : "bg-destructive/5 border border-destructive/30"
                        }`}
                      >
                        {/* Status bar */}
                        <div className={`px-5 py-3 flex items-center gap-3 ${
                          scanResult.valid ? "bg-primary/10" : "bg-destructive/10"
                        }`}>
                          {scanResult.valid ? (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", damping: 10, stiffness: 200, delay: 0.1 }}
                            >
                              <CheckCircle2 className="h-7 w-7 text-primary" />
                            </motion.div>
                          ) : (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", damping: 10, stiffness: 200, delay: 0.1 }}
                            >
                              <XCircle className="h-7 w-7 text-destructive" />
                            </motion.div>
                          )}
                          <p className="font-display font-bold text-base">{scanResult.message}</p>
                        </div>

                        {/* Details */}
                        {(scanResult.attendee || scanResult.event_title || scanResult.already_scanned) && (
                          <div className="px-5 py-4 space-y-2.5">
                            {scanResult.attendee && (
                              <div className="flex items-center gap-2.5 text-sm">
                                <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <span className="text-muted-foreground">Participant:</span>
                                <span className="font-semibold">{scanResult.attendee}</span>
                              </div>
                            )}
                            {scanResult.email && (
                              <div className="flex items-center gap-2.5 text-sm">
                                <span className="h-4 w-4 flex items-center justify-center text-muted-foreground flex-shrink-0 text-xs">✉</span>
                                <span className="text-muted-foreground">{scanResult.email}</span>
                              </div>
                            )}
                            {scanResult.event_title && (
                              <div className="flex items-center gap-2.5 text-sm">
                                <Ticket className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <span className="text-muted-foreground">Événement:</span>
                                <span className="font-semibold">{scanResult.event_title}</span>
                              </div>
                            )}
                            {scanResult.venue && (
                              <div className="flex items-center gap-2.5 text-sm">
                                <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <span className="text-muted-foreground">{scanResult.venue}{scanResult.city ? `, ${scanResult.city}` : ""}</span>
                              </div>
                            )}
                            {scanResult.already_scanned && scanResult.scanned_at && (
                              <div className="mt-2 px-3 py-2 rounded-lg bg-destructive/10 text-destructive text-xs font-medium">
                                ⚠️ Déjà scanné le {format(new Date(scanResult.scanned_at), "dd/MM/yyyy à HH:mm")}
                              </div>
                            )}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Quick action after successful scan */}
                  {scanResult?.valid && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3 }}
                    >
                      <Button
                        onClick={() => { setScanResult(null); setScanCode(""); if (!cameraActive) startCamera(); }}
                        className="w-full h-12 rounded-xl bg-primary/10 text-primary hover:bg-primary/15 font-medium"
                        variant="ghost"
                      >
                        <QrCode className="h-4 w-4 mr-2" /> Scanner le prochain billet
                      </Button>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Recent scans */}
              <div className="rounded-2xl border border-border/50 bg-card overflow-hidden">
                <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-sm">Scans récents</h3>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{recentScans.length}</span>
                </div>
                {recentScans.length === 0 ? (
                  <div className="p-10 text-center">
                    <QrCode className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Aucun ticket scanné</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/40 max-h-[320px] overflow-y-auto">
                    {recentScans.map((s, i) => (
                      <motion.div
                        key={s.ticket_code}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="flex items-center justify-between px-5 py-3 hover:bg-accent/30 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                          <span className="font-mono text-xs text-muted-foreground">{s.ticket_code.slice(0, 16)}…</span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {s.scanned_at ? format(new Date(s.scanned_at), "dd/MM HH:mm") : "—"}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AdminDashboard;
