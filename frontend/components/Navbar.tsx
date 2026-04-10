"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Fingerprint, LayoutDashboard, Zap, Bot, TrendingUp } from "lucide-react";
import { checkHealth } from "@/lib/api";

export default function Navbar() {
  const pathname = usePathname();
  const [hederaMode, setHederaMode] = useState<"REAL TESTNET" | "SIMULATED TESTNET" | null>(null);

  useEffect(() => {
    checkHealth().then(h => setHederaMode(h.hedera_mode)).catch(() => {});
  }, []);

  const links = [
    { href: "/",                     label: "Home",    icon: Zap,           exact: true },
    { href: "/dashboard",            label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/agents",     label: "Agents",  icon: Bot                         },
    { href: "/dashboard/revenue",    label: "Revenue", icon: TrendingUp                  },
  ];

  const isReal = hederaMode === "REAL TESTNET";

  return (
    <nav
      style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: "rgba(5, 9, 19, 0.85)",
        backdropFilter: "blur(20px)",
        borderBottom: "1px solid rgba(99, 130, 246, 0.1)",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "0 24px",
          height: "64px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <Link href="/" style={{ textDecoration: "none" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 15px rgba(139,92,246,0.4)",
              }}
            >
              <Fingerprint size={18} color="#fff" />
            </div>
            <div>
              <span
                className="font-display"
                style={{
                  fontSize: "1.1rem",
                  fontWeight: 700,
                  background: "linear-gradient(135deg, #f0f6ff, #a5b4fc)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                PersonaPay
              </span>
            </div>
          </div>
        </Link>

        {/* Nav links */}
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          {links.map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                style={{ textDecoration: "none" }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "7px 14px",
                    borderRadius: "8px",
                    fontSize: "0.85rem",
                    fontWeight: 500,
                    background: active ? "rgba(139,92,246,0.15)" : "transparent",
                    color: active ? "#c4b5fd" : "var(--text-secondary)",
                    border: active ? "1px solid rgba(139,92,246,0.2)" : "1px solid transparent",
                    transition: "all 0.2s",
                    cursor: "pointer",
                  }}
                >
                  <Icon size={14} />
                  {label}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Network badge — green=real, amber=sim */}
        <div className="network-badge" style={{
          background: isReal ? "rgba(16,185,129,0.12)" : "rgba(245,158,11,0.1)",
          border: `1px solid ${isReal ? "rgba(16,185,129,0.3)" : "rgba(245,158,11,0.25)"}`,
          color: isReal ? "#6ee7b7" : "#fcd34d",
        }}>
          <div className="pulse-dot" style={{ background: isReal ? "#10b981" : "#f59e0b" }} />
          {hederaMode ?? "HEDERA TESTNET"}
        </div>
      </div>
    </nav>
  );
}
