"use client";

import { ArrowRight, Clock, Link2, Mail, MessageSquare, Share2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Logo, Spinner } from "@/components/ui";
import { SERVICES } from "@/lib/constants";
import { api } from "@/services/api";

const QUICK = [
  ["Send a package", "/send"],
  ["Track shipment", "/track"],
  ["Pricing", "/pricing"],
  ["Business", "/business"],
  ["Support", "/support"],
  ["My dashboard", "/dashboard"],
] as const;

function Social() {
  const [copied, setCopied] = useState(false);
  const share = (base: string) => window.open(base + encodeURIComponent(window.location.origin), "_blank", "noopener,noreferrer");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", window.location.origin);
    }
  };
  const cls = "grid h-10 w-10 place-items-center rounded-full bg-white/10 text-sm font-bold transition hover:-translate-y-0.5 hover:bg-swift";
  return (
    <div className="mt-6">
      <p className="mb-2 text-xs text-white/50">{copied ? "Link copied ✓" : "Share Swift"}</p>
      <div className="flex gap-2">
        <button className={cls} onClick={() => share("https://twitter.com/intent/tweet?url=")} aria-label="Share on X">𝕏</button>
        <button className={cls} onClick={() => share("https://www.linkedin.com/sharing/share-offsite/?url=")} aria-label="Share on LinkedIn">in</button>
        <button className={cls} onClick={() => share("https://www.facebook.com/sharer/sharer.php?u=")} aria-label="Share on Facebook">f</button>
        <button className={cls} onClick={() => share("https://wa.me/?text=")} aria-label="Share on WhatsApp"><Share2 className="h-4 w-4" /></button>
        <button className={cls} onClick={copy} aria-label="Copy site link"><Link2 className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export function Footer() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ busy?: boolean; ok?: string; error?: string }>({});
  const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE;

  const subscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setState({ error: "Enter a valid email address." });
    setState({ busy: true });
    try {
      const res = await api<{ message: string }>("/api/newsletter", { method: "POST", body: { email } });
      setEmail("");
      setState({ ok: res.message });
    } catch (err) {
      setState({ error: (err as Error).message });
    }
  };

  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.3fr_1fr_1fr_1.4fr]">
        <div>
          <Logo className="text-4xl" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">Delivering a brighter tomorrow. Send anything, anywhere.</p>
          <Social />
        </div>
        <div>
          <h3 className="mb-4 text-sm font-bold">Quick Links</h3>
          <ul className="space-y-2.5 text-sm text-white/60">
            {QUICK.map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="hover:text-swift">{label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-bold">Our Services</h3>
          <ul className="space-y-2.5 text-sm text-white/60">
            {SERVICES.map((s) => (
              <li key={s.id}>
                <Link href={`/services/${s.slug}`} className="hover:text-swift">{s.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-bold">Contact</h3>
          <ul className="space-y-2.5 text-sm text-white/60">
            <li>
              <Link href="/support" className="flex items-center gap-2 hover:text-swift">
                <MessageSquare className="h-4 w-4 text-swift" /> Send us a message
              </Link>
            </li>
            {supportEmail && (
              <li>
                <a href={`mailto:${supportEmail}`} className="flex items-center gap-2 hover:text-swift">
                  <Mail className="h-4 w-4 text-swift" /> {supportEmail}
                </a>
              </li>
            )}
            {supportPhone && (
              <li>
                <a href={`tel:${supportPhone}`} className="hover:text-swift">{supportPhone}</a>
              </li>
            )}
            <li className="flex items-center gap-2"><Clock className="h-4 w-4 text-swift" /> Support requests accepted 24/7</li>
          </ul>
          <form onSubmit={subscribe} noValidate className="mt-6">
            <label htmlFor="newsletter" className="text-sm font-bold">Newsletter</label>
            <div className="mt-2 flex rounded-full bg-white/10 p-1">
              <input
                id="newsletter"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-white/40"
              />
              <button disabled={state.busy} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-swift" aria-label="Subscribe">
                {state.busy ? <Spinner /> : <ArrowRight className="h-4 w-4" />}
              </button>
            </div>
            <p role="status" className={`mt-2 min-h-4 text-xs ${state.error ? "text-red-400" : "text-emerald-400"}`}>{state.error || state.ok}</p>
          </form>
        </div>
      </div>
      <div className="border-t border-white/10 py-6 text-center text-xs text-white/40">© {new Date().getFullYear()} Swift Delivery. All rights reserved.</div>
    </footer>
  );
}
