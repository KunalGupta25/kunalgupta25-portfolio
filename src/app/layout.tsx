import type { Metadata } from "next";
import { IBM_Plex_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-plex-sans",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kunal Gupta — AI & Full-Stack Developer | kunalgupta25.me",
  description:
    "I build websites, AI applications, and automations for businesses and teams — turning ideas into working software that saves real hours every week.",
  keywords: [
    "Kunal Gupta",
    "AI Developer",
    "Full-Stack Developer",
    "Web Development",
    "AI Automation",
    "Next.js",
    "Portfolio",
  ],
  authors: [{ name: "Kunal Gupta" }],
  openGraph: {
    title: "Kunal Gupta — AI & Full-Stack Developer",
    description:
      "I turn ideas into working software — websites, AI products, and automations that save real hours every week.",
    siteName: "kunalgupta25.me",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${plexSans.variable} ${playfair.variable} antialiased bg-background text-foreground`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
