"use client";

import { animate, motion, useInView } from "framer-motion";
import { ArrowRight, Package } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Component, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { LocationInput } from "@/components/LocationInput";

const DeliveryScene = dynamic(() => import("@/components/scene/DeliveryScene"), { ssr: false });

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid h-full place-items-center p-8 text-center text-sm text-muted">
        The 3D delivery scene needs WebGL, which isn’t available in this browser. Everything else works as normal.
      </div>
    );
  }
}

function CountUp({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, to, { duration: 1.8, ease: "easeOut", onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [inView, to]);
  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}

function SearchForm() {
  const router = useRouter();
  const [pickup, setPickup] = useState("");
  const [delivery, setDelivery] = useState("");
  const [errors, setErrors] = useState<{ pickup?: string; delivery?: string }>({});
  const [busy, setBusy] = useState(false);

  const check = (v: string, label: string) =>
    !v.trim() ? `Enter a ${label} location.` : v.trim().length < 3 ? `The ${label} location is too short.` : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next = { pickup: check(pickup, "pickup"), delivery: check(delivery, "delivery") };
    setErrors(next);
    if (next.pickup || next.delivery) return;
    setBusy(true);
    router.push(`/send?${new URLSearchParams({ pickup: pickup.trim(), delivery: delivery.trim() })}`);
  };

  const input = "w-full min-w-0 bg-transparent py-3 text-sm outline-none placeholder:text-[#9b9698]";

  return (
    <form onSubmit={submit} noValidate className="w-full max-w-[490px]">
      <div className="flex flex-col gap-1 rounded-[28px] bg-white p-2.5 shadow-pill sm:flex-row sm:items-center sm:rounded-full">
        <div className="flex min-w-0 flex-1 items-center gap-3 pl-4">
          <Package className="h-6 w-6 shrink-0 fill-swift/20 text-swift" />
          <LocationInput
            value={pickup}
            onValue={(v) => {
              setPickup(v);
              setErrors((x) => ({ ...x, pickup: undefined }));
            }}
            className={input}
            placeholder="Enter pickup location"
            aria-label="Pickup location"
            aria-invalid={!!errors.pickup}
          />
        </div>
        <div className="mx-4 h-px bg-black/10 sm:mx-1 sm:h-8 sm:w-px" />
        <div className="flex min-w-0 flex-1 items-center gap-2 pl-4 sm:pl-2">
          <LocationInput
            value={delivery}
            onValue={(v) => {
              setDelivery(v);
              setErrors((x) => ({ ...x, delivery: undefined }));
            }}
            className={input}
            placeholder="Enter delivery location"
            aria-label="Delivery location"
            aria-invalid={!!errors.delivery}
          />
          <button disabled={busy} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-swift text-white transition hover:scale-105 hover:bg-swift-dark" aria-label="Continue to booking">
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <p role="alert" className="mt-2 min-h-5 px-4 text-sm font-medium text-red-600">
        {[errors.pickup, errors.delivery].filter(Boolean).join(" ")}
      </p>
    </form>
  );
}

const STATS = [
  { to: 1, suffix: "M+", label: "Packages Delivered" },
  { to: 99, suffix: "%", label: "On-Time Delivery" },
  { to: 24, suffix: "/7", label: "Customer Support" },
];

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] as const },
});

function Foliage({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 200 200" className={`pointer-events-none absolute blur-[7px] ${className}`} aria-hidden>
      {Array.from({ length: 46 }, (_, i) => {
        const x = 30 + ((i * 47) % 140);
        const y = 25 + ((i * 83) % 150);
        return <ellipse key={i} cx={x} cy={y} rx={17} ry={8} fill={["#61783a", "#869c4c", "#4b622e"][i % 3]} transform={`rotate(${(i * 57) % 180} ${x} ${y})`} />;
      })}
    </svg>
  );
}

export function Hero() {
  return (
    <section className="hero-bg relative overflow-hidden lg:h-[max(860px,100svh)] lg:max-h-[1040px]">
      <Foliage className="-bottom-32 -left-36 hidden h-72 w-72 opacity-70 md:block" />
      <Foliage className="-right-28 top-6 hidden h-64 w-64 opacity-60 xl:block" />
      <div className="relative z-10 mx-auto flex h-full max-w-[1200px] flex-col justify-center px-5 pt-32 sm:px-8 lg:pointer-events-none lg:pl-[84px] lg:pt-24">
        <div className="max-w-[500px] lg:pointer-events-auto">
          <motion.p {...rise(0.1)} className="eyebrow">Delivering a brighter tomorrow</motion.p>
          <motion.h1 {...rise(0.2)} className="mt-6 text-[clamp(3.4rem,7.4vw,5.6rem)] font-extrabold leading-[0.93] tracking-[-0.045em]">
            Send
            <br />
            Anything.
            <br />
            <span className="text-swift">Anywhere.</span>
          </motion.h1>
          <motion.p {...rise(0.3)} className="mt-6 max-w-[330px] text-[17px] leading-[1.55] text-[#4d494a]">
            Fast, reliable, and affordable delivery for individuals and businesses. From your doorstep to anywhere in the country.
          </motion.p>
          <motion.div {...rise(0.4)} className="mt-9">
            <SearchForm />
          </motion.div>
          <motion.dl {...rise(0.5)} className="mt-6 flex divide-x divide-black/15 lg:mt-9">
            {STATS.map((s) => (
              <div key={s.label} className="flex flex-col-reverse px-4 first:pl-0 sm:px-7">
                <dt className="mt-0.5 text-[12px] text-[#4d494a] sm:text-[13px]">{s.label}</dt>
                <dd className="text-2xl font-extrabold tracking-tight sm:text-[27px]">
                  <CountUp to={s.to} suffix={s.suffix} />
                </dd>
              </div>
            ))}
          </motion.dl>
        </div>
      </div>
      <div
        className="relative h-[420px] sm:h-[560px] lg:absolute lg:inset-0 lg:h-auto"
        role="img"
        aria-label="Animated Swift sorting hub: parcels ride a conveyor through the sorting machine while a Swift delivery van drives past"
      >
        <SceneBoundary>
          <DeliveryScene />
        </SceneBoundary>
      </div>
    </section>
  );
}
