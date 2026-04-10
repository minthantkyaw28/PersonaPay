"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft, Mic, UserCheck, Shield, Hash, ExternalLink,
  CheckCircle, XCircle, Activity, DollarSign, Clock,
  Copy, Check, Zap, AlertCircle
} from "lucide-react";
import { getIdentity } from "@/lib/api";
import toast from "react-hot-toast";

interface FullIdentity {
  id: number;
  owner_name: string;
  owner_id: string;
  identity_type: string;
  identity_hash_full: string;
  price_hbar: number;
  created_at: string;
  is_active: boolean;
  usage_count: number;
  file_name: string | null;
  anchor_tx_id: string | null;
  anchor_timestamp: string | null;
  anchor_hashscan_url: string | null;
  hedera_account: string;
  usage_history: {
    id: number;
    tx_id: string;
    payer_agent: string;
    amount_hbar: number;
    license_granted: boolean;
    match_score: number;
    timestamp: string;
  }[];
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  voice: <Mic size={18} />,
  face: <UserCheck size={18} />,
  text: <Shield size={18} />,
};
const TYPE_COLOR: Record<string, string> = {
  voice: "#8b5cf6",
  face: "#3b82f6",
  text: "#06b6d4",
};

export default function IdentityProfilePage() {
  const params = useParams();
  const router = useRouter();
  const [identity, setIdentity] = useState<FullIdentity | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    getIdentity(Number(params.id))
      .then(setIdentity)
      .catch(() => toast.error("Identity not found"))
      .finally(() => setLoading(false));
  }, [params?.id]);

  const copy = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopied(key);
    toast.success("Copied!");
    setTimeout(() => setCopied(null), 2000);
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

  if (loading) {
    return (
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "40px 24px" }}>
        <div className="skeleton" style={{ height: "300px", borderRadius: "16px" }} />
      </div>
    );
  }

  if (!identity) {
    return (
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "80px 24px", textAlign: "center" }}>
        <AlertCircle size={40} color="var(--text-muted)" style={{ margin: "0 auto 16px" }} />
        <p style={{ color: "var(--text-muted)" }}>Identity not found</p>
        <button className="btn-ghost" onClick={() => router.push("/dashboard")} style={{ marginTop: "16px" }}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const color = TYPE_COLOR[identity.identity_type] || "#8b5cf6";
  const earned = identity.usage_history
    .filter(t => t.license_granted)
    .reduce((s, t) => s + t.amount_hbar, 0);

  return (
    <div style={{ maxWidth: "900px", margin: "0 auto", padding: "32px 24px" }}>
      {/* Back */}
      <button
        onClick={() => router.push("/dashboard")}
        style={{
          display: "flex", alignItems: "center", gap: "6px",
          background: "none", border: "none", color: "var(--text-secondary)",
          cursor: "pointer", fontSize: "0.85rem", marginBottom: "24px",
          padding: 0,
        }}
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      {/* Header card */}
      <motion.div
        className="glass-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ padding: "32px", marginBottom: "20px", position: "relative", overflow: "hidden" }}
      >
        {/* Accent top bar */}
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: "3px",
          background: `linear-gradient(90deg, ${color}, transparent)`,
        }} />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div style={{
              width: "56px", height: "56px", borderRadius: "16px",
              background: `${color}22`, border: `1px solid ${color}44`,
              display: "flex", alignItems: "center", justifyContent: "center", color,
            }}>
              {TYPE_ICONS[identity.identity_type]}
            </div>
            <div>
              <h1 className="font-display" style={{ fontSize: "1.6rem", fontWeight: 800, margin: "0 0 4px" }}>
                {identity.owner_name}
              </h1>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span className="hash-text">{identity.owner_id}</span>
                <span className={`badge badge-${identity.identity_type === "voice" ? "purple" : "blue"}`}>
                  {TYPE_ICONS[identity.identity_type]} {identity.identity_type}
                </span>
                {identity.is_active ? (
                  <span className="badge badge-green">● Active</span>
                ) : (
                  <span className="badge badge-red">● Inactive</span>
                )}
              </div>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--text-muted)" }}>License Price</p>
            <p style={{ margin: 0, fontSize: "2rem", fontWeight: 800 }} className="gradient-text-emerald font-display">
              {identity.price_hbar} HBAR
            </p>
          </div>
        </div>
      </motion.div>

      {/* Stats row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "14px", marginBottom: "20px" }}>
        {[
          { label: "Total Uses", value: identity.usage_count, icon: <Zap size={16} />, color: "#8b5cf6" },
          { label: "HBAR Earned", value: `${earned.toFixed(2)} HBAR`, icon: <DollarSign size={16} />, color: "#10b981" },
          { label: "Transactions", value: identity.usage_history.length, icon: <Activity size={16} />, color: "#3b82f6" },
        ].map(({ label, value, icon, color }) => (
          <motion.div
            key={label}
            className="stat-card"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", color }}>
              {icon}
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                {label}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700 }} className="font-display">
              {value}
            </p>
          </motion.div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        {/* Left — Identity hash + On-chain proof */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* Hash */}
          <motion.div
            className="glass-card"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            style={{ padding: "24px" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <Hash size={16} color="var(--accent-blue)" />
              <h3 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 700 }}>Identity Hash</h3>
            </div>
            <div
              className="hash-text"
              style={{
                wordBreak: "break-all",
                lineHeight: 1.7,
                padding: "12px",
                background: "rgba(0,0,0,0.25)",
                borderRadius: "8px",
                marginBottom: "12px",
                fontSize: "0.68rem",
              }}
            >
              {identity.identity_hash_full}
            </div>
            <button
              className="btn-ghost"
              style={{ width: "100%", padding: "8px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
              onClick={() => copy(identity.identity_hash_full, "hash")}
            >
              {copied === "hash" ? <Check size={13} /> : <Copy size={13} />}
              {copied === "hash" ? "Copied!" : "Copy Hash"}
            </button>

            {identity.file_name && (
              <div style={{ marginTop: "12px", padding: "8px 12px", background: "rgba(139,92,246,0.08)", borderRadius: "6px" }}>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Source file: </span>
                <span style={{ fontSize: "0.78rem", color: "#c4b5fd" }}>{identity.file_name}</span>
              </div>
            )}
          </motion.div>

          {/* Hedera anchor proof */}
          <motion.div
            className="glass-card"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            style={{ padding: "24px" }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
              <div className="pulse-dot" style={{ background: "#f59e0b" }} />
              <h3 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 700 }}>On-Chain Anchor</h3>
              <span className="badge badge-amber">TESTNET</span>
            </div>

            {identity.anchor_tx_id ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div>
                  <p style={{ margin: "0 0 4px", fontSize: "0.7rem", color: "var(--text-muted)" }}>Anchor TX ID</p>
                  <div className="hash-text" style={{ wordBreak: "break-all", fontSize: "0.65rem" }}>
                    {identity.anchor_tx_id}
                  </div>
                </div>
                <div>
                  <p style={{ margin: "0 0 4px", fontSize: "0.7rem", color: "var(--text-muted)" }}>Anchored at</p>
                  <p style={{ margin: 0, fontSize: "0.82rem" }}>
                    {identity.anchor_timestamp ? formatDate(identity.anchor_timestamp) : "—"}
                  </p>
                </div>
                <div>
                  <p style={{ margin: "0 0 4px", fontSize: "0.7rem", color: "var(--text-muted)" }}>Hedera Account</p>
                  <span className="hash-text">{identity.hedera_account}</span>
                </div>
                <a
                  href={identity.anchor_hashscan_url ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ textDecoration: "none" }}
                >
                  <button
                    className="btn-primary"
                    style={{ width: "100%", padding: "9px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontSize: "0.8rem" }}
                  >
                    <ExternalLink size={13} />
                    View on HashScan Explorer
                  </button>
                </a>
              </div>
            ) : (
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>No anchor TX yet</p>
            )}
          </motion.div>
        </div>

        {/* Right — Usage history */}
        <motion.div
          className="glass-card"
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          style={{ padding: "24px" }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Activity size={16} color="var(--accent-blue)" />
              <h3 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 700 }}>Usage History</h3>
            </div>
            <span className="badge badge-blue">{identity.usage_history.length} requests</span>
          </div>

          {identity.usage_history.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)", fontSize: "0.85rem" }}>
              <Zap size={24} style={{ margin: "0 auto 8px", opacity: 0.3 }} />
              <p style={{ margin: 0 }}>No agent requests yet</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "380px", overflowY: "auto" }}>
              {identity.usage_history.map((tx, i) => (
                <motion.div
                  key={tx.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  style={{
                    padding: "12px",
                    background: tx.license_granted ? "rgba(16,185,129,0.05)" : "rgba(239,68,68,0.05)",
                    border: `1px solid ${tx.license_granted ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)"}`,
                    borderRadius: "8px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      {tx.license_granted
                        ? <CheckCircle size={13} color="var(--accent-emerald)" />
                        : <XCircle size={13} color="#ef4444" />}
                      <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>{tx.payer_agent}</span>
                    </div>
                    {tx.license_granted && (
                      <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--accent-emerald)" }}>
                        +{tx.amount_hbar} HBAR
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: "6px" }}>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                      {(tx.match_score * 100).toFixed(0)}% match
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                      {new Date(tx.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="hash-text" style={{ marginTop: "4px", fontSize: "0.6rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {tx.tx_id}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
