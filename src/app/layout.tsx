import type { Metadata, Viewport } from "next";
import "./site.css";

export const metadata: Metadata = {
  title: "Hookbench",
  description: "Type a topic. Get the short videos that beat their creator's usual reach, and six planned videos of your own.",
  icons: "/icon.svg",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="/base.css" /></head>
      <body>{children}</body>
    </html>
  );
}
