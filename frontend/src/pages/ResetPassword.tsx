import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Feather, ShieldCheck } from "lucide-react";

/**
 * Reset Password Page.
 * 
 * Allows users to set a new password using the OTP received in their email.
 */
const ResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const email = location.state?.email || searchParams.get("email") || "";

  const [form, setForm] = useState({
    email,
    otp: "",
    new_password: "",
    confirm_password: "",
  });
  const [loading, setLoading] = useState(false);

  // Update form email if it was initially empty but provided later via props/state
  useEffect(() => {
    if (email && !form.email) {
      setForm(f => ({ ...f, email }));
    }
  }, [email, form.email]);

  useEffect(() => {
    if (!email) {
      toast.error("Please start the forgot password process first.");
      navigate("/forgot-password");
    }
  }, [email, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (form.new_password !== form.confirm_password) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await apiFetch("/auth/reset-password", {
        method: "POST",
        body: {
          email: form.email,
          otp: form.otp,
          new_password: form.new_password,
        },
      });
      toast.success("Password reset successful! Please log in.");
      navigate("/login");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <Feather className="h-8 w-8 text-accent" />
            <span className="font-display text-2xl font-bold text-foreground">Quillify</span>
          </Link>
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 mb-4">
            <ShieldCheck className="h-6 w-6 text-accent" />
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground mb-2">Reset Password</h1>
          <p className="text-muted-foreground">Enter the 6-digit code sent to {email}</p>
        </div>

        <div className="glass-card rounded-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="otp">Reset Code</Label>
              <Input
                id="otp"
                type="text"
                maxLength={6}
                value={form.otp}
                onChange={(e) => setForm((f) => ({ ...f, otp: e.target.value }))}
                placeholder="000000"
                className="text-center text-2xl tracking-[0.5em] font-mono h-14"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="new_password">New Password</Label>
              <Input
                id="new_password"
                type="password"
                value={form.new_password}
                onChange={(e) => setForm((f) => ({ ...f, new_password: e.target.value }))}
                placeholder="••••••••"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm_password">Confirm New Password</Label>
              <Input
                id="confirm_password"
                type="password"
                value={form.confirm_password}
                onChange={(e) => setForm((f) => ({ ...f, confirm_password: e.target.value }))}
                placeholder="••••••••"
                required
              />
            </div>

            <Button type="submit" className="w-full h-12" disabled={loading}>
              {loading ? "Resetting..." : "Reset Password"}
            </Button>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
