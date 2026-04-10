"use client";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Mic, User, DollarSign, CheckCircle, Loader2, Sparkles } from "lucide-react";
import { registerIdentity, Identity } from "@/lib/api";
import toast from "react-hot-toast";

interface RegisterFormProps {
  onSuccess: (identity: Identity) => void;
}

export default function RegisterForm({ onSuccess }: RegisterFormProps) {
  const [step, setStep] = useState<"form" | "processing" | "success">("form");
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<Identity | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    owner_name: "",
    owner_id: "",
    identity_type: "voice",
    price_hbar: "1.0",
  });

  const handleFiles = (files: FileList | null) => {
    if (!files?.length) return;
    setFileName(files[0].name);
  };

  const handleSubmit = async () => {
    if (!form.owner_name || !form.owner_id) {
      toast.error("Please fill in your name and wallet ID");
      return;
    }

    setStep("processing");
    const data = new FormData();
    data.append("owner_name", form.owner_name);
    data.append("owner_id", form.owner_id);
    data.append("identity_type", form.identity_type);
    data.append("price_hbar", form.price_hbar);
    if (fileRef.current?.files?.[0]) {
      data.append("file", fileRef.current.files[0]);
    }

    try {
      const identity = await registerIdentity(data);
      setResult(identity);
      setStep("success");
      onSuccess(identity);
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Registration failed");
      setStep("form");
    }
  };

  const reset = () => {
    setStep("form");
    setFileName(null);
    setResult(null);
    setForm({ owner_name: "", owner_id: "", identity_type: "voice", price_hbar: "1.0" });
  };

  return (
    <div className="glass-card" style={{ padding: "32px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
        <div style={{
          width: "40px", height: "40px", borderRadius: "12px",
          background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <User size={20} color="#fff" />
        </div>
        <div>
          <h2 className="font-display" style={{ fontSize: "1.2rem", fontWeight: 700, margin: 0 }}>
            Register Identity
          </h2>
          <p style={{ margin: 0, fontSize: "0.8rem", color: "var(--text-muted)" }}>
            Tokenize your voice or persona
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {step === "form" && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            style={{ display: "flex", flexDirection: "column", gap: "16px" }}
          >
            {/* Upload zone */}
            <div
              className={`upload-zone ${dragging ? "dragging" : ""}`}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                accept="audio/*,.wav,.mp3,.ogg,.m4a,.flac"
                style={{ display: "none" }}
                onChange={e => handleFiles(e.target.files)}
              />
              <Mic size={28} color="var(--accent-purple)" style={{ marginBottom: "8px" }} />
              {fileName ? (
                <div>
                  <p style={{ margin: "0 0 4px", fontWeight: 600, color: "var(--accent-cyan)" }}>
                    ✓ {fileName}
                  </p>
                  <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Click to change file
                  </p>
                </div>
              ) : (
                <div>
                  <p style={{ margin: "0 0 4px", fontWeight: 600 }}>Drop voice sample here</p>
                  <p style={{ margin: 0, fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    WAV, MP3, OGG — or skip for demo mode
                  </p>
                </div>
              )}
            </div>

            {/* Form fields */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                  Your Name *
                </label>
                <input
                  className="input-field"
                  placeholder="e.g. Alex Rivera"
                  value={form.owner_name}
                  onChange={e => setForm(f => ({ ...f, owner_name: e.target.value }))}
                />
              </div>
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                  Wallet / Owner ID *
                </label>
                <input
                  className="input-field"
                  placeholder="e.g. 0.0.123456"
                  value={form.owner_id}
                  onChange={e => setForm(f => ({ ...f, owner_id: e.target.value }))}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                  Identity Type
                </label>
                <select
                  className="input-field"
                  value={form.identity_type}
                  onChange={e => setForm(f => ({ ...f, identity_type: e.target.value }))}
                  style={{ cursor: "pointer" }}
                >
                  <option value="voice">🎙️ Voice</option>
                  <option value="face">👤 Face</option>
                  <option value="text">📝 Text Style</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: "0.75rem", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                  Price (HBAR per use)
                </label>
                <input
                  className="input-field"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={form.price_hbar}
                  onChange={e => setForm(f => ({ ...f, price_hbar: e.target.value }))}
                />
              </div>
            </div>

            <button className="btn-primary" onClick={handleSubmit} style={{ width: "100%", padding: "13px" }}>
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                <Sparkles size={16} />
                Register Identity on-chain
              </span>
            </button>
          </motion.div>
        )}

        {step === "processing" && (
          <motion.div
            key="processing"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            style={{ textAlign: "center", padding: "40px 0" }}
          >
            <Loader2 size={40} color="var(--accent-purple)" style={{ animation: "spin 1s linear infinite", margin: "0 auto 16px" }} />
            <p style={{ fontWeight: 600, marginBottom: "8px" }}>Processing Identity...</p>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
              Generating embedding hash → anchoring to Hedera TESTNET
            </p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </motion.div>
        )}

        {step === "success" && result && (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: "center" }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              style={{ marginBottom: "16px" }}
            >
              <CheckCircle size={52} color="var(--accent-emerald)" style={{ margin: "0 auto" }} />
            </motion.div>
            <h3 style={{ fontWeight: 700, marginBottom: "8px" }}>Identity Registered! 🎉</h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "20px" }}>
              Your identity is now a programmable asset
            </p>
            <div style={{
              background: "rgba(16,185,129,0.05)",
              border: "1px solid rgba(16,185,129,0.2)",
              borderRadius: "10px",
              padding: "16px",
              textAlign: "left",
              marginBottom: "20px",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>Identity ID</span>
                <span style={{ fontWeight: 600 }}>#{result.id}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>Price</span>
                <span style={{ fontWeight: 600, color: "var(--accent-emerald)" }}>{result.price_hbar} HBAR</span>
              </div>
              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>Hash</span>
                <div className="hash-text" style={{ marginTop: "4px", wordBreak: "break-all" }}>
                  {result.identity_hash}
                </div>
              </div>
            </div>
            <button className="btn-ghost" onClick={reset} style={{ width: "100%" }}>
              Register Another
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
