"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, LayoutDashboard, LogOut, Menu, Settings, Shield, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";

const LINKS = [
  { href: "/#send", label: "Send" },
  { href: "/track", label: "Track" },
  { href: "/business", label: "Business" },
  { href: "/pricing", label: "Pricing" },
  { href: "/support", label: "Support" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [pathname]);

  const signOut = async () => {
    setOpen(false);
    setMenu(false);
    await logout();
    router.push("/");
  };

  const goSend = (e: React.MouseEvent) => {
    setOpen(false);
    if (pathname === "/") {
      e.preventDefault();
      document.getElementById("send")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const account = user && [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/dashboard/settings", label: "Profile settings", icon: Settings },
    ...(user.role === "admin" ? [{ href: "/admin", label: "Admin", icon: Shield }] : []),
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-8 sm:pt-8">
      <motion.nav
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative mx-auto flex h-[68px] max-w-[1064px] items-center justify-between rounded-full bg-white/95 pl-7 pr-3 shadow-pill backdrop-blur sm:h-[76px] sm:pl-9 sm:pr-4"
        aria-label="Main"
      >
        <Link href="/" aria-label="Swift home" onClick={() => window.scrollTo({ top: 0 })}>
          <Logo className="text-[34px] sm:text-[38px]" />
        </Link>

        <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={l.href === "/#send" ? goSend : undefined}
              className={`rounded-full px-4 py-2 text-[15px] font-medium transition hover:bg-mist hover:text-swift ${pathname === l.href ? "text-swift" : ""}`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <div className="relative hidden sm:block">
              <button className="btn-light !px-3 !py-2.5" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-label="Account menu">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-swift text-xs font-bold text-white">{user.name.charAt(0).toUpperCase()}</span>
                <span className="max-w-24 truncate pr-1">{user.name.split(" ")[0]}</span>
              </button>
              <AnimatePresence>
                {menu && account && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute right-0 top-14 w-52 rounded-3xl bg-white p-2 shadow-pill"
                  >
                    {account.map((a) => (
                      <Link key={a.href} href={a.href} onClick={() => setMenu(false)} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium hover:bg-mist">
                        <a.icon className="h-4 w-4 text-swift" /> {a.label}
                      </Link>
                    ))}
                    <button onClick={signOut} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium hover:bg-mist">
                      <LogOut className="h-4 w-4 text-swift" /> Log out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link href="/login" className="btn-light hidden !px-7 !py-3 sm:inline-flex">
              Log in
            </Link>
          )}
          <Link href="/send" className="btn-dark !px-4 !py-3 sm:!px-7">
            Ship Now <ArrowRight className="h-4 w-4 text-swift" />
          </Link>
          <button className="grid h-11 w-11 place-items-center rounded-full bg-mist lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Toggle menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </motion.nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mx-auto mt-2 flex max-h-[75vh] max-w-[1064px] flex-col overflow-auto rounded-3xl bg-white p-3 shadow-pill lg:hidden"
          >
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={l.href === "/#send" ? goSend : () => setOpen(false)} className="rounded-2xl px-4 py-3 font-medium hover:bg-mist">
                {l.label}
              </Link>
            ))}
            <div className="my-2 h-px bg-black/5" />
            {account ? (
              <>
                {account.map((a) => (
                  <Link key={a.href} href={a.href} onClick={() => setOpen(false)} className="rounded-2xl px-4 py-3 font-medium hover:bg-mist">
                    {a.label}
                  </Link>
                ))}
                <button onClick={signOut} className="rounded-2xl px-4 py-3 text-left font-medium hover:bg-mist">
                  Log out
                </button>
              </>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)} className="rounded-2xl px-4 py-3 font-medium hover:bg-mist">
                Log in
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
