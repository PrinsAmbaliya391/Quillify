import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Feather, ShieldCheck } from "lucide-react";

/**
 * VerifyOtp Page.
 * 
 * Handles the multi-factor authentication step by verifying the 6-digit code
 * sent to the user's email for both signup and login flows.
 */
const VerifyOtp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, isLoading } = useAuth();
  const { email, type } = (location.state as { email: string; type: "signup" | "login" }) || {};
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, isLoading, navigate]);

  if (isLoading) return null;

  if (!email) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">No email provided for verification.</p>
          <Link to="/login" className="text-accent hover:underline">Go to login</Link>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (type === "signup") {
        await apiFetch("/auth/verify-otp", { method: "POST", body: { email, otp } });
        toast.success("Email verified! Please log in.");
        navigate("/login");
      } else {
        const data = await apiFetch("/auth/verify-login-otp", {
          method: "POST",
          body: { email, otp },
        });
        login(data.access_token, data.refresh_token, email);
        toast.success("Logged in successfully!");
        navigate("/dashboard");
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <Feather className="h-8 w-8 text-accent" />
            <span className="font-display text-2xl font-bold text-foreground">Quillify</span>
          </Link>
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-accent/10 flex items-center justify-center">
              <ShieldCheck className="h-8 w-8 text-accent" />
            </div>
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground mb-2">Verify your email</h1>
          <p className="text-muted-foreground">
            We sent a code to <span className="font-medium text-foreground">{email}</span>
          </p>
        </div>

        <div className="glass-card rounded-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="otp">Verification Code</Label>
              <Input
                id="otp"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit code"
                maxLength={6}
                className="text-center text-lg tracking-widest"
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Verifying..." : "Verify"}
            </Button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default VerifyOtp;
