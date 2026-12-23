import { Property, PropertyStatus } from '@/types/property';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
).replace(/\/$/, '');

export const AUTH_TOKEN_KEY = 'loistiq_admin_token';
export const AUTH_STORAGE_KEY = 'loistiq_admin_auth';
export const AUTH_USER_KEY = 'loistiq_admin_user';
export const AUTH_CHANGE_EVENT = 'loistiq_admin_auth_change';

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[] | string | null;
}

export class ApiError extends Error {
  status: number;
  errors?: string[] | string | null;

  constructor(message: string, status = 500, errors?: string[] | string | null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function clearAuthOnUnauthorized() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  } catch {
    // ignore storage errors
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | boolean | undefined | null>;
}

function buildUrl(
  endpoint: string,
  query?: Record<string, string | number | boolean | undefined | null>
): string {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = new URL(`${API_BASE_URL}${path}`);

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiEnvelope<T>> {
  const { body, auth = false, query, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(endpoint, query), {
      ...rest,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: rest.cache ?? 'no-store',
    });
  } catch {
    throw new ApiError(
      'Không thể kết nối đến máy chủ API. Vui lòng kiểm tra backend đã khởi chạy chưa.',
      0
    );
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    if (response.status === 401 && auth) {
      clearAuthOnUnauthorized();
    }
    const detail = Array.isArray(payload?.errors)
      ? payload.errors.join(' ')
      : undefined;
    throw new ApiError(
      detail || payload?.message || `Yêu cầu thất bại (HTTP ${response.status}).`,
      response.status,
      payload?.errors
    );
  }

  return payload;
}

// ---------- Types ----------

export interface AuthUserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string | null;
}

export interface PaginatedResult<T> {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  items: T[];
}

export type VIPLeadStatus =
  | 'Mới tiếp nhận'
  | 'Đã liên hệ'
  | 'Đã hẹn ngày xem'
  | 'Thành công'
  | 'Đã hủy';

export interface VIPLeadRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  categoryInterest: string;
  budget: string;
  propertyTitle?: string | null;
  message?: string | null;
  status: VIPLeadStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateLeadPayload {
  name: string;
  phone: string;
  email: string;
  categoryInterest: string;
  budget: string;
  propertyTitle?: string;
  message?: string;
}

export interface NewsletterSubscriberRecord {
  id: string;
  email: string;
  status: string;
  subscribedAt: string;
}

export interface AdminActivityRecord {
  id: string;
  user: string;
  action: string;
  target: string;
  time: string;
  type: 'property' | 'lead' | 'newsletter' | 'system' | string;
  createdAt: string;
}

export interface DistributionStatItem {
  name: string;
  category?: string;
  city?: string;
  count: number;
  valuation: number;
}

export interface DashboardStatsResponse {
  kpi: {
    totalProperties: number;
    exclusiveProperties: number;
    totalValuation: number;
    totalLeads: number;
    newLeads: number;
    totalSubscribers: number;
    totalAdmins: number;
  };
  monthlyChartData: {
    month: string;
    views: number;
    inquiries: number;
    deals: number;
  }[];
  categoryDistribution: DistributionStatItem[];
  cityDistribution: DistributionStatItem[];
  recentActivities: AdminActivityRecord[];
  recentLeads: VIPLeadRecord[];
  adminAccounts: AuthUserResponse[];
}

// ---------- API Modules ----------

export const authApi = {
  async login(email: string, password: string) {
    const res = await apiRequest<{ user: AuthUserResponse; token: string }>(
      '/auth/login',
      {
        method: 'POST',
        body: { email, password },
      }
    );
    return res;
  },

  async getMe() {
    const res = await apiRequest<{ user: AuthUserResponse }>('/auth/me', {
      method: 'GET',
      auth: true,
    });
    return res;
  },
};

export const propertyApi = {
  async getAll(params?: {
    category?: string;
    city?: string;
    status?: string;
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await apiRequest<PaginatedResult<Property>>('/properties', {
      method: 'GET',
      query: params,
    });
    return res.data;
  },

  async getByIdOrSlug(idOrSlug: string) {
    const res = await apiRequest<Property>(
      `/properties/${encodeURIComponent(idOrSlug)}`,
      {
        method: 'GET',
      }
    );
    return res.data;
  },

  async create(payload: Partial<Property>) {
    const res = await apiRequest<Property>('/properties', {
      method: 'POST',
      auth: true,
      body: payload,
    });
    return res;
  },

  async update(id: string, payload: Partial<Property>) {
    const res = await apiRequest<Property>(
      `/properties/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        auth: true,
        body: payload,
      }
    );
    return res;
  },

  async updateStatus(id: string, status: PropertyStatus) {
    const res = await apiRequest<Property>(
      `/properties/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        auth: true,
        body: { status },
      }
    );
    return res;
  },

  async delete(id: string) {
    const res = await apiRequest<null>(
      `/properties/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        auth: true,
      }
    );
    return res;
  },
};

export const leadApi = {
  async create(payload: CreateLeadPayload) {
    const res = await apiRequest<VIPLeadRecord>('/leads', {
      method: 'POST',
      body: payload,
    });
    return res;
  },

  async getAll(params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await apiRequest<PaginatedResult<VIPLeadRecord>>('/leads', {
      method: 'GET',
      auth: true,
      query: params,
    });
    return res.data;
  },

  async updateStatus(id: string, status: VIPLeadStatus) {
    const res = await apiRequest<VIPLeadRecord>(
      `/leads/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        auth: true,
        body: { status },
      }
    );
    return res;
  },
};

export const newsletterApi = {
  async subscribe(email: string) {
    const res = await apiRequest<NewsletterSubscriberRecord>(
      '/newsletter/subscribe',
      {
        method: 'POST',
        body: { email },
      }
    );
    return res;
  },

  async getAll() {
    const res = await apiRequest<NewsletterSubscriberRecord[]>('/newsletter', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },
};

export const dashboardApi = {
  async getStats() {
    const res = await apiRequest<DashboardStatsResponse>('/dashboard/stats', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },
};

export interface UploadedImageResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
}

async function uploadFormData<T>(
  endpoint: string,
  formData: FormData
): Promise<ApiEnvelope<T>> {
  const token = getStoredToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(endpoint), {
      method: 'POST',
      headers,
      body: formData,
    });
  } catch {
    throw new ApiError(
      'Không thể kết nối đến máy chủ upload ảnh. Vui lòng kiểm tra backend.',
      0
    );
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    if (response.status === 401) {
      clearAuthOnUnauthorized();
    }
    throw new ApiError(
      payload?.message || `Upload ảnh thất bại (HTTP ${response.status}).`,
      response.status,
      payload?.errors
    );
  }

  return payload;
}

export const uploadApi = {
  async uploadImage(file: File, folder = 'properties') {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', folder);
    return uploadFormData<UploadedImageResult>('/upload/image', formData);
  },

  async uploadImages(files: File[], folder = 'properties') {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    formData.append('folder', folder);
    return uploadFormData<UploadedImageResult[]>('/upload/images', formData);
  },

  async deleteImage(publicId: string) {
    return apiRequest<unknown>('/upload/image', {
      method: 'DELETE',
      auth: true,
      body: { publicId },
    });
  },
};
