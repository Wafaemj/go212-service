import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import TicketTierManager, { TicketTier } from "@/components/TicketTierManager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Trash2, Edit3, LogOut, Calendar, MapPin, Ticket, Eye, EyeOff,
  X, BarChart3, Users, DollarSign, Image as ImageIcon,
  QrCode, CheckCircle2, XCircle, Search, Camera, CameraOff,
  ChevronLeft, Menu, Home, ArrowRight, Tag,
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

type ViewType = "list" | "form" | "bookings" | "scanner" | "categories";

const viewLabels: Record<ViewType, string> = {
  list: "Événements",
  form: "Formulaire",
  bookings: "Réservations",
  scanner: "Scanner",
  categories: "Catégories",
};

const AdminDashboard = () => {
  const { user, isAdmin, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [events, setEvents] = useState<Event[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [view, setView] = useState<ViewType>("list");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scanCode, setScanCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [scanResult, setScanResult] = useState<null | { valid: boolean; message: string; attendee?: string; event_title?: string; email?: string; venue?: string; city?: string; already_scanned?: boolean; scanned_at?: string }>(null);
  const [recentScans, setRecentScans] = useState<Array<{ ticket_code: string; is_scanned: boolean; scanned_at: string | null; created_at: string }>>([]);
  const html5QrScannerRef = useRef<any>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [tiers, setTiers] = useState<TicketTier[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [categories, setCategories] = useState<Array<{ id: string; name: string; icon: string; sort_order: number }>>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("tag");
  const [savingCategory, setSavingCategory] = useState(false);

  // ─── Auth guard ───
  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      navigate("/go212-auth-x9k4m", { replace: true });
    }
  }, [user, isAdmin, authLoading, navigate]);

  useEffect(() => {
    if (isAdmin) { fetchEvents(); fetchBookings(); fetchRecentScans(); fetchCategories(); }
  }, [isAdmin]);

  const fetchCategories = async () => {
    const { data } = await supabase
      .from("event_categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (data) setCategories(data as any);
  };

  const addCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;
    setSavingCategory(true);
    const maxOrder = categories.length > 0 ? Math.max(...categories.map(c => c.sort_order)) + 1 : 0;
    const { error } = await supabase.from("event_categories").insert({ name, icon: newCategoryIcon, sort_order: maxOrder });
    setSavingCategory(false);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Catégorie ajoutée" });
      setNewCategoryName("");
      setNewCategoryIcon("tag");
      fetchCategories();
    }
  };

  const deleteCategory = async (id: string) => {
    if (!confirm("Supprimer cette catégorie ?")) return;
    const { error } = await supabase.from("event_categories").delete().eq("id", id);
    if (error) toast({ title: "Erreur", description: error.message, variant: "destructive" });
    else { toast({ title: "Catégorie supprimée" }); fetchCategories(); }
  };

  // ─── Data fetchers ───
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

  const fetchRecentScans = async () => {
    const { data } = await supabase
      .from("tickets")
      .select("ticket_code, is_scanned, scanned_at, created_at")
      .eq("is_scanned", true)
      .order("scanned_at", { ascending: false })
      .limit(20);
    if (data) setRecentScans(data);
  };

  // ─── Ticket validation ───
  const validateTicketCode = useCallback(async (code: string) => {
    const cleanCode = code.trim().toLowerCase();
    if (!cleanCode) return;
    setScanning(true);
    setScanResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("validate-ticket", {
        body: { ticket_code: cleanCode },
      });
      if (error) {
        let msg = "Erreur de connexion";
        if (data && typeof data === "object") {
          msg = (data as any).error || (data as any).message || msg;
        } else if (error instanceof Error) {
          try { const parsed = JSON.parse(error.message); msg = parsed.error || parsed.message || msg; } catch { msg = error.message || msg; }
        }
        setScanResult({ valid: false, message: msg });
      } else if (data) {
        setScanResult(data);
        if (data?.valid) { setScanCode(""); fetchRecentScans(); }
      } else {
        setScanResult({ valid: false, message: "Réponse vide du serveur" });
      }
    } catch (e) {
      console.error("Network error:", e);
      setScanResult({ valid: false, message: "Erreur réseau — vérifiez votre connexion" });
    }
    setScanning(false);
  }, []);

  const handleScanTicket = async () => { await validateTicketCode(scanCode); };

  // ─── Camera ───
  const stopCamera = useCallback(async () => {
    if (html5QrScannerRef.current) {
      try { await html5QrScannerRef.current.stop(); html5QrScannerRef.current.clear(); } catch { /* ignore */ }
      html5QrScannerRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setScanResult(null);
    setCameraActive(true);
    setTimeout(async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const scanner = new Html5Qrcode("qr-reader");
        html5QrScannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          async (decodedText: string) => { await stopCamera(); await validateTicketCode(decodedText); },
          () => {}
        );
      } catch (err) {
        console.error("Camera error:", err);
        toast({ title: "Erreur caméra", description: "Impossible d'accéder à la caméra.", variant: "destructive" });
        setCameraActive(false);
      }
    }, 100);
  }, [stopCamera, validateTicketCode]);

  useEffect(() => { return () => { stopCamera(); }; }, [stopCamera]);
  useEffect(() => { if (view !== "scanner") { stopCamera(); } }, [view, stopCamera]);

  // ─── Image ───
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
        canvas.width = width; canvas.height = height;
        canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Compression failed"))), "image/webp", quality);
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
        if (savings > 0) toast({ title: "Image optimisée", description: `Taille réduite de ${savings}%` });
      } catch {
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
      }
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    const path = `${Date.now()}.webp`;
    const { error } = await supabase.storage.from("event-images").upload(path, file, { contentType: "image/webp", cacheControl: "31536000" });
    if (error) { toast({ title: "Erreur upload", description: error.message, variant: "destructive" }); return null; }
    const { data } = supabase.storage.from("event-images").getPublicUrl(path);
    return data.publicUrl;
  };

  // ─── Save event ───
  const handleSave = async () => {
    if (!form.title || !form.starts_at) {
      toast({ title: "Champs requis", description: "Titre et date de début sont obligatoires.", variant: "destructive" });
      return;
    }

    const cleanedTiers = tiers.map((t, i) => ({
      ...t,
      name: t.name.trim(),
      price: Number(t.price) || 0,
      quantity: Number(t.quantity) || 0,
      sort_order: i,
    }));

    if (cleanedTiers.some(t => !t.name)) {
      toast({ title: "Niveau invalide", description: "Chaque niveau doit avoir un nom.", variant: "destructive" });
      return;
    }

    if (cleanedTiers.some(t => t.quantity < 1 || t.price < 0)) {
      toast({ title: "Niveau invalide", description: "Prix >= 0 et quantité >= 1 pour chaque niveau.", variant: "destructive" });
      return;
    }

    setSaving(true);
    let image_url: string | null = null;
    if (imageFile) image_url = await uploadImage(imageFile);

    const totalFromTiers = cleanedTiers.length > 0 ? cleanedTiers.reduce((s, t) => s + t.quantity, 0) : form.total_tickets;
    const priceFromTiers = cleanedTiers.length > 0 ? Math.min(...cleanedTiers.map(t => t.price)) : form.price;

    const payload = {
      title: form.title, description: form.description || null, short_description: form.short_description || null,
      location: form.location || null, city: form.city || null, venue: form.venue || null,
      price: priceFromTiers, total_tickets: totalFromTiers,
      starts_at: form.starts_at.includes("T") ? new Date(form.starts_at).toISOString() : new Date(form.starts_at + "T00:00:00").toISOString(),
      ends_at: form.ends_at ? (form.ends_at.includes("T") ? new Date(form.ends_at).toISOString() : new Date(form.ends_at + "T23:59:59").toISOString()) : null,
      category: form.category || "general", is_published: form.is_published,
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

    if (error) { setSaving(false); toast({ title: "Erreur", description: error.message, variant: "destructive" }); return; }

    if (eventId) {
      const { data: existingTiers, error: existingTiersError } = await supabase
        .from("event_ticket_tiers")
        .select("id, sold_count")
        .eq("event_id", eventId);

      if (existingTiersError) {
        setSaving(false);
        toast({ title: "Erreur", description: existingTiersError.message, variant: "destructive" });
        return;
      }

      const existingTierMap = new Map((existingTiers || []).map(t => [t.id, t.sold_count]));
      const existingIds = new Set((existingTiers || []).map(t => t.id));
      const keptIds = new Set(cleanedTiers.map(t => t.id).filter((id): id is string => Boolean(id)));
      const removedTierIds = [...existingIds].filter(id => !keptIds.has(id));

      const upsertPayloads = cleanedTiers.map((t, i) => ({
        id: t.id ?? crypto.randomUUID(),
        event_id: eventId!,
        name: t.name,
        price: t.price,
        quantity: t.quantity,
        sort_order: i,
        sold_count: t.id ? (existingTierMap.get(t.id) ?? 0) : 0,
        image_url: t.image_url || null,
        buy_link: t.buy_link || null,
      }));

      if (upsertPayloads.length > 0) {
        const { error: upsertError } = await supabase
          .from("event_ticket_tiers")
          .upsert(upsertPayloads, { onConflict: "id" });

        if (upsertError) {
          setSaving(false);
          toast({ title: "Erreur", description: upsertError.message, variant: "destructive" });
          return;
        }
      }

      if (removedTierIds.length > 0) {
        const { error: bookingsUnlinkError } = await supabase
          .from("event_bookings")
          .update({ tier_id: null })
          .eq("event_id", eventId)
          .in("tier_id", removedTierIds);

        if (bookingsUnlinkError) {
          setSaving(false);
          toast({ title: "Erreur", description: bookingsUnlinkError.message, variant: "destructive" });
          return;
        }

        const { error: ticketsUnlinkError } = await supabase
          .from("tickets")
          .update({ tier_id: null })
          .eq("event_id", eventId)
          .in("tier_id", removedTierIds);

        if (ticketsUnlinkError) {
          setSaving(false);
          toast({ title: "Erreur", description: ticketsUnlinkError.message, variant: "destructive" });
          return;
        }

        const { error: deleteTierError } = await supabase
          .from("event_ticket_tiers")
          .delete()
          .eq("event_id", eventId)
          .in("id", removedTierIds);

        if (deleteTierError) {
          setSaving(false);
          toast({ title: "Erreur", description: deleteTierError.message, variant: "destructive" });
          return;
        }
      }
    }

    setSaving(false);
    toast({ title: editingId ? "Événement mis à jour" : "Événement créé" });
    setForm(emptyForm); setTiers([]); setEditingId(null); setImageFile(null); setImagePreview(null);
    setView("list"); fetchEvents();
  };

  const handleEdit = async (event: Event) => {
    setForm({
      title: event.title, description: event.description || "", short_description: event.short_description || "",
      location: event.location || "", city: event.city || "", venue: event.venue || "",
      price: event.price, total_tickets: event.total_tickets,
      starts_at: event.starts_at ? format(new Date(event.starts_at), "yyyy-MM-dd'T'HH:mm") : "",
      ends_at: event.ends_at ? format(new Date(event.ends_at), "yyyy-MM-dd'T'HH:mm") : "",
      category: event.category || "general", is_published: event.is_published,
    });
    setImagePreview(event.image_url); setEditingId(event.id);
    const { data: tiersData } = await supabase.from("event_ticket_tiers").select("*").eq("event_id", event.id).order("sort_order", { ascending: true });
    setTiers(tiersData ? tiersData.map(t => ({ id: t.id, name: t.name, price: t.price, quantity: t.quantity, sort_order: t.sort_order, sold_count: (t as any).sold_count || 0, image_url: t.image_url || null, buy_link: t.buy_link || null })) : []);
    setView("form");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cet événement ?")) return;
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) { toast({ title: "Erreur", description: error.message, variant: "destructive" }); }
    else { toast({ title: "Événement supprimé" }); fetchEvents(); }
  };

  const togglePublish = async (id: string, published: boolean) => {
    await supabase.from("events").update({ is_published: !published }).eq("id", id);
    fetchEvents();
  };

  const switchView = (v: ViewType) => { setView(v); setMobileMenuOpen(false); };

  // ─── Loading ───
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          className="h-10 w-10 rounded-full border-2 border-primary/30 border-t-primary"
          animate={{ rotate: 360 }}
          transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
        />
      </div>
    );
  }

  const totalRevenue = bookings.reduce((sum, b) => sum + b.total_price, 0);
  const totalTicketsSold = bookings.reduce((sum, b) => sum + b.quantity, 0);

  const navItems: { icon: typeof BarChart3; label: string; value: ViewType }[] = [
    { icon: BarChart3, label: "Événements", value: "list" },
    { icon: Tag, label: "Catégories", value: "categories" },
    { icon: Ticket, label: "Réservations", value: "bookings" },
    { icon: QrCode, label: "Scanner", value: "scanner" },
  ];

  const stats = [
    { icon: Calendar, label: "Événements", value: events.length, sub: "total", action: () => switchView("list") },
    { icon: Ticket, label: "Billets vendus", value: totalTicketsSold, sub: "tickets", action: () => switchView("scanner") },
    { icon: DollarSign, label: "Revenus", value: `${totalRevenue.toLocaleString()}`, sub: "DH", action: () => switchView("bookings") },
    { icon: Users, label: "Réservations", value: bookings.length, sub: "total", action: () => switchView("bookings") },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* ═══════════════════ HEADER ═══════════════════ */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button
              className="sm:hidden p-2 -ml-2 rounded-xl hover:bg-accent transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-lg sm:text-xl font-bold">
              Go<span className="text-gradient">212</span>
            </span>
            <span className="hidden sm:inline-flex text-[10px] text-muted-foreground bg-accent px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider">
              Admin
            </span>
          </div>

          {/* Desktop nav */}
          <nav className="hidden sm:flex items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.value}
                onClick={() => switchView(item.value)}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  view === item.value
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                }`}
              >
                {view === item.value && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 rounded-full bg-primary"
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="hidden sm:inline-flex rounded-full text-xs gap-1.5"
            >
              <Home className="h-3.5 w-3.5" /> Site
            </Button>
            <Button variant="ghost" size="sm" onClick={signOut} className="rounded-full text-xs gap-1.5">
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Déconnexion</span>
            </Button>
          </div>
        </div>
      </header>

      {/* ═══════════════════ MOBILE MENU OVERLAY ═══════════════════ */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="sm:hidden fixed inset-x-0 top-14 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 shadow-lg"
          >
            <div className="p-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.value}
                  onClick={() => switchView(item.value)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    view === item.value
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </button>
              ))}
              <button
                onClick={() => { navigate("/"); setMobileMenuOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-muted-foreground hover:bg-accent"
              >
                <Home className="h-4 w-4" /> Voir le site
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════════ MAIN CONTENT ═══════════════════ */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6 sm:space-y-8">

        {/* ─── Breadcrumb (mobile) ─── */}
        {view !== "list" && (
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-sm sm:hidden"
          >
            <button onClick={() => setView("list")} className="text-muted-foreground hover:text-foreground flex items-center gap-1">
              <ChevronLeft className="h-4 w-4" /> Retour
            </button>
            <span className="text-muted-foreground/50">/</span>
            <span className="font-medium">{viewLabels[view]}</span>
          </motion.div>
        )}

        {/* ─── STATS GRID ─── */}
        {(view === "list" || !isMobile) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
          >
            {stats.map((s, i) => (
              <motion.button
                key={s.label}
                onClick={s.action}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="group relative overflow-hidden rounded-2xl border border-border/50 bg-card p-4 sm:p-5 text-left transition-all hover:shadow-lg hover:border-primary/20"
              >
                <div className="absolute top-0 right-0 w-20 h-20 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-primary/10 transition-colors" />
                <div className="relative">
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="p-2 rounded-xl bg-primary/10 text-primary">
                      <s.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                  </div>
                  <p className="text-xl sm:text-2xl font-display font-bold tracking-tight">{s.value}</p>
                  <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">{s.label}</p>
                </div>
              </motion.button>
            ))}
          </motion.div>
        )}

        {/* ─── ACTION BAR ─── */}
        {view === "list" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-between"
          >
            <h2 className="font-display text-lg sm:text-xl font-bold">Événements</h2>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                onClick={() => { setForm(emptyForm); setEditingId(null); setImageFile(null); setImagePreview(null); setTiers([]); setView("form"); }}
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-go gap-2 px-5"
              >
                <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Nouvel événement</span><span className="sm:hidden">Créer</span>
              </Button>
            </motion.div>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {/* ═══════════════════ EVENT LIST ═══════════════════ */}
          {view === "list" && (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
              {events.length === 0 && (
                <div className="rounded-2xl border-2 border-dashed border-border/60 p-10 sm:p-16 text-center">
                  <Calendar className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                  <p className="text-muted-foreground font-medium">Aucun événement</p>
                  <p className="text-sm text-muted-foreground/60 mt-1">Créez votre premier événement pour commencer</p>
                </div>
              )}
              {events.map((ev, i) => (
                <motion.div
                  key={ev.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <div className="group rounded-2xl border border-border/50 bg-card overflow-hidden hover:shadow-lg hover:border-primary/15 transition-all">
                    <div className="flex flex-col sm:flex-row">
                      {/* Image */}
                      {ev.image_url && (
                        <div className="sm:w-44 lg:w-52 h-36 sm:h-auto flex-shrink-0 relative overflow-hidden">
                          <img
                            src={ev.image_url}
                            alt={ev.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent sm:bg-gradient-to-r" />
                        </div>
                      )}
                      {/* Content */}
                      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <h3 className="font-display text-base sm:text-lg font-bold truncate">{ev.title}</h3>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
                                  ev.is_published ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                                }`}>
                                  {ev.is_published ? "Publié" : "Brouillon"}
                                </span>
                              </div>
                              {(ev.short_description || ev.description) && (
                                <p className="text-sm text-muted-foreground line-clamp-1">{ev.short_description || ev.description}</p>
                              )}
                            </div>
                            {/* Desktop actions */}
                            <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
                              <button onClick={() => togglePublish(ev.id, ev.is_published)} className="p-2 rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors" title={ev.is_published ? "Masquer" : "Publier"}>
                                {ev.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                              <button onClick={() => handleEdit(ev)} className="p-2 rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button onClick={() => handleDelete(ev.id)} className="p-2 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>

                          {/* Meta info */}
                          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground mt-2">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-primary/60" />
                              {format(new Date(ev.starts_at), "dd/MM/yyyy HH:mm")}
                            </span>
                            {ev.city && (
                              <span className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 text-primary/60" /> {ev.city}
                              </span>
                            )}
                            <span className="flex items-center gap-1.5">
                              <Ticket className="h-3.5 w-3.5 text-primary/60" />
                              {ev.sold_tickets}/{ev.total_tickets}
                            </span>
                            <span className="font-semibold text-foreground">{ev.price} DH</span>
                          </div>
                        </div>

                        {/* Mobile actions */}
                        <div className="sm:hidden flex items-center gap-2 mt-3 pt-3 border-t border-border/30">
                          <button onClick={() => handleEdit(ev)} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-accent/60 text-xs font-medium hover:bg-accent transition-colors">
                            <Edit3 className="h-3.5 w-3.5" /> Modifier
                          </button>
                          <button onClick={() => togglePublish(ev.id, ev.is_published)} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-accent/60 text-xs font-medium hover:bg-accent transition-colors">
                            {ev.is_published ? <><EyeOff className="h-3.5 w-3.5" /> Masquer</> : <><Eye className="h-3.5 w-3.5" /> Publier</>}
                          </button>
                          <button onClick={() => handleDelete(ev.id)} className="p-2 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* ═══════════════════ EVENT FORM ═══════════════════ */}
          {view === "form" && (
            <motion.div key="form" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="max-w-3xl mx-auto">
              <div className="rounded-2xl border border-border/50 bg-card overflow-hidden">
                {/* Form header */}
                <div className="px-5 sm:px-7 py-5 border-b border-border/50 flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-primary/10 text-primary">
                    {editingId ? <Edit3 className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold">{editingId ? "Modifier l'événement" : "Nouvel événement"}</h2>
                    <p className="text-xs text-muted-foreground">Remplissez les informations ci-dessous</p>
                  </div>
                </div>

                <div className="p-5 sm:p-7 space-y-6">
                  {/* Image upload */}
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-3 block">Image de couverture</Label>
                    {imagePreview ? (
                      <div className="relative rounded-2xl overflow-hidden aspect-video max-w-lg group">
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                          <button
                            onClick={() => { setImageFile(null); setImagePreview(null); }}
                            className="p-2 rounded-full bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/20"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full max-w-lg aspect-video border-2 border-dashed border-border/60 rounded-2xl cursor-pointer hover:border-primary/40 hover:bg-accent/20 transition-all">
                        <ImageIcon className="h-8 w-8 text-muted-foreground/40 mb-2" />
                        <span className="text-sm text-muted-foreground">Cliquer pour ajouter</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                      </label>
                    )}
                  </div>

                  {/* Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2 sm:col-span-2">
                      <Label className="text-xs font-semibold">Titre *</Label>
                      <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Festival de musique..." className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label className="text-xs font-semibold">Description courte</Label>
                      <Input value={form.short_description} onChange={e => setForm(f => ({ ...f, short_description: e.target.value }))} placeholder="En une phrase..." className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label className="text-xs font-semibold">Description complète</Label>
                      <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={4} placeholder="Détails de l'événement..." className="rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Lieu / Adresse</Label>
                      <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="123 Bd Anfa..." className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Ville</Label>
                      <Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="Casablanca" className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Salle / Venue</Label>
                      <Input value={form.venue} onChange={e => setForm(f => ({ ...f, venue: e.target.value }))} placeholder="Théâtre Mohammed V..." className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Catégorie</Label>
                      <select
                        value={form.category}
                        onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                        className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        <option value="general">Général</option>
                        {categories.map(c => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Date de début *</Label>
                      <Input type="date" value={form.starts_at?.split("T")[0] || ""} onChange={e => setForm(f => ({ ...f, starts_at: e.target.value + (f.starts_at?.includes("T") ? "T" + f.starts_at.split("T")[1] : "") }))} className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Heure de début</Label>
                      <Input type="time" value={form.starts_at?.includes("T") ? form.starts_at.split("T")[1] : ""} onChange={e => setForm(f => ({ ...f, starts_at: (f.starts_at?.split("T")[0] || "") + (e.target.value ? "T" + e.target.value : "") }))} className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Date de fin</Label>
                      <div className="flex gap-2">
                        <Input type="date" value={form.ends_at?.split("T")[0] || ""} onChange={e => setForm(f => ({ ...f, ends_at: e.target.value + (f.ends_at?.includes("T") ? "T" + f.ends_at.split("T")[1] : "") }))} className="flex-1 h-11 rounded-xl" />
                        {form.ends_at && (
                          <button onClick={() => setForm(f => ({ ...f, ends_at: "" }))} className="h-11 w-11 rounded-xl flex items-center justify-center hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs font-semibold">Heure de fin</Label>
                      <Input type="time" value={form.ends_at?.includes("T") ? form.ends_at.split("T")[1] : ""} disabled={!form.ends_at} onChange={e => setForm(f => ({ ...f, ends_at: (f.ends_at?.split("T")[0] || "") + (e.target.value ? "T" + e.target.value : "") }))} className="h-11 rounded-xl" />
                    </div>
                    {tiers.length === 0 && (
                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">Prix (DH)</Label>
                        <Input type="number" min={0} value={form.price} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} className="h-11 rounded-xl" />
                      </div>
                    )}
                    {tiers.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">Prix (DH)</Label>
                        <Input disabled value={`${Math.min(...tiers.map(t => t.price))} — ${Math.max(...tiers.map(t => t.price))} DH`} className="h-11 rounded-xl bg-muted text-muted-foreground cursor-not-allowed" />
                        <p className="text-[11px] text-muted-foreground">Géré par les niveaux de billets</p>
                      </div>
                    )}
                    {tiers.length === 0 && (
                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">Nombre de billets</Label>
                        <Input type="number" min={1} value={form.total_tickets} onChange={e => setForm(f => ({ ...f, total_tickets: Number(e.target.value) }))} className="h-11 rounded-xl" />
                      </div>
                    )}
                  </div>

                  {/* Tiers */}
                  <TicketTierManager tiers={tiers} onChange={setTiers} />

                  {tiers.length > 0 && (
                    <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-primary/5 border border-primary/10">
                      <span className="text-sm">💡</span>
                      <p className="text-xs text-muted-foreground">Les champs Prix et Nombre de billets sont gérés automatiquement par les niveaux ci-dessus.</p>
                    </div>
                  )}

                  {/* Publish switch */}
                  <div className="flex items-center justify-between p-4 rounded-xl bg-accent/30 border border-border/30">
                    <div>
                      <Label className="font-medium text-sm">Publier</Label>
                      <p className="text-xs text-muted-foreground">Rendre visible sur le site</p>
                    </div>
                    <Switch checked={form.is_published} onCheckedChange={(v) => setForm(f => ({ ...f, is_published: v }))} />
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                    <Button variant="outline" onClick={() => setView("list")} className="rounded-full h-11">
                      Annuler
                    </Button>
                    <motion.div whileTap={{ scale: 0.97 }} className="flex-1 sm:flex-none">
                      <Button
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full sm:w-auto rounded-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 shadow-go px-8 gap-2"
                      >
                        {saving ? (
                          <motion.div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} />
                        ) : (
                          <>{editingId ? "Mettre à jour" : "Créer l'événement"} <ArrowRight className="h-4 w-4" /></>
                        )}
                      </Button>
                    </motion.div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ═══════════════════ BOOKINGS ═══════════════════ */}
          {view === "bookings" && (
            <motion.div key="bookings" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-lg sm:text-xl font-bold">Réservations</h2>
                <span className="text-xs text-muted-foreground bg-accent px-2.5 py-1 rounded-full font-medium">{bookings.length} total</span>
              </div>

              {bookings.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-border/60 p-10 sm:p-16 text-center">
                  <Ticket className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                  <p className="text-muted-foreground font-medium">Aucune réservation</p>
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden md:block rounded-2xl border border-border/50 bg-card overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border/50 bg-muted/30">
                            <th className="text-left px-5 py-3.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Nom</th>
                            <th className="text-left px-5 py-3.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Email</th>
                            <th className="text-left px-5 py-3.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Tél</th>
                            <th className="text-left px-5 py-3.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Qté</th>
                            <th className="text-left px-5 py-3.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Total</th>
                            <th className="text-left px-5 py-3.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Status</th>
                            <th className="text-left px-5 py-3.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Tickets</th>
                            <th className="text-left px-5 py-3.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/30">
                          {bookings.map((b) => (
                            <tr key={b.id} className="hover:bg-accent/20 transition-colors">
                              <td className="px-5 py-3.5 font-medium">{b.full_name}</td>
                              <td className="px-5 py-3.5 text-muted-foreground">{b.email}</td>
                              <td className="px-5 py-3.5 text-muted-foreground">{b.phone}</td>
                              <td className="px-5 py-3.5">{b.quantity}</td>
                              <td className="px-5 py-3.5 font-semibold">{b.total_price} DH</td>
                              <td className="px-5 py-3.5">
                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                                  b.status === "confirmed" ? "bg-primary/10 text-primary" : "bg-accent text-muted-foreground"
                                }`}>
                                  {b.status}
                                </span>
                              </td>
                              <td className="px-5 py-3.5">
                                {b.tickets && b.tickets.length > 0 ? (
                                  <div className="space-y-1">
                                    {b.tickets.map((t, i) => (
                                      <div key={i} className="flex items-center gap-1.5">
                                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${t.is_scanned ? "bg-primary" : "bg-muted-foreground/40"}`} />
                                        <button
                                          onClick={() => { setScanCode(t.ticket_code); switchView("scanner"); }}
                                          className="font-mono text-[10px] text-muted-foreground hover:text-primary transition-colors truncate max-w-[120px]"
                                        >
                                          {t.ticket_code.slice(0, 12)}…
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground/40">—</span>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-muted-foreground text-xs">{format(new Date(b.created_at), "dd/MM/yyyy")}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Mobile cards */}
                  <div className="md:hidden space-y-3">
                    {bookings.map((b, i) => (
                      <motion.div
                        key={b.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="rounded-2xl border border-border/50 bg-card p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-sm">{b.full_name}</p>
                            <p className="text-xs text-muted-foreground">{b.email}</p>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            b.status === "confirmed" ? "bg-primary/10 text-primary" : "bg-accent text-muted-foreground"
                          }`}>
                            {b.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-3">
                            <span className="text-muted-foreground">{b.quantity} billet{b.quantity > 1 ? "s" : ""}</span>
                            <span className="font-semibold">{b.total_price} DH</span>
                          </div>
                          <span className="text-muted-foreground">{format(new Date(b.created_at), "dd/MM/yyyy")}</span>
                        </div>
                        {b.tickets && b.tickets.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-border/30">
                            {b.tickets.map((t, j) => (
                              <button
                                key={j}
                                onClick={() => { setScanCode(t.ticket_code); switchView("scanner"); }}
                                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-mono transition-colors ${
                                  t.is_scanned ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground hover:bg-accent"
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${t.is_scanned ? "bg-primary" : "bg-muted-foreground/40"}`} />
                                {t.ticket_code.slice(0, 8)}…
                              </button>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* ═══════════════════ CATEGORIES ═══════════════════ */}
          {view === "categories" && (
            <motion.div key="categories" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-2xl mx-auto space-y-5">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-lg sm:text-xl font-bold">Catégories</h2>
                <span className="text-xs text-muted-foreground bg-accent px-2.5 py-1 rounded-full font-medium">{categories.length} total</span>
              </div>

              {/* Add new category */}
              <div className="rounded-2xl border border-border/50 bg-card p-5 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Tag className="h-4 w-4 text-primary" />
                  <h3 className="text-sm font-semibold">Ajouter une catégorie</h3>
                </div>
                <div className="flex gap-3">
                  <Input
                    placeholder="Nom de la catégorie..."
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addCategory()}
                    className="h-11 rounded-xl flex-1"
                  />
                  <select
                    value={newCategoryIcon}
                    onChange={e => setNewCategoryIcon(e.target.value)}
                    className="h-11 rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="tag">🏷️ Tag</option>
                    <option value="music">🎵 Musique</option>
                    <option value="party-popper">🎉 Fête</option>
                    <option value="mic-2">🎤 Micro</option>
                    <option value="trophy">🏆 Sport</option>
                    <option value="graduation-cap">🎓 Formation</option>
                  </select>
                  <Button
                    onClick={addCategory}
                    disabled={savingCategory || !newCategoryName.trim()}
                    className="h-11 rounded-xl px-5 gap-2"
                  >
                    <Plus className="h-4 w-4" /> Ajouter
                  </Button>
                </div>
              </div>

              {/* Category list */}
              <div className="rounded-2xl border border-border/50 bg-card overflow-hidden">
                {categories.length === 0 ? (
                  <div className="p-10 text-center">
                    <Tag className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Aucune catégorie</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/30">
                    {categories.map((cat, i) => (
                      <motion.div
                        key={cat.id}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="flex items-center justify-between px-5 py-3.5 hover:bg-accent/20 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-xl bg-primary/10 text-primary">
                            <Tag className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{cat.name}</p>
                            <p className="text-[11px] text-muted-foreground">Icône: {cat.icon}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => deleteCategory(cat.id)}
                          className="p-2 rounded-xl hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ═══════════════════ SCANNER ═══════════════════ */}
          {view === "scanner" && (
            <motion.div key="scanner" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="max-w-2xl mx-auto space-y-5">
              {/* Main Scanner Card */}
              <div className="relative overflow-hidden rounded-3xl border border-border/50 bg-card shadow-lg">
                {/* Decorative gradient header */}
                <div className="relative h-24 sm:h-28 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent overflow-hidden">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,hsl(var(--primary)/0.15),transparent_70%)]" />
                  <motion.div
                    className="absolute -top-8 -right-8 w-32 h-32 rounded-full border border-primary/20"
                    animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  />
                  <div className="relative z-10 p-5 sm:p-6 pb-0">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-2xl bg-primary/15 backdrop-blur-sm">
                        <QrCode className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                      </div>
                      <div>
                        <h2 className="font-display text-lg sm:text-xl font-bold">Scanner</h2>
                        <p className="text-[11px] sm:text-xs text-muted-foreground">QR code ou saisie manuelle</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-5">
                  {/* Camera toggle */}
                  <motion.button
                    onClick={cameraActive ? stopCamera : startCamera}
                    className={`w-full flex items-center justify-center gap-3 py-3.5 sm:py-4 rounded-2xl font-medium text-sm transition-all ${
                      cameraActive
                        ? "bg-destructive/10 text-destructive border border-destructive/20"
                        : "bg-primary/10 text-primary border border-primary/20"
                    }`}
                    whileTap={{ scale: 0.98 }}
                  >
                    {cameraActive ? <><CameraOff className="h-5 w-5" /> Arrêter la caméra</> : <><Camera className="h-5 w-5" /> Ouvrir la caméra</>}
                  </motion.button>

                  <AnimatePresence>
                    {cameraActive && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ type: "spring", damping: 25, stiffness: 200 }}>
                        <div className="relative rounded-2xl overflow-hidden bg-black/95 border border-border/30">
                          <div id="qr-reader" className="w-full" />
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                            <p className="text-center text-xs text-white/80 font-medium">Pointez vers le QR code</p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-border/60" />
                    <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">ou saisie manuelle</span>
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
                        className="pl-10 h-11 sm:h-12 rounded-xl font-mono text-sm bg-muted/40 border-border/50 focus:bg-background"
                        onKeyDown={(e) => e.key === "Enter" && handleScanTicket()}
                      />
                    </div>
                    <motion.div whileTap={{ scale: 0.95 }}>
                      <Button
                        onClick={handleScanTicket}
                        disabled={scanning || !scanCode.trim()}
                        className="h-11 sm:h-12 px-5 sm:px-6 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        {scanning ? (
                          <motion.div className="h-5 w-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full" animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }} />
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
                          scanResult.valid ? "bg-primary/5 border border-primary/30" : "bg-destructive/5 border border-destructive/30"
                        }`}
                      >
                        <div className={`px-4 sm:px-5 py-3 flex items-center gap-3 ${scanResult.valid ? "bg-primary/10" : "bg-destructive/10"}`}>
                          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 10, stiffness: 200, delay: 0.1 }}>
                            {scanResult.valid ? <CheckCircle2 className="h-6 w-6 sm:h-7 sm:w-7 text-primary" /> : <XCircle className="h-6 w-6 sm:h-7 sm:w-7 text-destructive" />}
                          </motion.div>
                          <p className="font-display font-bold text-sm sm:text-base">{scanResult.message}</p>
                        </div>
                        {(scanResult.attendee || scanResult.event_title || scanResult.already_scanned) && (
                          <div className="px-4 sm:px-5 py-4 space-y-2">
                            {scanResult.attendee && (
                              <div className="flex items-center gap-2.5 text-sm">
                                <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <span className="text-muted-foreground">Participant:</span>
                                <span className="font-semibold">{scanResult.attendee}</span>
                              </div>
                            )}
                            {scanResult.email && (
                              <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                                <span className="h-4 w-4 flex items-center justify-center flex-shrink-0 text-xs">✉</span>
                                {scanResult.email}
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
                              <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                                <MapPin className="h-4 w-4 flex-shrink-0" />
                                {scanResult.venue}{scanResult.city ? `, ${scanResult.city}` : ""}
                              </div>
                            )}
                            {scanResult.already_scanned && scanResult.scanned_at && (
                              <div className="mt-2 px-3 py-2 rounded-xl bg-destructive/10 text-destructive text-xs font-medium">
                                ⚠️ Déjà scanné le {format(new Date(scanResult.scanned_at), "dd/MM/yyyy à HH:mm")}
                              </div>
                            )}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {scanResult?.valid && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                      <Button
                        onClick={() => { setScanResult(null); setScanCode(""); if (!cameraActive) startCamera(); }}
                        className="w-full h-11 sm:h-12 rounded-xl bg-primary/10 text-primary hover:bg-primary/15 font-medium"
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
                    <QrCode className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Aucun ticket scanné</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border/30 max-h-[320px] overflow-y-auto">
                    {recentScans.map((s, i) => (
                      <motion.div
                        key={s.ticket_code}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="flex items-center justify-between px-5 py-3 hover:bg-accent/20 transition-colors"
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
      </main>
    </div>
  );
};

export default AdminDashboard;
