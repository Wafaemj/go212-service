import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Lock, Loader2 } from "lucide-react";

const LoginPage = () => {
  const { signIn, user, isAdmin, isStaff, loading } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!loading && user) {
      if (isAdmin) navigate("/go212-panel-r7w2q", { replace: true });
      else if (isStaff) navigate("/go212-scan-v3h8p", { replace: true });
    }
  }, [loading, user, isAdmin, isStaff, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const result = await signIn(email, password);
    setSubmitting(false);
    if (result.error) {
      toast({ title: "Erreur", description: result.error.message, variant: "destructive" });
    } else {
      // Navigate immediately based on resolved roles — no race condition
      if (result.isAdmin) navigate("/go212-panel-r7w2q", { replace: true });
      else if (result.isStaff) navigate("/go212-scan-v3h8p", { replace: true });
    }
  };

  // No loading gate — render the form immediately.
  // Auth redirect handles post-login navigation.

  return (
    <Layout>
      <div className="min-h-screen flex items-center justify-center px-4 pt-24 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <Card className="border-border/50 shadow-elevated">
            <CardHeader className="text-center pb-2">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                <Lock className="h-7 w-7 text-primary" />
              </div>
              <CardTitle className="font-display text-2xl">
                Go <span className="text-gradient">212</span> Admin
              </CardTitle>
              <CardDescription>Espace réservé à l'administration</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input id="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Mot de passe</Label>
                  <Input id="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                </div>
                <Button type="submit" disabled={submitting} className="w-full gradient-go text-primary-foreground shadow-go">
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Connexion...</> : "Se connecter"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </Layout>
  );
};

export default LoginPage;
