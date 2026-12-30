"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BadgeDollarSign,
  Briefcase,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Globe2,
  Headphones,
  PackageCheck,
  Radar,
  Rocket,
  ShieldCheck,
  Star,
  Truck,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { QuoteCalculator } from "@/components/QuoteCalculator";
import { SERVICES } from "@/lib/constants";

export const SERVICE_ICONS = { same_day: Zap, express: Rocket, standard: Truck, business: Briefcase, international: Globe2 };

export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

export function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <Reveal className="mb-10 max-w-2xl">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.035em] sm:text-[44px] sm:leading-[1.05]">{title}</h2>
      {children && <p className="mt-4 text-muted">{children}</p>}
    </Reveal>
  );
}

const section = "mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24";

export function ShippingSection() {
  return (
    <section id="send" className={section}>
      <SectionTitle eyebrow="Send a package" title="Price it in seconds. Book it in minutes.">
        Get a full price breakdown, then finish your booking.{" "}
        <Link href="/send" className="font-semibold text-swift hover:underline">Go straight to the booking form →</Link>
      </SectionTitle>
      <Reveal>
        <QuoteCalculator />
      </Reveal>
    </section>
  );
}

const STEPS = [
  { icon: ClipboardList, title: "Enter pickup and delivery details", text: "Tell us where it starts, where it goes and what's inside.", href: "/send", cta: "Start booking" },
  { icon: CalendarCheck, title: "Schedule your shipment", text: "Pick a delivery speed and the pickup date that suits you.", href: "/pricing", cta: "Compare speeds" },
  { icon: Radar, title: "Track your package", text: "Follow every stage with your unique tracking number.", href: "/track", cta: "Track now" },
  { icon: PackageCheck, title: "Receive your delivery", text: "Your parcel arrives at the door and the timeline is completed.", href: "/dashboard", cta: "View history" },
];

export function HowItWorks() {
  return (
    <section id="how" className="bg-white">
      <div className={section}>
        <SectionTitle eyebrow="How it works" title="Four steps from your door to theirs." />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Reveal delay={i * 0.1} className="h-full">
                <Link href={s.href} className="group flex h-full flex-col rounded-3xl bg-cream p-6 transition hover:-translate-y-1.5 hover:shadow-soft">
                  <div className="flex items-center justify-between">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-soft"><s.icon className="h-5 w-5 text-swift" /></span>
                    <span className="text-5xl font-extrabold text-black/[0.07]">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold leading-snug">{s.title}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted">{s.text}</p>
                  <span className="mt-5 flex items-center gap-1.5 text-sm font-semibold">
                    {s.cta} <ArrowRight className="h-4 w-4 text-swift transition group-hover:translate-x-1" />
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function ServicesSection() {
  return (
    <section id="services" className={section}>
      <SectionTitle eyebrow="Our services" title="A speed for every package." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
        {SERVICES.map((s, i) => {
          const Icon = SERVICE_ICONS[s.id];
          return (
            <Reveal key={s.id} delay={(i % 3) * 0.1} className={i < 3 ? "lg:col-span-2" : "lg:col-span-3"}>
              <article className="card group flex h-full flex-col transition duration-300 hover:-translate-y-2 hover:shadow-pill">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-swift/10 text-swift transition duration-300 group-hover:rotate-[-6deg] group-hover:bg-swift group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-xl font-bold">{s.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{s.description}</p>
                <Link href={`/services/${s.slug}`} className="btn-light mt-6 self-start" aria-label={`Learn more about ${s.name}`}>
                  Learn More <ArrowRight className="h-4 w-4 text-swift" />
                </Link>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

const REASONS = [
  { icon: Zap, title: "Fast Delivery", text: "Same-day within the city and priority next-day options." },
  { icon: BadgeDollarSign, title: "Affordable Pricing", text: "Every charge is itemised before you confirm." },
  { icon: Radar, title: "Real-Time Tracking", text: "Your timeline updates live as the status changes." },
  { icon: ShieldCheck, title: "Secure Handling", text: "Each parcel is logged at every stage of its journey." },
  { icon: Headphones, title: "24/7 Support", text: "Raise a request at any hour and follow the reply online." },
];

export function WhySwift() {
  return (
    <section className="bg-ink text-white">
      <div className={section}>
        <Reveal className="mb-10">
          <p className="eyebrow !text-white/50">Why choose Swift</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.035em] sm:text-[44px]">
            More than <span className="text-swift">delivery.</span>
          </h2>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {REASONS.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.08} className="h-full">
              <div className="h-full rounded-3xl bg-white/[0.06] p-6 transition hover:-translate-y-1 hover:bg-white/10">
                <r.icon className="h-7 w-7 text-swift" />
                <h3 className="mt-5 font-bold">{r.title}</h3>
                <p className="mt-2 text-sm text-white/60">{r.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const REVIEWS = [
  { name: "Amara O.", role: "Online shop owner", rating: 5, text: "Booking takes a couple of minutes and my customers love being able to follow their parcels." },
  { name: "Daniel K.", role: "Architect", rating: 5, text: "I sent drawings across town the same afternoon. The timeline told me exactly where they were." },
  { name: "Priya S.", role: "Student", rating: 4, text: "Clear price before paying anything. Sending a box home was far easier than I expected." },
  { name: "Marcus L.", role: "Workshop manager", rating: 5, text: "The business rate works for our heavy spare parts, and every booking stays in one history." },
  { name: "Elena R.", role: "Designer", rating: 4, text: "Fragile prints arrived in perfect shape. Support answered my question in the ticket thread." },
];

export function Testimonials() {
  const [start, setStart] = useState(0);
  const [paused, setPaused] = useState(false);
  const [perView, setPerView] = useState(3);

  useEffect(() => {
    const update = () => setPerView(window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setStart((s) => (s + 1) % REVIEWS.length), 5000);
    return () => clearInterval(t);
  }, [paused, start]);

  const move = (d: number) => setStart((s) => (s + d + REVIEWS.length) % REVIEWS.length);
  const shown = Array.from({ length: perView }, (_, i) => REVIEWS[(start + i) % REVIEWS.length]);
  const arrow = "grid h-12 w-12 place-items-center rounded-full bg-white shadow-soft transition hover:bg-swift hover:text-white";

  return (
    <section className={section} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionTitle eyebrow="Testimonials" title="Loved by senders.">
          Sample reviews for demonstration. Replace with verified customer feedback before launch.
        </SectionTitle>
        <div className="mb-10 flex gap-2">
          <button className={arrow} onClick={() => move(-1)} aria-label="Previous review"><ChevronLeft className="h-5 w-5" /></button>
          <button className={arrow} onClick={() => move(1)} aria-label="Next review"><ChevronRight className="h-5 w-5" /></button>
        </div>
      </div>
      <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(${perView}, minmax(0, 1fr))` }}>
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((r) => (
            <motion.figure
              layout
              key={r.name}
              initial={{ opacity: 0, x: 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60 }}
              transition={{ duration: 0.45 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => Math.abs(info.offset.x) > 60 && move(info.offset.x < 0 ? 1 : -1)}
              className="card flex min-h-60 cursor-grab flex-col"
            >
              <div className="flex gap-1" aria-label={`${r.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={`h-4 w-4 ${n <= r.rating ? "fill-swift text-swift" : "text-black/15"}`} />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 leading-relaxed">“{r.text}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-cream font-bold text-swift">{r.name[0]}</span>
                <span>
                  <span className="block text-sm font-bold">{r.name}</span>
                  <span className="block text-xs text-muted">{r.role}</span>
                </span>
              </figcaption>
            </motion.figure>
          ))}
        </AnimatePresence>
      </div>
      <div className="mt-6 flex justify-center gap-2">
        {REVIEWS.map((r, i) => (
          <button key={r.name} onClick={() => setStart(i)} aria-label={`Show review ${i + 1}`} className={`h-2 rounded-full transition-all ${i === start ? "w-8 bg-swift" : "w-2 bg-black/15"}`} />
        ))}
      </div>
    </section>
  );
}

export function CallToAction() {
  return (
    <section className="px-5 pb-24 sm:px-8">
      <Reveal>
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[40px] bg-swift px-6 py-16 text-center text-white sm:py-20">
          <div className="absolute -left-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
          <div className="absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-black/10" />
          <Clock className="relative mx-auto h-9 w-9" />
          <h2 className="relative mt-4 text-3xl font-extrabold tracking-[-0.035em] sm:text-5xl">Ready to Send Something?</h2>
          <p className="relative mx-auto mt-4 max-w-md text-white/85">Book a pickup now, or check where your parcel is.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/send" className="btn-dark !px-8 !py-4">Ship Now <ArrowRight className="h-4 w-4 text-swift" /></Link>
            <Link href="/track" className="btn !px-8 !py-4 bg-white text-ink">Track Package</Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
