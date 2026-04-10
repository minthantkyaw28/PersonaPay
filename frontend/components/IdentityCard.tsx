"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { Mic, UserCheck, Shield, Hash, Edit3, Check, X, ExternalLink, Zap } from "lucide-react";
import Link from "next/link";
import { Identity, updateIdentityPrice } from "@/lib/api";
import toast from "react-hot-toast";

interface IdentityCardProps {
  identity: Identity;
  onPriceUpdate?: (id: number, price: number) => void;
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  voice: <Mic size={14} />,
  face: <UserCheck size={14} />,
  text: <Shield size={14} />,
};
const TYPE_COLORS: Record<string, string> = {
  voice: "#8b5cf6",
  face: "#3b82f6",
  text: "#06b6d4",
};

export default function IdentityCard({ identity, onPriceUpdate }: IdentityCardProps) {
  const [editing, setEditing] = useState(false);
  const [newPrice, setNewPrice] = useState(identity.price_hbar.toString());
  const [saving, setSaving] = useState(false);
  const color = TYPE_COLORS[identity.identity_type] || "#8b5cf6";

  const savePrice = async () => {
    const p = parseFloat(newPrice);
    if (isNaN(p) || p <= 0) { toast.error("Invalid price"); return; }
    setSaving(true);
    try {
      await updateIdentityPrice(identity.id, p);
      toast.success("Price updated");
      onPriceUpdate?.(identity.id, p);
      setEditing(false);
    } catch {
      toast.error("Failed to update price");
    }
    setSaving(false);
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <motion.div
      className="glass-card"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ padding: "24px", position: "relative", overflow: "hidden" }}
    >
      {/* Accent line */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0,
        height: "3px",
        background: `linear-gradient(90deg, ${color}, transparent)`,
      }} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: "36px", height: "36px", borderRadius: "10px",
            background: `${color}22`, border: `1px solid ${color}44`,
            display: "flex", alignItems: "center", justifyContent: "center", color,
          }}>
            {TYPE_ICONS[identity.identity_type] || <Shield size={14} />}
          </div>
          <div>
            <p style={{ margin: 0, fontWeight: 700 }}>{identity.owner_name}</p>
            <p style={{ margin: 0, fontSize: "0.72rem", color: "var(--text-muted)" }}>{identity.owner_id}</p>
          </div>
        </div>
        <span className={`badge ${identity.identity_type === "voice" ? "badge-purple" : "badge-blue"}`}>
          {TYPE_ICONS[identity.identity_type]} {identity.identity_type}
        </span>
      </div>

      {/* Hash */}
      <div style={{ marginBottom: "12px" }}>
        <p style={{ margin: "0 0 3px", fontSize: "0.68rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
          <Hash size={10} /> Hash
        </p>
        <div className="hash-text">{identity.identity_hash}</div>
      </div>

      {/* Anchor proof */}
      {identity.anchor_tx_id && (
        <div style={{
          background: "rgba(245,158,11,0.06)",
          border: "1px solid rgba(245,158,11,0.15)",
          borderRadius: "7px",
          padding: "8px 10px",
          marginBottom: "12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}>
          <div>
            <p style={{ margin: "0 0 2px", fontSize: "0.65rem", color: "#f59e0b", fontWeight: 600, letterSpacing: "0.05em" }}>
              ⚓ ANCHORED ON TESTNET
            </p>
            <div className="hash-text" style={{ fontSize: "0.6rem" }}>
              {identity.anchor_tx_id.slice(0, 28)}...
            </div>
          </div>
          <a
            href={identity.anchor_hashscan_url ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            title="View on HashScan"
            style={{ color: "#f59e0b", flexShrink: 0 }}
          >
            <ExternalLink size={13} />
          </a>
        </div>
      )}

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "12px" }}>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "7px", padding: "8px 10px" }}>
          <p style={{ margin: "0 0 2px", fontSize: "0.65rem", color: "var(--text-muted)" }}>Identity #</p>
          <p style={{ margin: 0, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>#{identity.id}</p>
        </div>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "7px", padding: "8px 10px" }}>
          <p style={{ margin: "0 0 2px", fontSize: "0.65rem", color: "var(--text-muted)" }}>Uses</p>
          <p style={{ margin: 0, fontWeight: 700, display: "flex", alignItems: "center", gap: "4px" }}>
            <Zap size={11} color={color} />
            {identity.usage_count ?? 0}
          </p>
        </div>
      </div>

      {/* Price */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.15)",
        borderRadius: "8px", padding: "9px 12px", marginBottom: "12px",
      }}>
        {editing ? (
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flex: 1 }}>
            <input
              className="input-field"
              type="number" min="0.1" step="0.1"
              value={newPrice}
              onChange={e => setNewPrice(e.target.value)}
              style={{ width: "70px", padding: "3px 7px", fontSize: "0.8rem" }}
              autoFocus
            />
            <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>HBAR</span>
            <button onClick={savePrice} disabled={saving} style={{ padding: "3px 7px", background: "var(--accent-emerald)", border: "none", borderRadius: "5px", cursor: "pointer", color: "#fff" }}>
              <Check size={11} />
            </button>
            <button onClick={() => setEditing(false)} style={{ padding: "3px 7px", background: "rgba(239,68,68,0.2)", border: "none", borderRadius: "5px", cursor: "pointer", color: "#fca5a5" }}>
              <X size={11} />
            </button>
          </div>
        ) : (
          <>
            <div>
              <p style={{ margin: 0, fontSize: "0.65rem", color: "var(--text-muted)" }}>Price</p>
              <p style={{ margin: 0, fontWeight: 700, color: "var(--accent-emerald)" }}>{identity.price_hbar} HBAR</p>
            </div>
            <button onClick={() => setEditing(true)} style={{
              display: "flex", alignItems: "center", gap: "3px",
              padding: "4px 8px", borderRadius: "5px",
              background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
              color: "var(--text-secondary)", fontSize: "0.72rem", cursor: "pointer",
            }}>
              <Edit3 size={10} /> Edit
            </button>
          </>
        )}
      </div>

      {/* View profile link */}
      <Link href={`/dashboard/identity/${identity.id}`} style={{ textDecoration: "none" }}>
        <button className="btn-ghost" style={{ width: "100%", padding: "8px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", fontSize: "0.8rem" }}>
          View Profile →
        </button>
      </Link>
    </motion.div>
  );
}
