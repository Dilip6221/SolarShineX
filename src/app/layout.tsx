import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SolarShineX - Premium Solar Panel Cleaning & Maintenance",
  description:
    "Maximize your solar power output by up to 30%. Professional robotic cleaning, demineralized soft water washing, thermal hotspot drone inspection, and trusted AMC contracts.",
  keywords: [
    "solar cleaning",
    "solar panel maintenance",
    "solar AMC",
    "solar robotic cleaning",
    "solar panel washing",
    "solar plant maintenance",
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
        {children}
      </body>
    </html>
  );
}
