"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot, Zap, CheckCircle, XCircle, Loader2, Activity,
  DollarSign, Hash, ExternalLink, Users, BarChart3,
  ChevronDown, ChevronUp, Shield
} from "lucide-react";
import {
  submitAgentRequest, submitBatchRequest,
  AgentRequestResult, BatchResult, Identity
} from "@/lib/api";
import toast from "react-hot-toast";

interface AgentSimulatorProps {
  identities: Identity[];
  onComplete: () => void;
}

const AGENT_NAMES = [
  "Aria-v2 (ElevenLabs Agent)",
  "SynthVoice-GPT",
  "CloneAI Assistant",
  "MetaVoice-3",
  "VocalMind AI",
  "DeepFake Studio v4",
  "StyleGPT Writer",
  "NeuralVox Pro",
];

type Mode = "single" | "batch";
type SimState = "idle" | "running" | "done";

export default function AgentSimulator({ identities, onComplete }: AgentSimulatorProps) {
  const [mode, setMode] = useState<Mode>("single");
  const [selectedIdentityId, setSelectedIdentityId] = useState<string>(identities[0]?.id?.toString() ?? "");
  const [agentName, setAgentName] = useState(AGENT_NAMES[0]);
  const [batchCount, setBatchCount] = useState(4);
  const [simState, setSimState] = useState<SimState>("idle");
  const [stepLog, setStepLog] = useState<string[]>([]);
  const [singleResult, setSingleResult] = useState<AgentRequestResult | null>(null);
  const [batchResult, setBatchResult] = useState<BatchResult | null>(null);

  // sync identityId when identities load
  useEffect(() => {
    if (identities.length && !selectedIdentityId) {
      setSelectedIdentityId(identities[0].id.toString());
    }
  }, [identities]);

  const addLog = (msg: string) => setStepLog(prev => [...prev, msg]);

  const runSingle = async () => {
    if (!selectedIdentityId) { toast.error("Select an identity first"); return; }
    setStepLog([]); setSingleResult(null); setSimState("running");

    addLog(`🤖 Agent "${agentName}" initiating request...`);
    await sleep(500);
    addLog("🔍 Scanning identity registry...");
    await sleep(600);
    addLog("🧠 Running embedding similarity check...");
    setSimState("running");
    await sleep(700);
    addLog("📡 Submitting to Hedera TESTNET...");

    try {
      const res = await submitAgentRequest(agentName, parseInt(selectedIdentityId));
      setSingleResult(res);
      if (res.license_granted) {
        addLog(`✅ Match: ${(res.match_score * 100).toFixed(1)}% (threshold: ${((res as any).threshold_used * 100 || 85).toFixed(0)}%)`);
        addLog(`💸 TX confirmed: ${res.transaction?.tx_id?.slice(0, 28)}...`);
        addLog("🔐 License granted — usage authorized");
        toast.success("License granted!");
      } else {
        addLog(`⚠️ ${res.reason}`);
        toast.error("License rejected");
      }
    } catch (e: any) {
      addLog("❌ " + (e?.message || "Request failed"));
      toast.error("Simulation failed");
    }
    setSimState("done");
    onComplete();
  };

  const runBatch = async () => {
    if (!selectedIdentityId) { toast.error("Select an identity first"); return; }
    setStepLog([]); setBatchResult(null); setSimState("running");

    addLog(`⚡ Batch mode: ${batchCount} agents simultaneously`);
    await sleep(400);
    addLog("🤖 Agents queuing requests...");
    await sleep(500);
    addLog("📡 All requests submitted to Hedera TESTNET...");

    try {
      const res = await submitBatchRequest(parseInt(selectedIdentityId), batchCount);
      setBatchResult(res);
      addLog(`✅ ${res.granted}/${res.agents_count} licenses granted`);
      addLog(`💰 Total HBAR collected: ${res.total_hbar.toFixed(2)}`);
      res.results.forEach(r => {
        const icon = r.license_granted ? "✅" : "❌";
        addLog(`${icon} ${r.agent.slice(0, 22)}: ${(r.match_score * 100).toFixed(0)}% match`);
      });
      toast.success(`${res.granted}/${res.agents_count} licenses granted!`);
    } catch (e: any) {
      addLog("❌ Batch failed: " + (e?.message || "Unknown error"));
      toast.error("Batch failed");
    }
    setSimState("done");
    onComplete();
  };

  const reset = () => { setSimState("idle"); setSingleResult(null); setBatchResult(null); setStepLog([]); };

  return (
    <div className="glass-card" style={{ padding: "28px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
        <div style={{
          width: "40px", height: "40px", borderRadius: "12px",
          background: "linear-gradient(135deg, #f59e0b, #ef4444)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Bot size={20} color="#fff" />
        </div>
        <div>
          <h2 className="font-display" style={{ fontSize: "1.1rem", fontWeight: 700, margin: 0 }}>
            Agent Request Simulator
          </h2>
          <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-muted)" }}>
            AI agents request permission to use identities
          </p>
        </div>
      </div>

      {/* Mode tabs */}
      {simState === "idle" && (
        <div style={{
          display: "flex", gap: "4px", marginBottom: "16px",
          background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-subtle)",
          borderRadius: "8px", padding: "3px",
        }}>
          {[
            { id: "single" as Mode, label: "Single Agent", icon: <Bot size={12} /> },
            { id: "batch" as Mode, label: "Batch / Stress Test", icon: <Users size={12} /> },
          ].map(({ id, label, icon }) => (
            <button key={id} onClick={() => setMode(id)} style={{
              flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "5px",
              padding: "7px 10px", borderRadius: "6px", fontSize: "0.78rem", fontWeight: 500,
              border: "none", cursor: "pointer",
              background: mode === id ? "linear-gradient(135deg, #f59e0b, #ef4444)" : "transparent",
              color: mode === id ? "#fff" : "var(--text-secondary)",
              transition: "all 0.2s",
            }}>
              {icon} {label}
            </button>
          ))}
        </div>
      )}

      {/* Config — idle */}
      {simState === "idle" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {/* Identity picker */}
          <div>
            <label style={{ fontSize: "0.72rem", color: "var(--text-secondary)", display: "block", marginBottom: "5px" }}>
              Target Identity
            </label>
            <select className="input-field" value={selectedIdentityId} onChange={e => setSelectedIdentityId(e.target.value)}>
              {identities.map(i => (
                <option key={i.id} value={i.id}>
                  #{i.id} — {i.owner_name} ({i.identity_type}) · {i.price_hbar} HBAR
                </option>
              ))}
            </select>
          </div>

          {mode === "single" ? (
            <div>
              <label style={{ fontSize: "0.72rem", color: "var(--text-secondary)", display: "block", marginBottom: "5px" }}>
                AI Agent
              </label>
              <select className="input-field" value={agentName} onChange={e => setAgentName(e.target.value)}>
                {AGENT_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          ) : (
            <div>
              <label style={{ fontSize: "0.72rem", color: "var(--text-secondary)", display: "block", marginBottom: "5px" }}>
                Number of Simultaneous Agents: <strong style={{ color: "#f59e0b" }}>{batchCount}</strong>
              </label>
              <input
                type="range" min={2} max={8} value={batchCount}
                onChange={e => setBatchCount(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#f59e0b" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.65rem", color: "var(--text-muted)", marginTop: "2px" }}>
                <span>2</span><span>8</span>
              </div>
            </div>
          )}

          <button
            className={mode === "batch" ? "btn-primary" : "btn-success"}
            onClick={mode === "single" ? runSingle : runBatch}
            disabled={!identities.length}
            style={{ width: "100%", padding: "12px" }}
          >
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "7px" }}>
              {mode === "batch" ? <Users size={15} /> : <Zap size={15} />}
              {mode === "batch" ? `Stress Test — ${batchCount} Agents` : "Run Agent Simulation"}
            </span>
          </button>
        </div>
      )}

      {/* Running */}
      {simState === "running" && (
        <div>
          <div style={{
            background: "rgba(0,0,0,0.3)", borderRadius: "10px", padding: "14px",
            fontFamily: "'JetBrains Mono', monospace", fontSize: "0.76rem",
            color: "var(--accent-cyan)", minHeight: "110px", marginBottom: "14px",
          }}>
            {stepLog.map((log, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                style={{ marginBottom: "3px" }}>{log}</motion.div>
            ))}
            <span style={{ animation: "blink 1s infinite" }}>▋</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", color: "var(--text-muted)", fontSize: "0.8rem" }}>
            <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />
            Processing on Hedera TESTNET...
          </div>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}`}</style>
        </div>
      )}

      {/* Done — single */}
      {simState === "done" && singleResult && (
        <SingleResult result={singleResult} log={stepLog} onReset={reset} />
      )}

      {/* Done — batch */}
      {simState === "done" && batchResult && (
        <BatchResultView result={batchResult} log={stepLog} onReset={reset} />
      )}
    </div>
  );
}

// ── Single result display ──────────────────────────────────
function SingleResult({ result, log, onReset }: { result: AgentRequestResult; log: string[]; onReset: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div style={{
        background: "rgba(0,0,0,0.25)", borderRadius: "8px", padding: "10px 14px",
        fontFamily: "'JetBrains Mono', monospace", fontSize: "0.73rem", color: "var(--accent-cyan)",
        marginBottom: "12px",
      }}>
        {log.map((l, i) => <div key={i} style={{ marginBottom: "2px" }}>{l}</div>)}
      </div>
      <div style={{
        background: result.license_granted ? "rgba(16,185,129,0.05)" : "rgba(239,68,68,0.05)",
        border: `1px solid ${result.license_granted ? "rgba(16,185,129,0.25)" : "rgba(239,68,68,0.25)"}`,
        borderRadius: "10px", padding: "16px", marginBottom: "12px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
          {result.license_granted
            ? <CheckCircle size={20} color="var(--accent-emerald)" />
            : <XCircle size={20} color="#ef4444" />}
          <span style={{ fontWeight: 700 }}>{result.license_granted ? "License Granted" : "License Rejected"}</span>
          <span className={`badge ${result.license_granted ? "badge-green" : "badge-red"}`}>
            {result.license_granted ? "AUTHORIZED" : "DENIED"}
          </span>
        </div>
        {/* Score bar */}
        <div style={{ marginBottom: "10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "3px" }}>
            <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
              <Activity size={11} style={{ display: "inline" }} /> Match Score
            </span>
            <span style={{ fontSize: "0.8rem", fontWeight: 600 }}>{(result.match_score * 100).toFixed(1)}%</span>
          </div>
          <div className="score-bar">
            <motion.div className="score-fill" initial={{ width: 0 }} animate={{ width: `${result.match_score * 100}%` }} />
          </div>
        </div>
        {/* TX details */}
        {result.transaction && (
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Paid</span>
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--accent-emerald)" }}>
                {result.transaction.amount_hbar} HBAR
              </span>
            </div>
            <div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>TX ID</span>
              <div className="hash-text" style={{ wordBreak: "break-all", fontSize: "0.62rem" }}>
                {result.transaction.tx_id}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>From → To</span>
              <span className="hash-text" style={{ fontSize: "0.62rem" }}>
                {result.transaction.from_account} → {result.transaction.to_account}
              </span>
            </div>
            {result.transaction.hashscan_url && (
              <a href={result.transaction.hashscan_url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                <button className="btn-ghost" style={{ width: "100%", padding: "6px", fontSize: "0.73rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                  <ExternalLink size={11} /> View on HashScan
                </button>
              </a>
            )}
          </div>
        )}
        {!result.license_granted && (
          <p style={{ margin: "8px 0 0", fontSize: "0.78rem", color: "var(--text-secondary)" }}>{result.reason}</p>
        )}
      </div>
      <button className="btn-ghost" onClick={onReset} style={{ width: "100%" }}>Run Another</button>
    </motion.div>
  );
}

// ── Batch result display ───────────────────────────────────
function BatchResultView({ result, log, onReset }: { result: BatchResult; log: string[]; onReset: () => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div style={{
        background: "rgba(0,0,0,0.25)", borderRadius: "8px", padding: "10px 14px",
        fontFamily: "'JetBrains Mono', monospace", fontSize: "0.73rem", color: "var(--accent-cyan)",
        marginBottom: "12px",
      }}>
        {log.map((l, i) => <div key={i} style={{ marginBottom: "2px" }}>{l}</div>)}
      </div>

      {/* Summary banner */}
      <div style={{
        background: "rgba(139,92,246,0.07)", border: "1px solid rgba(139,92,246,0.2)",
        borderRadius: "10px", padding: "16px", marginBottom: "12px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
          <BarChart3 size={18} color="var(--accent-purple)" />
          <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>
            Batch Complete — {result.identity_name}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginBottom: "14px" }}>
          {[
            { label: "Granted", value: result.granted, color: "var(--accent-emerald)" },
            { label: "Rejected", value: result.rejected, color: "#ef4444" },
            { label: "HBAR in", value: `${result.total_hbar.toFixed(2)}`, color: "#f59e0b" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ background: "rgba(0,0,0,0.2)", borderRadius: "7px", padding: "8px 10px", textAlign: "center" }}>
              <p style={{ margin: "0 0 2px", fontSize: "0.65rem", color: "var(--text-muted)" }}>{label}</p>
              <p style={{ margin: 0, fontWeight: 700, fontSize: "1.1rem", color }}>{value}</p>
            </div>
          ))}
        </div>

        {/* per-agent results */}
        <button
          onClick={() => setExpanded(e => !e)}
          style={{
            width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
            background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer",
            fontSize: "0.75rem", padding: "4px 0",
          }}
        >
          <span>Agent breakdown ({result.results.length})</span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              style={{ overflow: "hidden" }}
            >
              <div style={{ marginTop: "8px", display: "flex", flexDirection: "column", gap: "6px" }}>
                {result.results.map((r, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    style={{
                      display: "flex", alignItems: "center", gap: "8px",
                      padding: "8px 10px", borderRadius: "7px",
                      background: r.license_granted ? "rgba(16,185,129,0.06)" : "rgba(239,68,68,0.06)",
                      border: `1px solid ${r.license_granted ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)"}`,
                    }}
                  >
                    {r.license_granted ? <CheckCircle size={13} color="var(--accent-emerald)" /> : <XCircle size={13} color="#ef4444" />}
                    <span style={{ flex: 1, fontSize: "0.75rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {r.agent}
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)", flexShrink: 0 }}>
                      {(r.match_score * 100).toFixed(0)}%
                    </span>
                    {r.license_granted && (
                      <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--accent-emerald)", flexShrink: 0 }}>
                        +{r.amount_hbar} ℏ
                      </span>
                    )}
                    {r.hashscan_url && (
                      <a href={r.hashscan_url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={11} color="var(--text-muted)" />
                      </a>
                    )}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <button className="btn-ghost" onClick={onReset} style={{ width: "100%" }}>Run Another</button>
    </motion.div>
  );
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }
