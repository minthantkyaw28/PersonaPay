import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "PersonaPay — Agentic Identity Licensing Protocol",
  description:
    "Register your voice and identity as on-chain assets. AI agents must verify ownership and pay before use. Powered by Hedera TESTNET.",
  keywords: ["AI identity", "voice licensing", "Hedera", "Web3", "agentic economy"],
  openGraph: {
    title: "PersonaPay",
    description: "Identity becomes programmable in the agentic economy.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main>{children}</main>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#0d1526",
              color: "#f0f6ff",
              border: "1px solid rgba(99,130,246,0.2)",
              borderRadius: "10px",
              fontSize: "0.85rem",
            },
            success: {
              iconTheme: { primary: "#10b981", secondary: "#0d1526" },
            },
            error: {
              iconTheme: { primary: "#ef4444", secondary: "#0d1526" },
            },
          }}
        />
      </body>
    </html>
  );
}
