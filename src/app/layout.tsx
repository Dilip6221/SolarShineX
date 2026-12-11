import type { Metadata, Viewport } from "next";
import PremiumPreloader from "@/components/PremiumPreloader";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "SolarShineX - Pure Water Solar Panel Cleaning & Annual AMC",
  description:
    "Maximize solar panel efficiency by up to 30% with <30 PPM demineralized pure soft water cleaning across residential, commercial, hospital, office, factory & industrial roofs + turnkey Solar AMC.",
  keywords: [
    "solar panel cleaning",
    "solar panel cleaning service Gujarat",
    "pure soft water solar wash",
    "commercial factory solar cleaning",
    "solar AMC",
    "residential solar panel cleaning",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Cinzel:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#08080A] text-zinc-100 font-sans antialiased selection:bg-amber-500 selection:text-black">
        <PremiumPreloader />
        {children}
      </body>
    </html>
  );
}
