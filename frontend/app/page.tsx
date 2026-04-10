"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Shield, Zap, DollarSign,
  ArrowRight, Bot, Mic, Lock, ChevronRight
} from "lucide-react";

const features = [
  {
    icon: <Mic size={22} />,
    title: "Identity Registration",
    desc: "Upload your voice or identity sample. We generate a cryptographic hash and embedding, anchored to Hedera TESTNET.",
    color: "#8b5cf6",
  },
  {
    icon: <Bot size={22} />,
    title: "Agent Requests",
    desc: "AI agents request permission to use your identity. The system verifies ownership via embedding similarity.",
    color: "#3b82f6",
  },
  {
    icon: <DollarSign size={22} />,
    title: "Micropayments",
    desc: "Approved requests trigger instant HBAR transfers on Hedera TESTNET. You set the price — agents pay it.",
    color: "#10b981",
  },
  {
    icon: <Lock size={22} />,
    title: "License Enforcement",
    desc: "Every use is logged on-chain with a transaction ID, timestamp, and license grant status.",
    color: "#f59e0b",
  },
];

const steps = [
  { n: "01", label: "Register your voice or identity", action: "Register →" },
  { n: "02", label: "Set your per-use price in HBAR" },
  { n: "03", label: "Agents request permission and pay" },
  { n: "04", label: "License granted, payment logged on-chain" },
];

export default function HomePage() {
  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "0 24px" }}>
      {/* Hero */}
      <section style={{ textAlign: "center", padding: "80px 0 64px" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="network-badge" style={{ margin: "0 auto 20px", width: "fit-content" }}>
            <div className="pulse-dot" style={{ background: "#f59e0b" }} />
            Powered by Hedera TESTNET
          </div>

          <h1
            className="font-display"
            style={{
              fontSize: "clamp(2.5rem, 6vw, 4.5rem)",
              fontWeight: 800,
              lineHeight: 1.1,
              margin: "0 0 20px",
              letterSpacing: "-0.02em",
            }}
          >
            Identity becomes{" "}
            <span className="gradient-text">programmable</span>
            <br />
            in the agentic economy
          </h1>

          <p
            style={{
              fontSize: "1.15rem",
              color: "var(--text-secondary)",
              maxWidth: "600px",
              margin: "0 auto 40px",
              lineHeight: 1.7,
            }}
          >
            AI agents must verify ownership and pay before using your voice, face,
            or persona. PersonaPay enforces consent and micropayments on-chain.
          </p>

          <div style={{ display: "flex", gap: "14px", justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/dashboard" style={{ textDecoration: "none" }}>
              <button className="btn-primary" style={{ padding: "14px 32px", fontSize: "0.95rem" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  Launch Dashboard
                  <ArrowRight size={16} />
                </span>
              </button>
            </Link>
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noopener noreferrer"
              style={{ textDecoration: "none" }}
            >
              <button className="btn-ghost" style={{ padding: "14px 32px", fontSize: "0.95rem" }}>
                API Docs →
              </button>
            </a>
          </div>
        </motion.div>

        {/* Floating orbs */}
        <div style={{ position: "relative", height: "0", overflow: "visible" }}>
          <div style={{
            position: "absolute",
            width: "400px", height: "400px",
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)",
            left: "50%", top: "-200px",
            transform: "translateX(-50%)",
            pointerEvents: "none",
          }} />
        </div>
      </section>

      {/* Stats bar */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "16px",
          marginBottom: "80px",
        }}
      >
        {[
          { label: "Network", value: "Hedera TESTNET", color: "#f59e0b" },
          { label: "Consensus", value: "~3s finality", color: "#10b981" },
          { label: "Min fee", value: "0.0001 HBAR", color: "#8b5cf6" },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="stat-card"
            style={{ textAlign: "center", padding: "20px" }}
          >
            <p style={{ margin: "0 0 4px", fontSize: "0.78rem", color: "var(--text-muted)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
              {label}
            </p>
            <p style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color }} className="font-display">
              {value}
            </p>
          </div>
        ))}
      </motion.div>

      {/* Features */}
      <section style={{ marginBottom: "80px" }}>
        <div style={{ textAlign: "center", marginBottom: "48px" }}>
          <h2 className="font-display" style={{ fontSize: "2rem", fontWeight: 700, margin: "0 0 12px" }}>
            How it works
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "1rem", margin: 0 }}>
            A complete protocol for identity licensing in the AI age
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px" }}>
          {features.map(({ icon, title, desc, color }, i) => (
            <motion.div
              key={title}
              className="glass-card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * i }}
              style={{ padding: "24px" }}
            >
              <div style={{
                width: "44px", height: "44px", borderRadius: "12px",
                background: `${color}18`, border: `1px solid ${color}30`,
                display: "flex", alignItems: "center", justifyContent: "center",
                color, marginBottom: "16px",
              }}>
                {icon}
              </div>
              <h3 style={{ margin: "0 0 8px", fontSize: "1rem", fontWeight: 700 }}>{title}</h3>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                {desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Flow steps */}
      <section style={{ marginBottom: "80px" }}>
        <div
          style={{
            background: "linear-gradient(145deg, rgba(13,21,38,0.95), rgba(9,14,27,0.98))",
            border: "1px solid var(--border-primary)",
            borderRadius: "20px",
            padding: "48px",
          }}
        >
          <h2 className="font-display" style={{ fontSize: "1.8rem", fontWeight: 700, margin: "0 0 8px" }}>
            Demo Flow
          </h2>
          <p style={{ color: "var(--text-secondary)", margin: "0 0 36px", fontSize: "0.9rem" }}>
            From registration to license grant in under 30 seconds
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {steps.map(({ n, label }, i) => (
              <motion.div
                key={n}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 * i }}
                style={{ display: "flex", alignItems: "center", gap: "16px" }}
              >
                <div style={{
                  width: "40px", height: "40px", borderRadius: "10px",
                  background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: "0.75rem", fontWeight: 700, flexShrink: 0,
                }}>
                  {n}
                </div>
                <div className="timeline-dot" />
                <p style={{ margin: 0, fontSize: "0.95rem", color: "var(--text-secondary)" }}>
                  {label}
                </p>
              </motion.div>
            ))}
          </div>

          <div style={{ marginTop: "36px" }}>
            <Link href="/dashboard" style={{ textDecoration: "none" }}>
              <button className="btn-primary" style={{ padding: "13px 28px" }}>
                <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  Try Demo Now <ChevronRight size={16} />
                </span>
              </button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
