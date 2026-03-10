import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import GoRidePage from "./pages/GoRidePage";
import GoBikePage from "./pages/GoBikePage";
import GoWashPage from "./pages/GoWashPage";
import GoCleanPage from "./pages/GoCleanPage";
import GoFixPage from "./pages/GoFixPage";
import GoPrintPage from "./pages/GoPrintPage";
import GoEventPage from "./pages/GoEventPage";
import EventDetailPage from "./pages/EventDetailPage";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import StaffScannerPage from "./pages/StaffScannerPage";
import MentionsLegalesPage from "./pages/MentionsLegalesPage";
import PolitiqueConfidentialitePage from "./pages/PolitiqueConfidentialitePage";
import NotFound from "./pages/NotFound";
import ScrollToTop from "./components/ScrollToTop";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/goride" element={<GoRidePage />} />
              <Route path="/gobike" element={<GoBikePage />} />
              <Route path="/gowash" element={<GoWashPage />} />
              <Route path="/goclean" element={<GoCleanPage />} />
              <Route path="/gofix" element={<GoFixPage />} />
              <Route path="/goprint" element={<GoPrintPage />} />
              <Route path="/goevent" element={<GoEventPage />} />
              <Route path="/goevent/:id" element={<EventDetailPage />} />
              <Route path="/go212-auth-x9k4m" element={<LoginPage />} />
              <Route path="/go212-panel-r7w2q" element={<AdminDashboard />} />
              <Route path="/go212-scan-v3h8p" element={<StaffScannerPage />} />
              <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
              <Route path="/politique-de-confidentialite" element={<PolitiqueConfidentialitePage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
