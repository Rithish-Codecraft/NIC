import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { AuthProvider } from "@/components/AuthProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "NIC Nexus | Innovation Center OS",
  description: "Next Gen Innovation Center Management System",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo.svg",
    apple: "/logo.svg",
  },
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("dark", "font-sans")}>
      <body className={`${inter.variable} relative bg-black text-white min-h-[100dvh] overflow-x-hidden`}>
        {/* Ambient Glassmorphism Background Orbs */}
        <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none w-full h-full">
          <div className="orb-primary w-[40vw] h-[40vw] rounded-full top-[-10%] left-[-10%]"></div>
          <div className="orb-secondary w-[50vw] h-[50vw] rounded-full bottom-[-20%] right-[-10%]"></div>
          <div className="orb-emerald w-[30vw] h-[30vw] rounded-full top-[30%] left-[40%]"></div>
        </div>

        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
