import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Hyperliquid HTF iFVG Bias Dashboard",
  description:
    "Top 20 market caps tradables on Hyperliquid — confirmed iFVG bias by timeframe (W, D, H4, H1).",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Pile de polices système (aucun téléchargement réseau au build) — variables
  // consommées par tailwind.config.ts (font-sans / font-mono).
  return (
    <html lang="fr" className="dark">
      <body className="min-h-screen font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
