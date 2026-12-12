export interface ScrySdkConfig {
  baseUrl: string;
  apiKey?: string;
  bearerToken?: string;
}

export class ScryClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly bearerToken?: string;

  constructor(config: ScrySdkConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.apiKey = config.apiKey;
    this.bearerToken = config.bearerToken;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this.apiKey) headers['x-api-key'] = this.apiKey;
    if (this.bearerToken) headers['Authorization'] = `Bearer ${this.bearerToken}`;
    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json()) as { ok: boolean; data?: T; error?: { message: string } };
    if (!res.ok || !json.ok) {
      throw new Error(json.error?.message || `Scry API error (${res.status})`);
    }
    return json.data as T;
  }

  // Markets
  searchMarkets(q: string) {
    return this.request('GET', `/api/v1/markets/search?q=${encodeURIComponent(q)}`);
  }
  getAsset(id: string) {
    return this.request('GET', `/api/v1/markets/assets/${encodeURIComponent(id)}`);
  }
  getTrendingPools(network = 'solana') {
    return this.request('GET', `/api/v1/markets/pools?network=${encodeURIComponent(network)}`);
  }

  // Research & Council
  createInquiry(payload: Record<string, unknown>) {
    return this.request('POST', '/api/v1/research/inquiries', payload);
  }
  runInquiry(inquiryId: string, sync = false) {
    return this.request('POST', `/api/v1/research/inquiries/${inquiryId}/run${sync ? '?sync=true' : ''}`);
  }
  getRun(runId: string) {
    return this.request('GET', `/api/v1/research/runs/${runId}`);
  }

  // Analysts
  listAnalysts() {
    return this.request('GET', '/api/v1/analysts');
  }
  registerAnalyst(payload: Record<string, unknown>) {
    return this.request('POST', '/api/v1/analysts', payload);
  }

  // Dossiers & Verification
  listDossiers() {
    return this.request('GET', '/api/v1/dossiers');
  }
  getDossier(id: string) {
    return this.request('GET', `/api/v1/dossiers/${id}`);
  }
  publishDossier(id: string, payload?: Record<string, unknown>) {
    return this.request('POST', `/api/v1/dossiers/${id}/publish`, payload ?? {});
  }
  verifyDossier(id: string) {
    return this.request('GET', `/api/v1/dossiers/${id}/verify`);
  }
  reconstructDossier(id: string) {
    return this.request('GET', `/api/v1/dossiers/${id}/reconstruct`);
  }

  // Forecasts & Reputation
  createForecast(payload: Record<string, unknown>) {
    return this.request('POST', '/api/v1/forecasts', payload);
  }
  getRankings() {
    return this.request('GET', '/api/v1/rankings');
  }
}
