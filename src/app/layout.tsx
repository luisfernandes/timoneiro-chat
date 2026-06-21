import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Timoneiro Chat — White-label chat from any URL",
  description:
    "Paste a customer's site URL and instantly generate a branded chat interface — colors, fonts, logo, and voice extracted automatically.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
