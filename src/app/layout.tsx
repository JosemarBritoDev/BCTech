import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";

import { SITE } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Sistemas de gestão prontos e sob medida da BritosCode.Tech para a rotina da sua empresa. Conheça o Atos Office, MatCom, BritosCode Health, BCModas e MyCondo, com implantação acompanhada e suporte próximo.";

const themeInitScript = `(function(){try{var t=localStorage.getItem("bctech-theme");if(t==="dark"){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "BCTech | Sistemas de gestão prontos e sob medida",
    template: "%s | BCTech",
  },
  description,
  applicationName: SITE.name,
  authors: [{ name: SITE.company, url: SITE.url }],
  creator: SITE.founder,
  publisher: SITE.company,
  keywords: [
    "BCTech",
    "BritosCode.Tech",
    "sistema de gestão",
    "sistema sob medida",
    "desenvolvimento de sistemas personalizados",
    "sistema para igreja",
    "Atos Office",
    "sistema para loja de materiais de construção",
    "MatCom",
    "sistema para clínica",
    "BritosCode Health",
    "sistema para loja de moda",
    "BCModas",
    "sistema para condomínios",
    "MyCondo",
    "software de gestão",
  ],
  category: "business software",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    siteName: SITE.name,
    title: "BCTech | Sistemas de gestão prontos e sob medida",
    description,
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "BCTech — sistemas de gestão prontos e sob medida.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BCTech | Sistemas de gestão prontos e sob medida",
    description,
    images: ["/og.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        {children}
      </body>
    </html>
  );
}
