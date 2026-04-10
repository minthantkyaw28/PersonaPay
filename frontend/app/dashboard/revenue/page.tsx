"use client";
import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  TrendingUp, DollarSign, Key, Activity, Bot, Mic,
  UserCheck, FileText, RefreshCw, Shield, BarChart2
} from "lucide-react";
import {
  getRevenueAnalytics, getLicenses, revokeLicense,
  RevenueAnalytics, LicenseToken
} from "@/lib/api";
import toast from "react-hot-toast";
import Link from "next/link";

const TYPE_ICONS: Record<string, React.ReactNode> = {
  voice: <Mic size={13} />,
  face: <UserCheck size={13} />,
  text: <FileText size={13} />,
};

export default function RevenuePage() {
  const [analytics, setAnalytics] = useState<RevenueAnalytics | null>(null);
  const [licenses, setLicenses] = useState<LicenseToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [a, l] = await Promise.all([getRevenueAnalytics(), getLicenses()]);
      setAnalytics(a);
      setLicenses(l);
    } catch {
      toast.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleRevoke = async (token: string) => {
    setRevoking(token);
    try {
      await revokeLicense(token);
      toast.success("License revoked");
      await load();
    } catch {
      toast.error("Failed to revoke");
    }
    setRevoking(null);
  };

  // Bar chart helpers
  const maxHbar = analytics
    ? Math.max(...analytics.daily_breakdown.map(d => d.hbar), 0.01)
    : 1;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "32px 24px" }}>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "28px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 className="font-display" style={{ fontSize: "1.8rem", fontWeight: 800, margin: "0 0 4px" }}>
            Revenue & Licenses
          </h1>
          <p style={{ margin: 0, color: "var(--text-secondary)" }}>
            Earnings analytics and active license management
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <Link href="/dashboard" style={{ textDecoration: "none" }}>
            <button className="btn-ghost" style={{ padding: "8px 16px", fontSize: "0.82rem" }}>← Dashboard</button>
          </Link>
          <button
            className="btn-ghost"
            style={{ padding: "8px 14px", fontSize: "0.82rem", display: "flex", alignItems: "center", gap: "5px" }}
            onClick={load}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div className="glass-card" style={{ padding: "80px", textAlign: "center" }}>
          <RefreshCw size={28} style={{ animation: "spin 1s linear infinite", margin: "0 auto 14px", color: "var(--text-muted)" }} />
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <p style={{ color: "var(--text-muted)", margin: 0 }}>Loading analytics...</p>
        </div>
      ) : analytics && (
        <>
          {/* KPI cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "14px", marginBottom: "24px" }}>
            {[
              {
                label: "Total HBAR Earned", icon: <DollarSign size={18} />,
                value: `${analytics.total_hbar_earned.toFixed(2)} ℏ`,
                color: "#10b981", sub: "All time revenue"
              },
              {
                label: "Licenses Issued", icon: <Key size={18} />,
                value: analytics.total_licenses_issued,
                color: "#8b5cf6", sub: "Total grants"
              },
              {
                label: "Active Licenses", icon: <Activity size={18} />,
                value: analytics.active_licenses_now,
                color: "#3b82f6", sub: "Valid right now"
              },
            ].map(({ label, icon, value, color, sub }) => (
              <motion.div
                key={label} className="glass-card"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                style={{ padding: "24px", position: "relative", overflow: "hidden" }}
              >
                <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "3px", background: `linear-gradient(90deg, ${color}, transparent)` }} />
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px", color }}>
                  {icon}
                  <span style={{ fontSize: "0.68rem", letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-muted)" }}>{label}</span>
                </div>
                <p className="font-display" style={{ margin: "0 0 4px", fontSize: "2rem", fontWeight: 800 }}>{value}</p>
                <p style={{ margin: 0, fontSize: "0.72rem", color: "var(--text-muted)" }}>{sub}</p>
              </motion.div>
            ))}
          </div>

          {/* Charts row */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "16px", marginBottom: "20px" }}>
            {/* Daily bar chart */}
            <motion.div
              className="glass-card"
              initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
              style={{ padding: "24px" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px" }}>
                <BarChart2 size={16} color="var(--accent-emerald)" />
                <h3 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 700 }}>Daily Revenue (7 days)</h3>
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", height: "120px" }}>
                {analytics.daily_breakdown.map((day, i) => {
                  const pct = day.hbar > 0 ? (day.hbar / maxHbar) * 100 : 3;
                  return (
                    <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", height: "100%" }}>
                      <div style={{ flex: 1, display: "flex", alignItems: "flex-end", width: "100%" }}>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${pct}%` }}
                          transition={{ delay: i * 0.06, duration: 0.5 }}
                          style={{
                            width: "100%", borderRadius: "4px 4px 0 0",
                            background: day.hbar > 0
                              ? "linear-gradient(180deg, #10b981, #059669)"
                              : "rgba(255,255,255,0.05)",
                            minHeight: "4px",
                            position: "relative",
                          }}
                          title={`${day.hbar.toFixed(2)} HBAR`}
                        >
                          {day.hbar > 0 && (
                            <div style={{
                              position: "absolute", top: "-20px", left: "50%", transform: "translateX(-50%)",
                              fontSize: "0.58rem", color: "var(--accent-emerald)", fontWeight: 700, whiteSpace: "nowrap",
                            }}>
                              {day.hbar.toFixed(1)}ℏ
                            </div>
                          )}
                        </motion.div>
                      </div>
                      <span style={{ fontSize: "0.58rem", color: "var(--text-muted)", textAlign: "center" }}>
                        {day.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Top identities */}
            <motion.div
              className="glass-card"
              initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}
              style={{ padding: "24px" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
                <TrendingUp size={16} color="var(--accent-purple)" />
                <h3 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 700 }}>Top Identities</h3>
              </div>
              {analytics.top_identities.length === 0 ? (
                <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>No revenue yet</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {analytics.top_identities.map((id, i) => (
                    <div key={id.identity_id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", width: "12px" }}>{i + 1}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>{id.name}</span>
                          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--accent-emerald)" }}>
                            {id.hbar.toFixed(2)} ℏ
                          </span>
                        </div>
                        <div className="score-bar" style={{ height: "3px", marginTop: "3px" }}>
                          <motion.div
                            className="score-fill"
                            initial={{ width: 0 }}
                            animate={{ width: `${(id.hbar / (analytics.top_identities[0]?.hbar || 1)) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Top agents */}
              {analytics.top_agents.length > 0 && (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "16px 0 10px" }}>
                    <Bot size={14} color="#f59e0b" />
                    <h3 style={{ margin: 0, fontSize: "0.85rem", fontWeight: 700 }}>Top Agents</h3>
                  </div>
                  {analytics.top_agents.map((ag, i) => (
                    <div key={ag.agent} style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                      <span style={{ fontSize: "0.75rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "130px" }}>
                        {ag.agent}
                      </span>
                      <span style={{ fontSize: "0.75rem", color: "#f59e0b", fontWeight: 700 }}>{ag.hbar.toFixed(2)} ℏ</span>
                    </div>
                  ))}
                </>
              )}
            </motion.div>
          </div>

          {/* License list */}
          <motion.div className="glass-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ padding: "24px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Key size={16} color="var(--accent-cyan)" />
                <h3 style={{ margin: 0, fontSize: "0.95rem", fontWeight: 700 }}>All Licenses</h3>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <span className="badge badge-green">{licenses.filter(l => l.is_valid).length} active</span>
                <span className="badge badge-red">{licenses.filter(l => !l.is_valid).length} expired/revoked</span>
              </div>
            </div>

            {licenses.length === 0 ? (
              <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
                <Key size={28} style={{ margin: "0 auto 8px", opacity: 0.3 }} />
                <p style={{ margin: 0, fontSize: "0.85rem" }}>No licenses issued yet</p>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                      {["Token", "Identity", "Agent", "Paid", "Expires", "Uses", "Status", ""].map(h => (
                        <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontSize: "0.65rem", color: "var(--text-muted)", letterSpacing: "0.07em", textTransform: "uppercase", fontWeight: 600 }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {licenses.map((lic, i) => (
                      <motion.tr
                        key={lic.token}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.03 }}
                        style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}
                      >
                        <td style={{ padding: "10px", fontSize: "0.65rem" }}>
                          <span className="hash-text">{lic.token.slice(0, 12)}...</span>
                        </td>
                        <td style={{ padding: "10px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                            <span style={{ color: "var(--accent-purple)" }}>{TYPE_ICONS[lic.identity_type || ""] || <Mic size={13} />}</span>
                            <span style={{ fontSize: "0.78rem" }}>{lic.identity_name}</span>
                          </div>
                        </td>
                        <td style={{ padding: "10px", fontSize: "0.75rem", color: "var(--text-secondary)", maxWidth: "120px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {lic.agent_name}
                        </td>
                        <td style={{ padding: "10px", fontSize: "0.78rem", fontWeight: 700, color: "var(--accent-emerald)" }}>
                          {lic.amount_hbar} ℏ
                        </td>
                        <td style={{ padding: "10px", fontSize: "0.72rem", color: lic.is_expired ? "#ef4444" : "var(--text-secondary)" }}>
                          {lic.is_expired ? "Expired" : `${lic.hours_remaining}h left`}
                        </td>
                        <td style={{ padding: "10px", fontSize: "0.75rem" }}>
                          {lic.use_count}{lic.max_uses ? `/${lic.max_uses}` : ""}
                        </td>
                        <td style={{ padding: "10px" }}>
                          <span className={`badge ${lic.is_valid ? "badge-green" : lic.is_revoked ? "badge-red" : "badge-amber"}`}>
                            {lic.is_revoked ? "REVOKED" : lic.is_expired ? "EXPIRED" : "ACTIVE"}
                          </span>
                        </td>
                        <td style={{ padding: "10px" }}>
                          {lic.is_valid && (
                            <button
                              onClick={() => handleRevoke(lic.token)}
                              disabled={revoking === lic.token}
                              style={{
                                padding: "4px 9px", borderRadius: "5px", fontSize: "0.68rem",
                                background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
                                color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", gap: "3px",
                              }}
                            >
                              {revoking === lic.token
                                ? <RefreshCw size={10} style={{ animation: "spin 1s linear infinite" }} />
                                : <Shield size={10} />}
                              Revoke
                            </button>
                          )}
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        </>
      )}
    </div>
  );
}
