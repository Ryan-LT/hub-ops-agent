import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hub Ops Agent",
  description: "Ask a hub operations question and watch every step the agent takes to answer it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
