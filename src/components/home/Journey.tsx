"use client";

import { gsap } from "gsap";
import { Home, Package, Truck, UserRound, Warehouse } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SectionTitle } from "./Sections";

const STOPS = [
  { icon: UserRound, title: "Sender", text: "You book a pickup and hand over the parcel." },
  { icon: Warehouse, title: "Sorting center", text: "It's scanned and routed toward its destination." },
  { icon: Truck, title: "Delivery van", text: "A courier loads it for the final leg." },
  { icon: Home, title: "Customer", text: "It arrives at the door and tracking completes." },
];

/** A GSAP timeline that carries a parcel along the route; each stop lights up on arrival. */
export function Journey() {
  const root = useRef<HTMLDivElement>(null);
  const parcel = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6, paused: true });
    STOPS.forEach((_, i) => {
      const pct = `${12.5 + i * 25}%`;
      tl.addLabel(`stop${i}`);
      if (i === 0) tl.set(parcel.current, { left: pct, opacity: 0, scale: 0.4 }).set(line.current, { scaleX: 0 }).to(parcel.current, { opacity: 1, scale: 1, duration: 0.4 });
      else
        tl.to(parcel.current, { left: pct, duration: 1.4, ease: "power2.inOut" })
          .to(line.current, { scaleX: i / 3, duration: 1.4, ease: "power2.inOut" }, "<")
          .to(parcel.current, { y: -18, rotate: 8, duration: 0.7, yoyo: true, repeat: 1 }, "<");
      tl.call(() => setActive(i)).to({}, { duration: 0.9 });
    });
    timeline.current = tl;
    const observer = new IntersectionObserver(([e]) => (e.isIntersecting ? tl.play() : tl.pause()), { threshold: 0.3 });
    if (root.current) observer.observe(root.current);
    return () => {
      observer.disconnect();
      tl.kill();
    };
  }, []);

  const jump = (i: number) => {
    setActive(i);
    timeline.current?.seek(i === 0 ? 0.4 : `stop${i}+=1.4`).play();
  };

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <SectionTitle eyebrow="Delivery process" title="Follow a package's journey.">
          Select any stop to jump to it.
        </SectionTitle>
        <div ref={root} className="relative rounded-[32px] bg-cream px-2 pb-8 pt-24 sm:px-6">
          <div className="absolute inset-x-2 top-[124px] sm:inset-x-6">
            <div className="absolute left-[12.5%] right-[12.5%] h-1.5 rounded-full bg-black/5">
              <div ref={line} className="h-full origin-left scale-x-0 rounded-full bg-swift" />
            </div>
            <div ref={parcel} className="absolute left-[12.5%] -top-[86px] z-10 -ml-6 grid h-12 w-12 place-items-center rounded-2xl bg-[#c8975f] text-white shadow-lg">
              <Package className="h-6 w-6" />
            </div>
          </div>
          <div className="grid grid-cols-4">
            {STOPS.map((s, i) => (
              <button key={s.title} onClick={() => jump(i)} className="group flex flex-col items-center px-1 text-center" aria-pressed={active === i}>
                <span className={`relative z-[1] grid h-16 w-16 place-items-center rounded-3xl shadow-soft transition duration-300 group-hover:scale-105 ${active === i ? "scale-110 bg-swift text-white" : "bg-white text-ink"}`}>
                  <s.icon className="h-7 w-7" />
                </span>
                <span className="mt-4 text-xs font-bold sm:text-base">{s.title}</span>
                <span className="mt-1 hidden max-w-44 text-sm text-muted md:block">{s.text}</span>
              </button>
            ))}
          </div>
          <p className="mt-4 px-4 text-center text-sm text-muted md:hidden">{STOPS[active].text}</p>
        </div>
      </div>
    </section>
  );
}
