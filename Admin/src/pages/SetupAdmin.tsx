import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Newspaper, Lock, Loader2, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { API_BASE_URL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SetupAdmin() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/auth/setup-status`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to check setup status");
        return response.json();
      })
      .then(({ needsSetup }) => {
        if (!needsSetup) navigate("/login", { replace: true });
      })
      .catch(() => toast.error("Server se setup status check nahi ho paya."))
      .finally(() => setChecking(false));
  }, [navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !password) return toast.error("Name, email aur password bharna zaroori hai.");
    if (password.length < 12) return toast.error("Password kam se kam 12 characters ka rakhein.");
    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/setup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, email, password }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) return toast.error(body.error || "Admin setup complete nahi ho paya.");
      login(body.user.name, body.user.role, body.user.email, body.user.profilePic);
      toast.success("Admin account successfully create ho gaya.");
      navigate("/admin", { replace: true });
    } catch {
      toast.error("Server se connect nahi ho paya.");
    } finally {
      setSaving(false);
    }
  };

  if (checking) return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center"><Loader2 className="h-7 w-7 animate-spin" /></div>;

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-cover bg-center p-4" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=2069&q=80')" }}>
      <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-[3px]" />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-orange-500 shadow-lg"><Newspaper className="h-8 w-8 text-white" /></div>
          <h1 className="text-3xl font-bold tracking-tight text-white">APNO RAJASTHAN</h1>
          <p className="mt-2 text-sm font-medium text-slate-300">First-time Admin Setup · केवल एक बार</p>
        </div>
        <div className="rounded-2xl border border-white/20 bg-white/10 p-8 shadow-2xl backdrop-blur-xl">
          <p className="mb-6 text-sm text-slate-200">Apna primary administrator account banaiye. Iske baad yeh form dobara available nahi hoga.</p>
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2"><Label htmlFor="setup-name" className="text-white">Name</Label><div className="relative"><UserIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" /><Input id="setup-name" value={name} onChange={(event) => setName(event.target.value)} className="h-12 border-white/20 bg-black/30 pl-10 text-white" autoComplete="name" /></div></div>
            <div className="space-y-2"><Label htmlFor="setup-email" className="text-white">Email address</Label><Input id="setup-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 border-white/20 bg-black/30 text-white" autoComplete="email" /></div>
            <div className="space-y-2"><Label htmlFor="setup-password" className="text-white">Password</Label><div className="relative"><Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" /><Input id="setup-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 border-white/20 bg-black/30 pl-10 text-white" autoComplete="new-password" placeholder="Minimum 12 characters" /></div></div>
            <Button type="submit" disabled={saving} className="h-12 w-full text-base font-bold gradient-primary">{saving && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}{saving ? "Creating account..." : "Create Admin Account"}</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
