"use client";

import { ArrowRight, Eye, EyeOff, PackageCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Field, Spinner } from "@/components/ui";
import { useAuth, type SessionUser } from "@/context/AuthContext";
import { api, RequestError } from "@/services/api";

/** Only allow same-site relative redirects. */
const safeNext = (v: string | null) => (v && /^\/(?![/\\])/.test(v) ? v : null);

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const register = mode === "register";
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { user, setUser, logout } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);

  const bind = (key: keyof typeof form) => ({
    name: key,
    value: form[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      setErrors((x) => ({ ...x, [key]: "" }));
    },
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) found.email = "Enter a valid email address";
    if (!form.password) found.password = "Enter your password";
    if (register) {
      if (form.name.trim().length < 2) found.name = "Enter your name";
      if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) found.password = "8+ characters with a letter and a number";
      if (form.confirm !== form.password) found.confirm = "Passwords don't match";
    }
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const res = await api<{ user: SessionUser }>(`/api/auth/${mode}`, {
        method: "POST",
        body: { name: form.name, email: form.email, password: form.password },
      });
      setDone(true);
      setUser(res.user);
      router.push(next ?? (res.user.role === "admin" ? "/admin" : "/dashboard"));
    } catch (err) {
      const r = err as RequestError;
      setErrors(r.fields);
      setError(r.message);
      setBusy(false);
    }
  };

  const suffix = next ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-swift text-white shadow-lg shadow-swift/30"><PackageCheck className="h-7 w-7" /></span>
        <h1 className="mt-5 text-4xl font-extrabold tracking-[-0.035em]">{register ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-muted">{register ? "Book, track and manage every shipment." : "Log in to manage your shipments."}</p>
      </div>
      {user && !busy && !done ? (
        <div className="card text-center">
          <p>You’re signed in as <strong>{user.email}</strong>.</p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href={next ?? "/dashboard"} className="btn-orange">Continue</Link>
            <button className="btn-light" onClick={logout}>Log out</button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="card space-y-4">
          {register && <Field label="Full name" autoComplete="name" {...bind("name")} />}
          <Field label="Email" type="email" autoComplete="email" {...bind("email")} />
          <Field label="Password" type={show ? "text" : "password"} autoComplete={register ? "new-password" : "current-password"} {...bind("password")} />
          {register && <Field label="Confirm password" type={show ? "text" : "password"} autoComplete="new-password" {...bind("confirm")} />}
          <button type="button" onClick={() => setShow((s) => !s)} className="flex items-center gap-2 text-xs font-semibold text-muted">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {show ? "Hide" : "Show"} password
          </button>
          {error && <Alert>{error}</Alert>}
          {done && <Alert kind="success">Signed in. Taking you there…</Alert>}
          <button className="btn-orange w-full !py-4" disabled={busy}>
            {busy && <Spinner />} {register ? "Create account" : "Log in"} <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-center text-sm text-muted">
            {register ? "Already have an account? " : "New to Swift? "}
            <Link href={`${register ? "/login" : "/register"}${suffix}`} className="font-bold text-swift hover:underline">
              {register ? "Log in" : "Create an account"}
            </Link>
          </p>
          {!register && (
            <p className="text-center text-xs">
              <Link href="/support" className="text-muted hover:underline">Trouble signing in? Contact support</Link>
            </p>
          )}
        </form>
      )}
    </div>
  );
}
