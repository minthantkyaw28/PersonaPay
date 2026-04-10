"use client";
import { motion } from "framer-motion";
import { CheckCircle, XCircle, Hash, ExternalLink } from "lucide-react";
import { Transaction } from "@/lib/api";

interface TxLogProps {
  transactions: Transaction[];
  loading?: boolean;
}

export default function TxLog({ transactions, loading }: TxLogProps) {
  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  };
  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="skeleton" style={{ height: "68px", borderRadius: "10px" }} />
        ))}
      </div>
    );
  }

  if (!transactions.length) {
    return (
      <div style={{
        textAlign: "center",
        padding: "40px 20px",
        color: "var(--text-muted)",
        fontSize: "0.85rem",
      }}>
        <Hash size={28} style={{ margin: "0 auto 10px", opacity: 0.4 }} />
        <p style={{ margin: 0 }}>No transactions yet</p>
        <p style={{ margin: "4px 0 0", fontSize: "0.78rem" }}>
          Run an agent simulation to see results here
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {transactions.map((tx, i) => (
        <motion.div
          key={tx.id}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.05 }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "12px 16px",
            background: tx.license_granted
              ? "rgba(16,185,129,0.04)"
              : "rgba(239,68,68,0.04)",
            border: `1px solid ${tx.license_granted ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.12)"}`,
            borderRadius: "10px",
          }}
        >
          {/* Status icon */}
          <div style={{ flexShrink: 0 }}>
            {tx.license_granted ? (
              <CheckCircle size={18} color="var(--accent-emerald)" />
            ) : (
              <XCircle size={18} color="#ef4444" />
            )}
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "2px" }}>
              <span style={{ fontWeight: 600, fontSize: "0.85rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {tx.payer_agent}
              </span>
              <span style={{ flexShrink: 0 }}>→</span>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", flexShrink: 0 }}>
                Identity #{tx.identity_id}
              </span>
            </div>
            <div className="hash-text" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {tx.tx_id}
            </div>
          </div>

          {/* Score */}
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "2px" }}>
              {(tx.match_score * 100).toFixed(0)}% match
            </div>
            {tx.license_granted && (
              <div style={{ fontSize: "0.78rem", color: "var(--accent-emerald)", fontWeight: 600 }}>
                {tx.amount_hbar} HBAR
              </div>
            )}
          </div>

          {/* Time */}
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{formatDate(tx.timestamp)}</div>
            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{formatTime(tx.timestamp)}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
