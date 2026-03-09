import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import {
  QrCode, CheckCircle2, XCircle, Search, Camera, CameraOff,
  LogOut, Loader2, ArrowRight, Ticket, Shield,
} from "lucide-react";
import { format } from "date-fns";

interface ScanResult {
  valid: boolean;
  message: string;
  attendee?: string;
  event_title?: string;
  email?: string;
  venue?: string;
  city?: string;
  already_scanned?: boolean;
  scanned_at?: string;
}

interface RecentScan {
  ticket_code: string;
  is_scanned: boolean;
  scanned_at: string | null;
  created_at: string;
}

const StaffScannerPage = () => {
  const { user, isAdmin, isStaff, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();

  const [scanCode, setScanCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [recentScans, setRecentScans] = useState<RecentScan[]>([]);
  const html5QrScannerRef = useRef<any>(null);

  // Auth guard — staff or admin only
  useEffect(() => {
    if (!authLoading && (!user || (!isStaff && !isAdmin))) {
      navigate("/go212-auth-x9k4m", { replace: true });
    }
  }, [user, isStaff, isAdmin, authLoading, navigate]);

  useEffect(() => {
    if (isStaff || isAdmin) fetchRecentScans();
  }, [isStaff, isAdmin]);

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
    } catch {
      setScanResult({ valid: false, message: "Erreur réseau — vérifiez votre connexion" });
    }
    setScanning(false);
  }, []);

  const stopCamera = useCallback(async () => {
    if (html5QrScannerRef.current) {
      try { await html5QrScannerRef.current.stop(); html5QrScannerRef.current.clear(); } catch { /* */ }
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
        const scanner = new Html5Qrcode("staff-qr-reader");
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

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-foreground">Go 212 Staff</h1>
              <p className="text-xs text-muted-foreground">Scanner de tickets</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={signOut} className="text-muted-foreground">
            <LogOut className="h-4 w-4 mr-1" /> Déconnexion
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 space-y-6">
        {/* Scanner Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden"
        >
          {/* Gradient header */}
          <div className="relative h-20 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent flex items-center justify-center">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,hsl(var(--primary)/0.15),transparent_70%)]" />
            <div className="relative flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/20 backdrop-blur-sm">
                <QrCode className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Scanner</h2>
                <p className="text-xs text-muted-foreground">Scannez ou entrez un code</p>
              </div>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* Camera toggle */}
            <Button
              onClick={cameraActive ? stopCamera : startCamera}
              variant={cameraActive ? "destructive" : "default"}
              className="w-full h-12 rounded-xl text-sm font-medium gap-2"
            >
              {cameraActive ? <><CameraOff className="h-4 w-4" /> Arrêter la caméra</> : <><Camera className="h-4 w-4" /> Ouvrir la caméra</>}
            </Button>

            {/* Camera viewport */}
            <AnimatePresence>
              {cameraActive && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden rounded-xl"
                >
                  <div id="staff-qr-reader" className="w-full rounded-xl overflow-hidden" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Manual input */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Entrez le code du ticket..."
                  value={scanCode}
                  onChange={e => setScanCode(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && validateTicketCode(scanCode)}
                  className="pl-10 h-12 rounded-xl bg-muted/50 border-0 text-sm"
                />
              </div>
              <Button
                onClick={() => validateTicketCode(scanCode)}
                disabled={scanning || !scanCode.trim()}
                className="h-12 px-5 rounded-xl"
              >
                {scanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              </Button>
            </div>

            {/* Scan result */}
            <AnimatePresence mode="wait">
              {scanResult && (
                <motion.div
                  key={scanResult.message}
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className={`rounded-xl border p-4 ${
                    scanResult.valid
                      ? "bg-primary/5 border-primary/30"
                      : "bg-destructive/5 border-destructive/30"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {scanResult.valid ? (
                      <CheckCircle2 className="h-6 w-6 text-primary mt-0.5 shrink-0" />
                    ) : (
                      <XCircle className="h-6 w-6 text-destructive mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className={`font-semibold text-sm ${scanResult.valid ? "text-primary" : "text-destructive"}`}>
                        {scanResult.message}
                      </p>
                      {scanResult.valid && scanResult.attendee && (
                        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                          <p><span className="font-medium text-foreground">{scanResult.attendee}</span></p>
                          {scanResult.event_title && <p>{scanResult.event_title}</p>}
                          {scanResult.venue && <p>{scanResult.venue}{scanResult.city ? `, ${scanResult.city}` : ""}</p>}
                        </div>
                      )}
                      {scanResult.already_scanned && scanResult.scanned_at && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Scanné le {format(new Date(scanResult.scanned_at), "dd/MM/yyyy à HH:mm")}
                        </p>
                      )}
                    </div>
                  </div>
                  {(scanResult.valid || scanResult.already_scanned) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full mt-3 text-xs"
                      onClick={() => { setScanResult(null); setScanCode(""); }}
                    >
                      Scanner suivant →
                    </Button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Recent Scans */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden"
        >
          <div className="flex items-center gap-2 px-5 py-4 border-b border-border/50">
            <Ticket className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Scans récents</h3>
            <span className="ml-auto text-xs text-muted-foreground">{recentScans.length}</span>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-border/30">
            {recentScans.length === 0 ? (
              <p className="p-5 text-center text-sm text-muted-foreground">Aucun scan récent</p>
            ) : (
              recentScans.map((scan, i) => (
                <motion.div
                  key={scan.ticket_code + i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between px-5 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    <code className="text-xs font-mono text-foreground truncate">{scan.ticket_code}</code>
                  </div>
                  {scan.scanned_at && (
                    <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                      {format(new Date(scan.scanned_at), "HH:mm")}
                    </span>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default StaffScannerPage;
