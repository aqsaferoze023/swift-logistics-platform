import "@fontsource-variable/inter-tight";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { Footer } from "@/layouts/Footer";
import { Navbar } from "@/layouts/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Swift — Send Anything. Anywhere.", template: "%s · Swift" },
  description: "Fast, reliable and affordable delivery for individuals and businesses. Book, price and track shipments with Swift.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <AuthProvider>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
