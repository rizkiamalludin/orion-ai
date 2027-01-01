import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ORION AI — Personal AI Chatbot",
  description: "Chatbot AI pribadi untuk belajar, berpikir, dan mengembangkan ide.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}