import type {
  AdminOverviewResponse,
  AuthResponse,
  BookingRecord,
  ChannelConfig,
  ChatConsultRequest,
  ChatConsultResponse,
  ChatMessage,
  HotelDatasetProfile,
  HotelState,
  PublicHotelOfferResponse,
  RmsDecision,
  ScenarioPresetId,
  SeasonalAdvisorResponse,
  SimulationRequest,
  SimulationResponse,
  SyncLogEntry,
  TestScenariosResponse,
  UserAccount,
} from '../shared/types/rms';

const API_BASE = '/api/v1';
const TOKEN_KEY = 'stayyield_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init?.headers ?? {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  // Auth
  login(email: string, password: string): Promise<AuthResponse> {
    return request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  },

  registerCustomer(payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthResponse> {
    return request('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  getMe(): Promise<UserAccount> {
    return request('/auth/me');
  },

  logout(): Promise<{ ok: boolean }> {
    return request('/auth/logout', { method: 'POST' });
  },

  // Datasets
  listDatasets(): Promise<{
    active_dataset_id: string;
    datasets: HotelDatasetProfile[];
  }> {
    return request('/datasets');
  },

  getPublicHotelOffers(
    datasetId: string,
    checkIn?: string,
    checkOut?: string,
    roomType?: 'superior' | 'deluxe' | 'suite',
  ): Promise<PublicHotelOfferResponse> {
    const params = new URLSearchParams();
    if (checkIn) params.set('check_in', checkIn);
    if (checkOut) params.set('check_out', checkOut);
    if (roomType) params.set('room_type', roomType);
    const qs = params.toString();
    return request(
      `/datasets/${encodeURIComponent(datasetId)}/public-offers${qs ? `?${qs}` : ''}`,
    );
  },

  activateDataset(datasetId: string): Promise<HotelDatasetProfile> {
    return request(`/datasets/${encodeURIComponent(datasetId)}/activate`, {
      method: 'POST',
    });
  },

  uploadDatasetCsv(formData: FormData): Promise<HotelDatasetProfile> {
    return request('/datasets/upload', {
      method: 'POST',
      body: formData,
    });
  },

  deleteDataset(datasetId: string): Promise<{ ok: boolean; active_dataset_id: string }> {
    return request(`/datasets/${encodeURIComponent(datasetId)}`, {
      method: 'DELETE',
    });
  },

  // PMS / RMS / Channel Manager (Owner & Admin)
  getPmsState(): Promise<{ state: HotelState; decision: RmsDecision }> {
    return request('/pms/state');
  },

  patchPmsState(
    patch: Partial<
      Pick<
        HotelState,
        | 'remaining_rooms'
        | 'days_left'
        | 'demand_scale'
        | 'elasticity'
        | 'occupancy_bias'
        | 'active_policy'
      >
    >,
  ): Promise<{ state: HotelState; decision: RmsDecision }> {
    return request('/pms/state', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  },

  applyPmsPreset(
    preset: ScenarioPresetId,
  ): Promise<{ state: HotelState; decision: RmsDecision }> {
    return request('/pms/preset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preset }),
    });
  },

  getPmsScenarios(): Promise<TestScenariosResponse> {
    return request('/pms/scenarios');
  },

  getSeasonalAdvisor(params?: {
    month?: number;
    target_date?: string;
  }): Promise<SeasonalAdvisorResponse> {
    const qs = new URLSearchParams();
    if (params?.month) qs.set('month', String(params.month));
    if (params?.target_date) qs.set('target_date', params.target_date);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/rms/seasonal-advisor${suffix}`);
  },

  advanceDay(): Promise<{ state: HotelState; decision: RmsDecision }> {
    return request('/pms/advance-day', { method: 'POST' });
  },

  resetPms(): Promise<{ state: HotelState; decision: RmsDecision }> {
    return request('/pms/reset', { method: 'POST' });
  },

  listChannels(): Promise<ChannelConfig[]> {
    return request('/channel-manager/channels');
  },

  listBookings(): Promise<BookingRecord[]> {
    return request('/bookings');
  },

  listMyBookings(): Promise<BookingRecord[]> {
    return request('/bookings/my');
  },

  createBooking(payload: {
    channel_id: string;
    guest_name: string;
    rooms: number;
    dataset_id?: string;
    check_in?: string;
    check_out?: string;
    adults?: number;
    children?: number;
    is_business_trip?: boolean;
    room_type?: 'superior' | 'deluxe' | 'suite';
  }): Promise<{
    booking: BookingRecord;
    state: HotelState;
    decision: RmsDecision;
  }> {
    return request('/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  cancelBooking(bookingId: string): Promise<{ ok: boolean }> {
    return request(`/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'DELETE',
    });
  },

  createRandomBooking(): Promise<{
    booking: BookingRecord;
    state: HotelState;
    decision: RmsDecision;
  }> {
    return request('/bookings/random', { method: 'POST' });
  },

  listSyncLogs(): Promise<SyncLogEntry[]> {
    return request('/channel-manager/logs');
  },

  triggerSync(trigger = 'Đồng bộ thủ công'): Promise<SyncLogEntry> {
    return request('/channel-manager/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trigger }),
    });
  },

  runSimulation(req: SimulationRequest): Promise<SimulationResponse> {
    return request('/simulations/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
  },

  // Admin
  getAdminOverview(): Promise<AdminOverviewResponse> {
    return request('/admin/overview');
  },

  getAdminUsers(): Promise<UserAccount[]> {
    return request('/admin/users');
  },

  getAdminAudit(): Promise<{
    bookings: BookingRecord[];
    sync_logs: SyncLogEntry[];
  }> {
    return request('/admin/audit');
  },

  // Customer Concierge Chat
  getChatHistory(): Promise<ChatMessage[]> {
    return request('/chat/history');
  },

  sendChatMessage(payload: ChatConsultRequest): Promise<ChatConsultResponse> {
    return request('/chat/consult', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  },

  clearChatHistory(): Promise<ChatMessage[]> {
    return request('/chat/history', { method: 'DELETE' });
  },
};
