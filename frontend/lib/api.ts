import axios from "axios";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  timeout: 30000,
});

// ── Types ──────────────────────────────────────────────
export interface Identity {
  id: number;
  owner_name: string;
  owner_id: string;
  identity_type: string;
  identity_hash: string;
  identity_hash_full?: string;
  price_hbar: number;
  created_at: string;
  is_active?: boolean;
  usage_count?: number;
  file_name?: string | null;
  anchor_tx_id?: string | null;
  anchor_timestamp?: string | null;
  anchor_hashscan_url?: string | null;
  hedera_account?: string;
}

export interface Transaction {
  id: number;
  tx_id: string;
  payer_agent: string;
  owner_id: string;
  identity_id: number;
  amount_hbar: number;
  status: string;
  license_granted: boolean;
  match_score: number;
  timestamp: string;
  memo: string;
}

export interface AgentRequestResult {
  license_granted: boolean;
  match_score: number;
  matched: boolean;
  reason: string;
  transaction: {
    id: number;
    tx_id: string;
    status: string;
    amount_hbar: number;
    from_account: string;
    to_account: string;
    consensus_timestamp: string;
    timestamp: string;
    hashscan_url: string | null;
  } | null;
}

// ── API calls ──────────────────────────────────────────
export const registerIdentity = async (data: FormData): Promise<Identity> => {
  const res = await api.post("/identities/register", data, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const getIdentities = async (): Promise<Identity[]> => {
  const res = await api.get("/identities/");
  return res.data;
};

export const getIdentity = async (id: number): Promise<Identity> => {
  const res = await api.get(`/identities/${id}`);
  return res.data;
};

export const updateIdentityPrice = async (
  id: number,
  price_hbar: number
): Promise<void> => {
  await api.patch(`/identities/${id}/price`, null, {
    params: { price_hbar },
  });
};

export const submitAgentRequest = async (
  agent_name: string,
  identity_id: number
): Promise<AgentRequestResult> => {
  const res = await api.post("/agent/request", { agent_name, identity_id });
  return res.data;
};

export const submitBatchRequest = async (
  identity_id: number,
  count: number = 3,
  agent_names?: string[]
): Promise<BatchResult> => {
  const res = await api.post("/agent/batch", { identity_id, count, agent_names });
  return res.data;
};

export const getTransactions = async (): Promise<Transaction[]> => {
  const res = await api.get("/transactions/");
  return res.data;
};

export const getAgents = async (): Promise<AgentProfile[]> => {
  const res = await api.get("/agents/");
  return res.data;
};

export const blockAgent = async (agent_name: string, blocked: boolean): Promise<void> => {
  await api.patch(`/agents/${encodeURIComponent(agent_name)}/block`, null, {
    params: { blocked },
  });
};

export const getKnownAgents = async (): Promise<{ name: string; type: string; risk: string }[]> => {
  const res = await api.get("/agent/known");
  return res.data;
};

export const updateIdentityThreshold = async (
  id: number,
  match_threshold: number
): Promise<void> => {
  await api.patch(`/identities/${id}/threshold`, null, { params: { match_threshold } });
};

export const checkHealth = async () => {
  const res = await api.get("/health");
  return res.data;
};

// ── Additional types ──────────────────────────────────────
export interface AgentProfile {
  id: number;
  agent_name: string;
  hedera_account: string;
  agent_type: string;
  total_requests: number;
  approved_requests: number;
  rejected_requests: number;
  approval_rate: number;
  total_hbar_spent: number;
  first_seen: string;
  last_seen: string;
  is_blocked: boolean;
}

export interface BatchResult {
  identity_id: number;
  identity_name: string;
  agents_count: number;
  granted: number;
  rejected: number;
  total_hbar: number;
  results: {
    agent: string;
    license_granted: boolean;
    match_score: number;
    reason: string;
    tx_id: string | null;
    amount_hbar: number;
    hashscan_url: string | null;
  }[];
}

export interface LicenseToken {
  id: number;
  token: string;
  identity_id: number;
  identity_name: string | null;
  identity_type: string | null;
  agent_name: string;
  owner_id: string;
  tx_id: string;
  amount_hbar: number;
  issued_at: string;
  expires_at: string;
  is_expired: boolean;
  is_revoked: boolean;
  is_valid: boolean;
  use_count: number;
  max_uses: number | null;
  seconds_remaining: number;
  hours_remaining: number;
}

export interface RevenueAnalytics {
  total_hbar_earned: number;
  total_licenses_issued: number;
  active_licenses_now: number;
  daily_breakdown: { date: string; hbar: number; licenses: number }[];
  top_identities: { identity_id: number; name: string; type: string; hbar: number; licenses: number }[];
  top_agents: { agent: string; hbar: number; licenses: number }[];
}

// ── License API calls ─────────────────────────────────────
export const getLicenses = async (params?: {
  owner_id?: string;
  identity_id?: number;
  valid_only?: boolean;
}): Promise<LicenseToken[]> => {
  const res = await api.get("/licenses/", { params });
  return res.data;
};

export const verifyLicense = async (
  token: string,
  agent_name?: string
): Promise<{ valid: boolean; reason: string; [key: string]: any }> => {
  const res = await api.post("/licenses/verify", { token, agent_name });
  return res.data;
};

export const revokeLicense = async (token: string): Promise<void> => {
  await api.post(`/licenses/${token}/revoke`);
};

export const getRevenueAnalytics = async (): Promise<RevenueAnalytics> => {
  const res = await api.get("/licenses/analytics/revenue");
  return res.data;
};

export default api;
