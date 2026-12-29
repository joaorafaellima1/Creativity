import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { Analytics } from "@/components/analytics/Analytics";
import { VisitCounter } from "@/components/analytics/VisitCounter";
import { CookieConsent } from "@/components/layout/CookieConsent";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { company } from "@/config/company";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const viewport: Viewport = {
  colorScheme: "only light",
};

export const metadata: Metadata = {
  metadataBase: new URL(company.siteUrl),
  title: { default: "Tecnologia, dados e IA para empresas | Creativity", template: "%s | Creativity" },
  description: "Da infraestrutura à inteligência: cloud, segurança, dados, BI, IA, software e suporte conectados para transformar operação em resultado.",
  applicationName: company.brandName,
  authors: [{ name: company.brandName }],
  creator: company.brandName,
  publisher: company.brandName,
  icons: { icon: "/favicon.ico", apple: "/brand/apple-icon.png" },
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false },
  verification: { google: company.googleSiteVerification },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a className="skip-link site-button" href="#conteudo-principal">Ir para o conteúdo</a>
        <Header />
        <main className="flex-1" id="conteudo-principal" tabIndex={-1}>{children}</main>
        <Footer />
        <WhatsAppButton />
        <CookieConsent />
        <Analytics />
        <VisitCounter />
      </body>
    </html>
  );
}
