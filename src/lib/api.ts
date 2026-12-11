import type {
  AuthSession,
  ConversationThread,
  Customer,
  DashboardSummary,
  Merchant,
  Order,
  OrderStatus,
  OrderWithRelations,
  ReportsSummary,
  RolePermissionMatrix,
  Store,
  StorePlatform,
  User,
  UserRole,
  WhatsAppTemplate,
} from '../../shared/types.ts';

const ACCESS_TOKEN_KEY = 'akkedha_access_token';
const REFRESH_TOKEN_KEY = 'akkedha_refresh_token';

export function getStoredTokens(): { accessToken: string | null; refreshToken: string | null } {
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearStoredTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const { accessToken, refreshToken } = getStoredTokens();
  const headers = new Headers(init.headers);
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`/api${path}`, { ...init, headers });

  if (res.status === 401 && retry && refreshToken) {
    const refreshRes = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (refreshRes.ok) {
      const refreshed = (await refreshRes.json()) as {
        accessToken: string;
        refreshToken: string;
      };
      setStoredTokens(refreshed.accessToken, refreshed.refreshToken);
      return request<T>(path, init, false);
    }
    clearStoredTokens();
  }

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || 'حدث خطأ أثناء الاتصال بالخادم');
  }
  return data;
}

export interface AuthMeResponse {
  user: User;
  merchant: Merchant;
  permissions: RolePermissionMatrix;
}

export interface LoginResponse extends AuthSession {
  permissions: RolePermissionMatrix;
}

export interface CustomerWithOrders extends Customer {
  orders: Order[];
}

export interface SettingsResponse {
  merchant: Merchant;
  store: Store;
  templates: WhatsAppTemplate[];
  team: User[];
  whatsappConfigured: boolean;
  whatsappVerifyTokenConfigured: boolean;
}

export const api = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  demoLogin: (role: UserRole) =>
    request<LoginResponse>('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  me: () => request<AuthMeResponse>('/auth/me'),

  getDashboard: () => request<DashboardSummary>('/dashboard'),

  getOrders: (params?: { status?: string; search?: string; sort?: 'oldest' | 'newest' }) => {
    const q = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    if (params?.sort) q.set('sort', params.sort);
    const qs = q.toString();
    return request<{ orders: OrderWithRelations[] }>(`/orders${qs ? `?${qs}` : ''}`);
  },

  getOrder: (id: string) => request<{ order: OrderWithRelations }>(`/orders/${id}`),

  createOrder: (payload: {
    customerName: string;
    phone: string;
    productName: string;
    totalAmountTnd: number;
    city: string;
    address: string;
    merchantNotes?: string;
    source?: StorePlatform;
  }) =>
    request<{ order: OrderWithRelations }>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOrderStatus: (id: string, status: OrderStatus, reason?: string) =>
    request<{ order: OrderWithRelations }>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, reason }),
    }),

  updateOrderNotes: (id: string, merchantNotes: string) =>
    request<{ order: OrderWithRelations }>(`/orders/${id}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ merchantNotes }),
    }),

  triggerReminder: (id: string) =>
    request<{ order: OrderWithRelations }>(`/orders/${id}/trigger-reminder`, {
      method: 'POST',
    }),

  softDeleteOrder: (id: string) =>
    request<{ ok: boolean }>(`/orders/${id}`, { method: 'DELETE' }),

  getConversations: () => request<{ conversations: ConversationThread[] }>('/conversations'),

  sendMessage: (orderId: string, body: string) =>
    request<{ order: OrderWithRelations }>(`/conversations/${orderId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  simulateCustomerReply: (orderId: string, body: string) =>
    request<{ order: OrderWithRelations; detectedIntent: OrderStatus | null }>(
      `/conversations/${orderId}/simulate-reply`,
      {
        method: 'POST',
        body: JSON.stringify({ body }),
      },
    ),

  getCustomers: () => request<{ customers: CustomerWithOrders[] }>('/customers'),

  softDeleteCustomer: (id: string) =>
    request<{ ok: boolean }>(`/customers/${id}`, { method: 'DELETE' }),

  getSettings: () => request<SettingsResponse>('/settings'),

  updateSettings: (payload: {
    storeName: string;
    city: string;
    whatsappPhone: string;
    platform: StorePlatform;
    returnShippingCostTnd: number;
    reminder2DelayMinutes: number;
    reminder3DelayMinutes: number;
  }) =>
    request<{ merchant: Merchant; store: Store }>('/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  uploadLogo: (dataUrl: string) =>
    request<{ store: Store }>('/settings/logo', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    }),

  regenerateWebhook: () =>
    request<{ store: Store }>('/settings/regenerate-webhook', {
      method: 'POST',
    }),

  testTemplate: (payload: { step: 1 | 2 | 3; bodyDarija: string; testPhone: string }) =>
    request<{ ok: boolean; renderedPreview: string; deliveryStatus: string; mode: string }>(
      '/settings/templates/test',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  saveTemplate: (payload: {
    step: 1 | 2 | 3;
    title: string;
    bodyDarija: string;
    previewConfirmed: true;
  }) =>
    request<{ template: WhatsAppTemplate }>('/settings/templates', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  addTeamMember: (payload: { name: string; email: string; password: string; role: UserRole }) =>
    request<{ member: User }>('/settings/team', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateTeamMember: (id: string, payload: { role?: UserRole; active?: boolean }) =>
    request<{ member: User }>(`/settings/team/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getReports: () => request<ReportsSummary>('/reports'),
};
