"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Alert, Container, Field, PageHeader, Protected, Spinner } from "@/components/ui";
import { useAuth, type SessionUser } from "@/context/AuthContext";
import { api, RequestError } from "@/services/api";

type State = { busy?: boolean; ok?: string; error?: string; fields?: Record<string, string> };

function useSave() {
  const { setUser } = useAuth();
  const [state, setState] = useState<State>({});
  const save = async (body: object, message: string) => {
    setState({ busy: true });
    try {
      const res = await api<{ user: SessionUser }>("/api/auth/me", { method: "PATCH", body });
      setUser(res.user);
      setState({ ok: message });
      return true;
    } catch (e) {
      const r = e as RequestError;
      setState({ error: r.message, fields: r.fields });
      return false;
    }
  };
  return { state, save, setState };
}

function ProfileForm({ user }: { user: SessionUser }) {
  const { state, save } = useSave();
  const [form, setForm] = useState({ name: user.name, phone: user.phone, address: user.address, company: user.company, emailUpdates: user.emailUpdates });
  const bind = (k: "name" | "phone" | "address" | "company") => ({
    name: k,
    value: form[k],
    error: state.fields?.[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }),
  });
  return (
    <form
      noValidate
      className="card space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save(form, "Profile saved.");
      }}
    >
      <h2 className="text-lg font-bold">Profile</h2>
      <Field label="Email (sign-in)" name="email" value={user.email} disabled readOnly />
      <Field label="Full name" {...bind("name")} />
      <Field label="Phone (pre-fills bookings)" type="tel" {...bind("phone")} />
      <Field label="Default pickup address" placeholder="Street, City" {...bind("address")} />
      <Field label="Company (optional)" {...bind("company")} />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-swift" checked={form.emailUpdates} onChange={(e) => setForm({ ...form, emailUpdates: e.target.checked })} />
        Email me about shipments (preference saved; email delivery is not configured yet)
      </label>
      {state.ok && <Alert kind="success">{state.ok}</Alert>}
      {state.error && <Alert>{state.error}</Alert>}
      <button className="btn-orange" disabled={state.busy}>{state.busy && <Spinner />} Save profile</button>
    </form>
  );
}

function PasswordForm() {
  const { state, save, setState } = useSave();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const bind = (k: keyof typeof form) => ({
    name: k,
    type: "password",
    value: form[k],
    error: state.fields?.[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }),
  });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const fields: Record<string, string> = {};
    if (!form.currentPassword) fields.currentPassword = "Enter your current password";
    if (form.newPassword.length < 8) fields.newPassword = "Use at least 8 characters";
    if (form.newPassword !== form.confirm) fields.confirm = "Passwords don't match";
    if (Object.keys(fields).length) return setState({ fields });
    if (await save({ currentPassword: form.currentPassword, newPassword: form.newPassword }, "Password updated.")) {
      setForm({ currentPassword: "", newPassword: "", confirm: "" });
    }
  };
  return (
    <form noValidate onSubmit={submit} className="card space-y-4">
      <h2 className="text-lg font-bold">Change password</h2>
      <Field label="Current password" autoComplete="current-password" {...bind("currentPassword")} />
      <Field label="New password" autoComplete="new-password" {...bind("newPassword")} />
      <Field label="Confirm new password" autoComplete="new-password" {...bind("confirm")} />
      {state.ok && <Alert kind="success">{state.ok}</Alert>}
      {state.error && <Alert>{state.error}</Alert>}
      <button className="btn-dark" disabled={state.busy}>{state.busy && <Spinner />} Update password</button>
    </form>
  );
}

function Settings() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <>
      <Link href="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
      <PageHeader eyebrow="Account" title="Profile settings" />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ProfileForm user={user} />
        <PasswordForm />
      </div>
    </>
  );
}

export default function SettingsPage() {
  return (
    <Container>
      <Protected>
        <Settings />
      </Protected>
    </Container>
  );
}
