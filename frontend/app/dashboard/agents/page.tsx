"use client";
import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot, Shield, ShieldOff, CheckCircle, XCircle, Activity,
  DollarSign, Clock, RefreshCw, AlertTriangle, Mic,
  UserCheck, FileText, Zap, TrendingUp
} from "lucide-react";
import { getAgents, blockAgent, AgentProfile } from "@/lib/api";
import toast from "react-hot-toast";
import Link from "next/link";

const TYPE_COLORS: Record<string, string> = {
  "voice-clone": "#8b5cf6",
  "face-swap":   "#3b82f6",
  "text-style":  "#06b6d4",
  "general":     "#64748b",
};
const TYPE_ICONS: Record<string, React.ReactNode> = {
  "voice-clone": <Mic size={13} />,
  "face-swap":   <UserCheck size={13} />,
  "text-style":  <FileText size={13} />,
  "general":     <Bot size={13} />,
};
const RISK_COLORS: Record<string, string> = {
  low:    "#10b981",
  medium: "#f59e0b",
  high:   "#ef4444",
};

// ── Known risk mapping (from backend persona list) ─────────
const KNOWN_RISK: Record<string, string> = {
  "Aria-v2 (ElevenLabs Agent)": "low",
  "SynthVoice-GPT":             "low",
  "CloneAI Assistant":          "medium",
  "MetaVoice-3":                "medium",
  "VocalMind AI":               "low",
  "DeepFake Studio v4":         "high",
  "StyleGPT Writer":            "low",
  "NeuralVox Pro":              "medium",
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [blocking, setBlocking] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await getAgents();
      setAgents(data);
    } catch {
      toast.error("Failed to load agents");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleBlock = async (agent: AgentProfile) => {
    setBlocking(agent.agent_name);
    try {
      await blockAgent(agent.agent_name, !agent.is_blocked);
      toast.success(agent.is_blocked ? "Agent unblocked" : "Agent blocked");
      await load();
    } catch {
      toast.error("Failed to update agent");
    }
    setBlocking(null);
  };

  const totalRequests = agents.reduce((s, a) => s + a.total_requests, 0);
  const totalGranted  = agents.reduce((s, a) => s + a.approved_requests, 0);
  const totalSpent    = agents.reduce((s, a) => s + a.total_hbar_spent, 0);
  const overallRate   = totalRequests > 0 ? Math.round(totalGranted / totalRequests * 100) : 0;

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "32px 24px" }}>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "28px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: "1.8rem", fontWeight: 800, margin: "0 0 4px" }}>
            Agent Registry
          </h1>
          <p style={{ margin: 0, color: "var(--text-secondary)" }}>
            AI agents that have requested identity licenses
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <Link href="/dashboard" style={{ textDecoration: "none" }}>
            <button className="btn-ghost" style={{ padding: "8px 16px", fontSize: "0.82rem" }}>
              ← Dashboard
            </button>
          </Link>
          <button className="btn-ghost" style={{ padding: "8px 14px", fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "5px" }} onClick={load}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "24px" }}>
        {[
          { label: "Agents Seen", value: agents.length, icon: <Bot size={16} />, color: "#8b5cf6" },
          { label: "Total Requests", value: totalRequests, icon: <Activity size={16} />, color: "#3b82f6" },
          { label: "HBAR Paid Out", value: `${totalSpent.toFixed(2)} ℏ`, icon: <DollarSign size={16} />, color: "#10b981" },
          { label: "Approval Rate", value: `${overallRate}%`, icon: <TrendingUp size={16} />, color: "#f59e0b" },
        ].map(({ label, value, icon, color }) => (
          <motion.div key={label} className="stat-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "8px", color }}>
              {icon}
              <span style={{ fontSize: "0.65rem", letterSpacing: "0.07em", textTransform: "uppercase", color: "var(--text-muted)" }}>
                {label}
              </span>
            </div>
            <p className="font-display" style={{ margin: 0, fontSize: "1.6rem", fontWeight: 700 }}>{value}</p>
          </motion.div>
        ))}
      </div>

      {/* Agent table */}
      {loading ? (
        <div className="glass-card" style={{ padding: "48px", textAlign: "center" }}>
          <RefreshCw size={24} style={{ animation: "spin 1s linear infinite", margin: "0 auto 12px", color: "var(--text-muted)" }} />
          <p style={{ color: "var(--text-muted)", margin: 0 }}>Loading agents...</p>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        </div>
      ) : agents.length === 0 ? (
        <div className="glass-card" style={{ padding: "64px", textAlign: "center" }}>
          <Bot size={40} style={{ margin: "0 auto 12px", opacity: 0.3 }} />
          <p style={{ color: "var(--text-muted)" }}>No agents yet — run a simulation from the dashboard.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <AnimatePresence>
            {agents.map((agent, i) => {
              const risk = KNOWN_RISK[agent.agent_name] || "unknown";
              const color = TYPE_COLORS[agent.agent_type] || "#64748b";
              return (
                <motion.div
                  key={agent.id}
                  className="glass-card"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  style={{
                    padding: "18px 22px",
                    display: "flex", alignItems: "center", gap: "16px",
                    flexWrap: "wrap",
                    opacity: agent.is_blocked ? 0.55 : 1,
                    position: "relative", overflow: "hidden",
                  }}
                >
                  {/* Accent line */}
                  <div style={{
                    position: "absolute", top: 0, left: 0, bottom: 0, width: "3px",
                    background: agent.is_blocked ? "#ef4444" : color,
                  }} />

                  {/* Icon */}
                  <div style={{
                    width: "40px", height: "40px", borderRadius: "10px", flexShrink: 0,
                    background: `${color}22`, border: `1px solid ${color}44`,
                    display: "flex", alignItems: "center", justifyContent: "center", color,
                  }}>
                    {TYPE_ICONS[agent.agent_type] || <Bot size={13} />}
                  </div>

                  {/* Name + meta */}
                  <div style={{ flex: 2, minWidth: "160px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "3px" }}>
                      <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{agent.agent_name}</span>
                      {agent.is_blocked && (
                        <span className="badge badge-red">BLOCKED</span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="hash-text">{agent.hedera_account}</span>
                      <span style={{
                        fontSize: "0.65rem", padding: "1px 6px", borderRadius: "4px",
                        background: `${RISK_COLORS[risk] || "#64748b"}22`,
                        color: RISK_COLORS[risk] || "#64748b",
                        border: `1px solid ${RISK_COLORS[risk] || "#64748b"}44`,
                        fontWeight: 600, letterSpacing: "0.04em",
                      }}>
                        {risk.toUpperCase()} RISK
                      </span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div style={{ display: "flex", gap: "20px", flex: 3, flexWrap: "wrap" }}>
                    {[
                      { label: "Requests", value: agent.total_requests, icon: <Activity size={11} /> },
                      { label: "Approved", value: agent.approved_requests, icon: <CheckCircle size={11} />, color: "#10b981" },
                      { label: "Rejected", value: agent.rejected_requests, icon: <XCircle size={11} />, color: "#ef4444" },
                      { label: "HBAR Spent", value: `${agent.total_hbar_spent.toFixed(2)} ℏ`, icon: <DollarSign size={11} />, color: "#f59e0b" },
                    ].map(({ label, value, icon, color: c }) => (
                      <div key={label} style={{ minWidth: "64px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "3px", color: c || "var(--text-muted)", marginBottom: "1px" }}>
                          {icon}
                          <span style={{ fontSize: "0.62rem", letterSpacing: "0.05em" }}>{label}</span>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Approval rate bar */}
                  <div style={{ flex: 1, minWidth: "100px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
                      <span style={{ fontSize: "0.62rem", color: "var(--text-muted)" }}>Approval</span>
                      <span style={{ fontSize: "0.75rem", fontWeight: 700 }}>{agent.approval_rate}%</span>
                    </div>
                    <div className="score-bar" style={{ height: "4px" }}>
                      <motion.div
                        className="score-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${agent.approval_rate}%` }}
                        style={{ background: agent.approval_rate >= 80 ? "var(--accent-emerald)" : "#f59e0b" }}
                      />
                    </div>
                  </div>

                  {/* Last seen */}
                  <div style={{ flexShrink: 0, textAlign: "right" }}>
                    <p style={{ margin: "0 0 2px", fontSize: "0.62rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "3px" }}>
                      <Clock size={9} /> Last seen
                    </p>
                    <p style={{ margin: 0, fontSize: "0.72rem" }}>
                      {new Date(agent.last_seen).toLocaleTimeString()}
                    </p>
                  </div>

                  {/* Block button */}
                  <button
                    onClick={() => toggleBlock(agent)}
                    disabled={blocking === agent.agent_name}
                    title={agent.is_blocked ? "Unblock agent" : "Block agent"}
                    style={{
                      padding: "7px 12px", borderRadius: "7px", flexShrink: 0,
                      background: agent.is_blocked ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                      border: `1px solid ${agent.is_blocked ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
                      color: agent.is_blocked ? "var(--accent-emerald)" : "#ef4444",
                      cursor: "pointer", display: "flex", alignItems: "center", gap: "5px", fontSize: "0.75rem",
                    }}
                  >
                    {blocking === agent.agent_name
                      ? <RefreshCw size={13} style={{ animation: "spin 1s linear infinite" }} />
                      : agent.is_blocked ? <Shield size={13} /> : <ShieldOff size={13} />}
                    {agent.is_blocked ? "Unblock" : "Block"}
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
