"use client";

import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useAuth } from "@/context/AuthContext";
import { STATUS_LABELS, type ShipmentStatus } from "@/lib/constants";

export function Logo({ className = "text-3xl" }: { className?: string }) {
  return (
    <span className={`font-extrabold leading-none tracking-[-0.05em] ${className}`}>
      swift<span className="ml-[0.06em] inline-block h-[0.2em] w-[0.2em] rounded-full bg-swift" />
    </span>
  );
}

type FieldBase = { label: string; error?: string; name: string };

function Wrapper({ label, error, name, children }: FieldBase & { children: ReactNode }) {
  return (
    <label className="block" htmlFor={name}>
      <span className="mb-1.5 block text-xs font-semibold text-ink/70">{label}</span>
      {children}
      {error && (
        <span id={`${name}-error`} className="mt-1 block text-xs font-medium text-red-600" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}

const aria = (name: string, error?: string) => ({
  id: name,
  name,
  "aria-invalid": !!error,
  "aria-describedby": error ? `${name}-error` : undefined,
});

export function Field({ label, error, name, ...props }: FieldBase & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Wrapper label={label} error={error} name={name}>
      <input className="input" {...props} {...aria(name, error)} />
    </Wrapper>
  );
}

export function Select({ label, error, name, children, ...props }: FieldBase & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Wrapper label={label} error={error} name={name}>
      <select className="input" {...props} {...aria(name, error)}>
        {children}
      </select>
    </Wrapper>
  );
}

export function TextArea({ label, error, name, ...props }: FieldBase & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Wrapper label={label} error={error} name={name}>
      <textarea className="input min-h-28 resize-y" {...props} {...aria(name, error)} />
    </Wrapper>
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success"; children: ReactNode }) {
  const ok = kind === "success";
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={ok ? "status" : "alert"}
      className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm ${ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export const Spinner = ({ className = "h-4 w-4" }: { className?: string }) => (
  <Loader2 className={`animate-spin ${className}`} aria-label="Loading" />
);

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
      <Spinner className="h-5 w-5 text-swift" /> {label}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/10 px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      <div className="mt-1 text-sm text-muted">{children}</div>
    </div>
  );
}

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  const tone =
    status === "delivered"
      ? "bg-emerald-50 text-emerald-700"
      : status === "cancelled"
        ? "bg-mist text-muted"
        : status === "created" || status === "pickup_scheduled"
          ? "bg-amber-50 text-amber-800"
          : "bg-swift/10 text-swift-dark";
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{STATUS_LABELS[status]}</span>;
}

export function PageHeader({ eyebrow, title, children, action }: { eyebrow: string; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="animate-rise mb-10 flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-2xl">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.035em] sm:text-5xl">{title}</h1>
        {children && <p className="mt-4 text-base leading-relaxed text-muted">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export const Container = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`mx-auto w-full max-w-6xl px-5 pb-24 pt-32 sm:px-8 ${className}`}>{children}</div>
);

/** Client-side guard. The APIs enforce authorization independently. */
export function Protected({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) return <Loading label="Checking your session…" />;
  if (admin && user.role !== "admin") {
    return (
      <div className="card mx-auto max-w-lg text-center">
        <h1 className="text-2xl font-bold">Administrators only</h1>
        <p className="mt-2 text-sm text-muted">Your account doesn’t have access to this area.</p>
        <Link href="/dashboard" className="btn-orange mt-6">
          Go to my dashboard
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}
