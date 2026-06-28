import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "PHPlaybook — Learn to launch on Product Hunt",
  description: "AI-powered guide for Product Hunt newcomers, grounded in real PH community discussions.",
  openGraph: {
    title: "PHPlaybook",
    description: "Ask anything about launching on Product Hunt",
    siteName: "PHPlaybook",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased" style={{ background: "#0f0f0f", color: "#f5f5f5" }}>
        {children}
      </body>
    </html>
  );
}
