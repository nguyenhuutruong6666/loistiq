import {
  authApi,
  ApiError,
  AUTH_TOKEN_KEY,
  AUTH_STORAGE_KEY,
  AUTH_USER_KEY,
  AUTH_CHANGE_EVENT,
} from '@/lib/api';

export { AUTH_TOKEN_KEY, AUTH_STORAGE_KEY, AUTH_USER_KEY, AUTH_CHANGE_EVENT };

export interface AdminUser {
  id?: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
}

export interface AdminAccountCredential {
  email: string;
  passwordHashOrPlain?: string;
  user: AdminUser;
}

export const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200';

// Không lưu mật khẩu cứng ở client — danh sách tài khoản thực được lấy từ API /api/dashboard/stats
export const ADMIN_ACCOUNTS: AdminAccountCredential[] = [];

// Xác thực thông tin đăng nhập Quản trị viên qua Backend API (POST /api/auth/login)
export async function authenticateAdmin(
  email: string,
  pass: string
): Promise<{ success: boolean; user?: AdminUser; token?: string; message?: string }> {
  try {
    const res = await authApi.login(email.trim(), pass.trim());
    const user: AdminUser = {
      id: res.data.user.id,
      name: res.data.user.name,
      email: res.data.user.email,
      role: res.data.user.role,
      avatar: res.data.user.avatar || DEFAULT_AVATAR,
    };
    return {
      success: true,
      user,
      token: res.data.token,
      message: res.message,
    };
  } catch (err) {
    const message =
      err instanceof ApiError
        ? err.message
        : 'Email hoặc mật khẩu quản trị không chính xác. Vui lòng kiểm tra lại!';
    return {
      success: false,
      message,
    };
  }
}

// Lưu phiên đăng nhập (JWT Token + User) vào LocalStorage
export function persistAdminAuth(user: AdminUser, token?: string): void {
  try {
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
      }
      localStorage.setItem(AUTH_STORAGE_KEY, 'true');
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
    }
  } catch (e) {
    console.error('Failed to save admin auth to localStorage', e);
  }
}

// Xóa phiên đăng nhập khỏi LocalStorage
export function removeAdminAuth(): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
    }
  } catch (e) {
    console.error('Failed to remove admin auth from localStorage', e);
  }
}

// Lấy trạng thái đăng nhập từ LocalStorage (yêu cầu có cả flag và JWT token)
export function getAdminAuthSnapshot(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      localStorage.getItem(AUTH_STORAGE_KEY) === 'true' &&
      Boolean(localStorage.getItem(AUTH_TOKEN_KEY))
    );
  } catch {
    return false;
  }
}

let cachedUserRaw: string | null = null;
let cachedUser: AdminUser | null = null;

// Lấy thông tin người dùng quản trị hiện tại (được cache reference tránh infinite loop)
export function getAdminUserSnapshot(): AdminUser | null {
  try {
    if (typeof window === 'undefined') return null;
    if (!getAdminAuthSnapshot()) {
      cachedUserRaw = null;
      cachedUser = null;
      return null;
    }
    const rawUser = localStorage.getItem(AUTH_USER_KEY);
    if (rawUser !== cachedUserRaw) {
      cachedUserRaw = rawUser;
      if (rawUser) {
        try {
          cachedUser = JSON.parse(rawUser) as AdminUser;
        } catch {
          cachedUser = null;
        }
      } else {
        cachedUser = null;
      }
    }
    return cachedUser;
  } catch {
    return null;
  }
}

export function getServerUserSnapshot(): null {
  return null;
}

export function getServerAuthSnapshot(): boolean {
  return false;
}

// Đăng ký theo dõi sự thay đổi trạng thái Auth giữa các tabs/windows
export function subscribeAdminAuth(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
  };
}
