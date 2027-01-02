import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "./globals.css";
import "./account.css";

export const metadata: Metadata = {
  title: "GarageX — Your Car. Your Vision. Your Garage.",
  description:
    "Preview GarageX, a digital garage for vehicle customization, factory specifications and maintenance history.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
