"use client";
import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Fingerprint, Activity, DollarSign, Shield,
  RefreshCw, TrendingUp, Users, User, Key
} from "lucide-react";
import Link from "next/link";
import RegisterForm from "@/components/RegisterForm";
import IdentityCard from "@/components/IdentityCard";
import AgentSimulator from "@/components/AgentSimulator";
import TxLog from "@/components/TxLog";
import { getIdentities, getTransactions, getLicenses, Identity, Transaction, LicenseToken } from "@/lib/api";

export default function DashboardPage() {
  const [identities, setIdentities] = useState<Identity[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [licenses, setLicenses] = useState<LicenseToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"register" | "simulate" | "licenses">("register");

  const fetchData = useCallback(async () => {
    try {
      const [ids, txs, lics] = await Promise.all([getIdentities(), getTransactions(), getLicenses()]);
      setIdentities(ids);
      setTransactions(txs);
      setLicenses(lics);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Poll every 10s to pick up new transactions
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleNewIdentity = (identity: Identity) => {
    setIdentities(prev => [identity, ...prev]);
  };

  const handlePriceUpdate = (id: number, price: number) => {
    setIdentities(prev =>
      prev.map(i => i.id === id ? { ...i, price_hbar: price } : i)
    );
  };

  const stats = [
    {
      label: "Identities Registered",
      value: identities.length,
      icon: <Users size={18} />,
      color: "#8b5cf6",
    },
    {
      label: "Transactions",
      value: transactions.length,
      icon: <Activity size={18} />,
      color: "#3b82f6",
    },
    {
      label: "HBAR Earned",
      value: `${transactions.filter(t => t.license_granted).reduce((s, t) => s + t.amount_hbar, 0).toFixed(2)}`,
      icon: <DollarSign size={18} />,
      color: "#10b981",
      suffix: " HBAR",
    },
    {
      label: "License Rate",
      value: transactions.length
        ? `${Math.round(transactions.filter(t => t.license_granted).length / transactions.length * 100)}%`
        : "—",
      icon: <TrendingUp size={18} />,
      color: "#f59e0b",
    },
  ];

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "32px 24px" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "32px" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: "1.8rem", fontWeight: 700, margin: "0 0 6px" }}>
            Identity Dashboard
          </h1>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Manage your registered identities and licensing revenue
          </p>
        </div>
        <button
          onClick={fetchData}
          className="btn-ghost"
          style={{ display: "flex", alignItems: "center", gap: "6px" }}
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "14px", marginBottom: "32px" }}>
        {stats.map(({ label, value, icon, color, suffix }, i) => (
          <motion.div
            key={label}
            className="stat-card"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
              <div style={{
                width: "36px", height: "36px", borderRadius: "10px",
                background: `${color}18`, border: `1px solid ${color}28`,
                display: "flex", alignItems: "center", justifyContent: "center",
                color,
              }}>
                {icon}
              </div>
            </div>
            <p style={{ margin: "0 0 2px", fontSize: "1.6rem", fontWeight: 700 }} className="font-display">
              {value}{suffix}
            </p>
            <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-muted)" }}>{label}</p>
          </motion.div>
        ))}
      </div>

      {/* Main layout */}
      <div style={{ display: "grid", gridTemplateColumns: "420px 1fr", gap: "24px", alignItems: "start" }}>
        {/* Left panel — Register / Simulate */}
        <div>
          {/* Tabs */}
          <div style={{
            display: "flex",
            gap: "6px",
            marginBottom: "16px",
            background: "rgba(255,255,255,0.03)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "10px",
            padding: "4px",
          }}>
            {[
              { id: "register" as const, label: "Register Identity", icon: <Fingerprint size={14} /> },
              { id: "simulate" as const, label: "Agent Sim", icon: <Activity size={14} /> },
              { id: "licenses" as const, label: `Licenses (${licenses.filter(l => l.is_valid).length})`, icon: <Key size={14} /> },
            ].map(({ id, label, icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                style={{
                  flex: 1,
                  display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
                  padding: "9px 14px",
                  borderRadius: "7px",
                  fontSize: "0.82rem", fontWeight: 500,
                  border: "none",
                  background: activeTab === id
                    ? "linear-gradient(135deg, #3b82f6, #8b5cf6)"
                    : "transparent",
                  color: activeTab === id ? "#fff" : "var(--text-secondary)",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>

          {activeTab === "register" ? (
            <RegisterForm onSuccess={handleNewIdentity} />
          ) : activeTab === "simulate" ? (
            <AgentSimulator identities={identities} onComplete={fetchData} />
          ) : (
            <ActiveLicensesPanel licenses={licenses} onRevoke={fetchData} />
          )}
        </div>

        {/* Right panel — Identities + Transactions */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Identities */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
              <h2 className="font-display" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0 }}>
                Registered Identities
              </h2>
              <span className="badge badge-purple">
                <Shield size={10} />
                {identities.length} active
              </span>
            </div>

            {loading ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "14px" }}>
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: "200px", borderRadius: "16px" }} />
                ))}
              </div>
            ) : identities.length === 0 ? (
              <div className="glass-card" style={{ padding: "40px", textAlign: "center" }}>
                <User size={32} style={{ margin: "0 auto 12px", opacity: 0.3, display: "block" }} color="var(--text-muted)" />
                <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.85rem" }}>
                  No identities registered yet
                </p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "14px" }}>
                {identities.map(identity => (
                  <IdentityCard
                    key={identity.id}
                    identity={identity}
                    onPriceUpdate={handlePriceUpdate}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Transactions */}
          <div className="glass-card" style={{ padding: "24px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
              <h2 className="font-display" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0 }}>
                Transaction Log
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <div className="pulse-dot" style={{ background: "#10b981" }} />
                <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Live</span>
              </div>
            </div>
            <TxLog transactions={transactions} loading={loading} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Inline active licenses panel ───────────────────────────
function ActiveLicensesPanel({ licenses, onRevoke }: { licenses: LicenseToken[]; onRevoke: () => void }) {
  const valid = licenses.filter(l => l.is_valid);
  return (
    <div className="glass-card" style={{ padding: "24px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Key size={16} color="var(--accent-cyan)" />
          <h3 className="font-display" style={{ margin: 0, fontSize: "1rem", fontWeight: 700 }}>Active Licenses</h3>
        </div>
        <Link href="/dashboard/revenue" style={{ textDecoration: "none" }}>
          <button className="btn-ghost" style={{ padding: "6px 12px", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "4px" }}>
            <TrendingUp size={12} /> Full Analytics
          </button>
        </Link>
      </div>
      {valid.length === 0 ? (
        <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
          <Key size={28} style={{ margin: "0 auto 8px", opacity: 0.3, display: "block" }} />
          <p style={{ margin: 0, fontSize: "0.85rem" }}>No active licenses</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "380px", overflowY: "auto" }}>
          {valid.slice(0, 10).map(lic => (
            <div key={lic.token} style={{
              padding: "10px 12px", borderRadius: "8px",
              background: "rgba(16,185,129,0.05)",
              border: "1px solid rgba(16,185,129,0.15)",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
                <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>{lic.agent_name}</span>
                <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--accent-emerald)" }}>{lic.amount_hbar} ℏ</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{lic.identity_name} · {lic.identity_type}</span>
                <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>{lic.hours_remaining}h left</span>
              </div>
              <div className="hash-text" style={{ fontSize: "0.6rem", marginTop: "3px" }}>{lic.token.slice(0,20)}...</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
