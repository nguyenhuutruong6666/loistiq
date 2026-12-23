'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import AdminHeader from '@/components/admin/layout/AdminHeader';
import {
  DollarSign,
  Users,
  CreditCard,
  Activity,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';

import {
  ShadcnMetricCard,
  ShadcnOverviewBarChart,
  ShadcnRecentSalesCard,
  ShadcnAnalyticsTab,
  ShadcnReportsTab,
  ShadcnNotificationsTab,
  ShadcnAssetDistributionCard,
  ShadcnDataFoundationCard,
} from '@/components/admin/dashboard';

import {
  dashboardApi,
  propertyApi,
  DashboardStatsResponse,
  ApiError,
} from '@/lib/api';
import { Property } from '@/types/property';
import { AdminAccountCredential, DEFAULT_AVATAR } from '@/data/adminAuth';
import { PILLARS, ARCHITECTS, MATERIALS } from '@/data/philosophy';
import { ADMIN_NAV_ITEMS } from '@/data/adminNavigation';

type TabType = 'overview' | 'analytics' | 'reports' | 'notifications';

const CATEGORY_COLORS: Record<string, string> = {
  'Dinh Thự Ven Biển': '#18181b',
  'Penthouse Hoàng Gia': '#3f3f46',
  'Sky Villa Đẳng Cấp': '#71717a',
  'Biệt Thự Đồi Thông': '#a1a1aa',
  'Dinh Thự Sinh Thái': '#52525b',
  'Căn Hộ Nghệ Thuật': '#27272a',
};

const CITY_COLORS = [
  '#18181b',
  '#3f3f46',
  '#71717a',
  '#a1a1aa',
  '#52525b',
  '#27272a',
  '#d4d4d8',
  '#09090b',
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadDashboard = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      dashboardApi.getStats(),
      propertyApi.getAll({ limit: 100 }),
    ])
      .then(([statsRes, propertiesRes]) => {
        if (cancelled) return;
        setStats(statsRes);
        setProperties(propertiesRes.items);
        setErrorMessage(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Không thể tải dữ liệu thống kê Dashboard từ máy chủ.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const totalProperties = stats?.kpi.totalProperties ?? properties.length;
  const totalValuation = stats?.kpi.totalValuation ?? 0;

  const categoryDistribution = useMemo(() => {
    const items = stats?.categoryDistribution || [];
    const total = totalProperties || 1;
    return items.map((item) => ({
      name: item.name,
      count: `${item.count} BĐS`,
      valuation: `${Number(item.valuation || 0).toLocaleString('vi-VN')} Tỷ`,
      value: Math.round((item.count / total) * 100),
      color: CATEGORY_COLORS[item.name] || '#18181b',
    }));
  }, [stats, totalProperties]);

  const cityDistribution = useMemo(() => {
    const items = stats?.cityDistribution || [];
    const total = totalProperties || 1;
    return items.map((item, idx) => ({
      name: item.name,
      count: `${item.count} BĐS`,
      valuation: `${Number(item.valuation || 0).toLocaleString('vi-VN')} Tỷ`,
      value: Math.round((item.count / total) * 100),
      color: CITY_COLORS[idx % CITY_COLORS.length],
    }));
  }, [stats, totalProperties]);

  const adminAccounts: AdminAccountCredential[] = useMemo(() => {
    return (stats?.adminAccounts || []).map((acc) => ({
      email: acc.email,
      user: {
        id: acc.id,
        name: acc.name,
        email: acc.email,
        role: acc.role,
        avatar: acc.avatar || DEFAULT_AVATAR,
      },
    }));
  }, [stats]);

  const dynamicNavItems = useMemo(() => {
    return ADMIN_NAV_ITEMS.map((item) => {
      if (item.href === '/admin/properties') {
        return { ...item, badge: String(totalProperties) };
      }
      if (item.href === '/admin/contacts') {
        const newLeads = stats?.kpi.newLeads ?? 0;
        return { ...item, badge: newLeads > 0 ? String(newLeads) : undefined };
      }
      return item;
    });
  }, [totalProperties, stats]);

  return (
    <div className="flex flex-col h-full bg-[#fafafa]">
      <AdminHeader
        title="Bảng Điều Khiển Tổng Quan"
        subtitle="Hệ thống quản trị và kiểm toán danh mục bất động sản LOISTIQ"
      />

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 py-6 sm:py-8 space-y-6 max-w-7xl mx-auto pb-16">
          {/* Thanh chọn Tab */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="inline-flex h-9 items-center justify-center rounded-lg bg-[#f4f4f5] p-1 text-[#71717a]">
              <button
                onClick={() => setActiveTab('overview')}
                className={`inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-all cursor-pointer ${
                  activeTab === 'overview'
                    ? 'bg-white text-[#09090b] shadow-xs'
                    : 'hover:text-[#09090b]'
                }`}
              >
                Tổng Quan
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-all cursor-pointer ${
                  activeTab === 'analytics'
                    ? 'bg-white text-[#09090b] shadow-xs'
                    : 'hover:text-[#09090b]'
                }`}
              >
                Phân Tích
              </button>
              <button
                onClick={() => setActiveTab('reports')}
                className={`inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-all cursor-pointer ${
                  activeTab === 'reports'
                    ? 'bg-white text-[#09090b] shadow-xs'
                    : 'hover:text-[#09090b]'
                }`}
              >
                Báo Cáo
              </button>
              <button
                onClick={() => setActiveTab('notifications')}
                className={`inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-all cursor-pointer ${
                  activeTab === 'notifications'
                    ? 'bg-white text-[#09090b] shadow-xs'
                    : 'hover:text-[#09090b]'
                }`}
              >
                Thông Báo
              </button>
            </div>

            <button
              onClick={loadDashboard}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/10 bg-white hover:bg-[#f4f4f5] text-xs font-medium text-[#09090b] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Làm mới dữ liệu</span>
            </button>
          </div>

          {isLoading && !stats ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-sm text-[#71717a]">
              <Loader2 className="w-7 h-7 animate-spin text-[#18181b]" />
              <span>Đang đồng bộ số liệu từ máy chủ...</span>
            </div>
          ) : errorMessage && !stats ? (
            <div className="rounded-xl border border-red-200 bg-white p-8 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
              <p className="text-sm font-semibold text-[#09090b]">Không thể tải dữ liệu Dashboard</p>
              <p className="text-xs text-[#71717a]">{errorMessage}</p>
              <button
                onClick={loadDashboard}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#18181b] text-white text-xs font-medium hover:bg-[#27272a] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Thử lại
              </button>
            </div>
          ) : (
            <>
              {/* TAB 1: TỔNG QUAN (OVERVIEW) */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <ShadcnMetricCard
                      title="Tổng Định Giá Danh Mục"
                      value={`${totalValuation.toLocaleString('vi-VN')} Tỷ`}
                      subtext={`Từ ${totalProperties} bất động sản đang niêm yết`}
                      icon={DollarSign}
                    />
                    <ShadcnMetricCard
                      title="Đăng Ký Bản Tin VIP"
                      value={`${stats?.kpi.totalSubscribers ?? 0}`}
                      subtext="Nhà đầu tư nhận tạp chí LOISTIQ"
                      icon={Users}
                    />
                    <ShadcnMetricCard
                      title="Bất Động Sản Độc Quyền"
                      value={`${stats?.kpi.exclusiveProperties ?? 0} / ${totalProperties}`}
                      subtext="Tài sản thuộc phân khúc Độc quyền"
                      icon={CreditCard}
                    />
                    <ShadcnMetricCard
                      title="Hồ Sơ VIP Đang Xử Lý"
                      value={`${stats?.kpi.totalLeads ?? 0}`}
                      subtext={`${stats?.kpi.newLeads ?? 0} hồ sơ mới tiếp nhận`}
                      icon={Activity}
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                    <ShadcnOverviewBarChart data={stats?.monthlyChartData} />
                    <ShadcnRecentSalesCard leads={stats?.recentLeads || []} />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <ShadcnAssetDistributionCard
                      categoryDistribution={categoryDistribution}
                      cityDistribution={cityDistribution}
                      totalProperties={totalProperties}
                    />
                    <ShadcnDataFoundationCard
                      pillars={PILLARS}
                      architects={ARCHITECTS}
                      materials={MATERIALS}
                      accounts={adminAccounts}
                      adminNavItems={dynamicNavItems}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: PHÂN TÍCH (ANALYTICS) */}
              {activeTab === 'analytics' && <ShadcnAnalyticsTab />}

              {/* TAB 3: BÁO CÁO (REPORTS) */}
              {activeTab === 'reports' && <ShadcnReportsTab properties={properties} />}

              {/* TAB 4: THÔNG BÁO (NOTIFICATIONS) */}
              {activeTab === 'notifications' && (
                <ShadcnNotificationsTab activities={stats?.recentActivities || []} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
