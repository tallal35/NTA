import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NetScope | Network Traffic Analyzer",
  description: "Analyze network traffic CSV and JSON exports in your browser."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
