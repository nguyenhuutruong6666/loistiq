'use client';

import React, { createContext, useContext, useEffect, useSyncExternalStore, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  AdminUser,
  DEFAULT_AVATAR,
  authenticateAdmin,
  persistAdminAuth,
  removeAdminAuth,
  getAdminAuthSnapshot,
  getAdminUserSnapshot,
  getServerAuthSnapshot,
  getServerUserSnapshot,
  subscribeAdminAuth,
} from '@/data/adminAuth';
import { authApi } from '@/lib/api';

export type { AdminUser };

interface AdminAuthContextType {
  user: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
}

const emptySubscribe = () => () => {};

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isStoredAuth = useSyncExternalStore(
    subscribeAdminAuth,
    getAdminAuthSnapshot,
    getServerAuthSnapshot
  );

  const currentUser = useSyncExternalStore(
    subscribeAdminAuth,
    getAdminUserSnapshot,
    getServerUserSnapshot
  );

  // Xác thực lại JWT token với Backend (/api/auth/me) khi có phiên lưu trữ
  useEffect(() => {
    if (!isClient || !isStoredAuth) return;

    let cancelled = false;
    authApi
      .getMe()
      .then((res) => {
        if (cancelled) return;
        const freshUser: AdminUser = {
          id: res.data.user.id,
          name: res.data.user.name,
          email: res.data.user.email,
          role: res.data.user.role,
          avatar: res.data.user.avatar || DEFAULT_AVATAR,
        };
        persistAdminAuth(freshUser);
      })
      .catch(() => {
        // Nếu token hết hạn hoặc không hợp lệ, apiRequest đã tự xóa localStorage (với 401)
      });

    return () => {
      cancelled = true;
    };
  }, [isClient, isStoredAuth]);

  const isLoading = !isClient;
  const isAuthenticated = isClient && isStoredAuth;
  const user = isAuthenticated ? currentUser : null;

  const login = async (
    email: string,
    pass: string
  ): Promise<{ success: boolean; message?: string }> => {
    const result = await authenticateAdmin(email, pass);

    if (result.success && result.user && result.token) {
      persistAdminAuth(result.user, result.token);
      return { success: true };
    }

    return {
      success: false,
      message:
        result.message ||
        'Email hoặc mật khẩu quản trị không chính xác. Vui lòng kiểm tra lại!',
    };
  };

  const logout = () => {
    removeAdminAuth();
    router.push('/admin/login');
  };

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
}
