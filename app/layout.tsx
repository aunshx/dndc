import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DNDC .dnd Generator & Sweep Builder",
  description:
    "Generate DNDC v9.5 .dnd input files and parameter sweeps entirely in the browser.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
