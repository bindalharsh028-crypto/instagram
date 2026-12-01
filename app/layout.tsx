import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlowGram — Open-Source Instagram Automation Platform",
  description:
    "100% free and open-source ManyChat alternative for Instagram Comment-to-DM, Keyword DM, and Story Reply automation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
