'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import AdminHeader from '@/components/admin/layout/AdminHeader';
import { leadApi, VIPLeadRecord, VIPLeadStatus, ApiError } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import {
  Users,
  Search,
  Phone,
  Mail,
  MessageSquare,
  Clock,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

const LEADS_PER_PAGE = 6;

const STATUS_TABS: Array<'Tất cả' | VIPLeadStatus> = [
  'Tất cả',
  'Mới tiếp nhận',
  'Đã liên hệ',
  'Đã hẹn ngày xem',
  'Thành công',
  'Đã hủy',
];

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export default function AdminContactsPage() {
  const [leads, setLeads] = useState<VIPLeadRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeTab, setActiveTab] = useState<'Tất cả' | VIPLeadStatus>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { showToast } = useToast();

  const fetchLeads = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    leadApi
      .getAll({ limit: 100 })
      .then((res) => {
        if (cancelled) return;
        setLeads(res.items);
        setErrorMessage(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Không thể tải danh sách khách hàng VIP từ máy chủ.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchTab = activeTab === 'Tất cả' || lead.status === activeTab;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        lead.name.toLowerCase().includes(q) ||
        lead.phone.includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        (lead.propertyTitle && lead.propertyTitle.toLowerCase().includes(q));

      return matchTab && matchSearch;
    });
  }, [leads, activeTab, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / LEADS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedLeads = useMemo(() => {
    const start = (safePage - 1) * LEADS_PER_PAGE;
    return filteredLeads.slice(start, start + LEADS_PER_PAGE);
  }, [filteredLeads, safePage]);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (safePage <= 3) {
      return [1, 2, 3, 4, 'ellipsis', totalPages] as (number | 'ellipsis')[];
    }
    if (safePage >= totalPages - 2) {
      return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages] as (
        | number
        | 'ellipsis'
      )[];
    }
    return [1, 'ellipsis', safePage - 1, safePage, safePage + 1, 'ellipsis', totalPages] as (
      | number
      | 'ellipsis'
    )[];
  }, [safePage, totalPages]);

  const handleStatusChange = async (id: string, newStatus: VIPLeadStatus) => {
    setUpdatingId(id);
    try {
      const res = await leadApi.updateStatus(id, newStatus);
      setLeads((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
      );
      showToast({
        type: 'success',
        title: 'Đã cập nhật trạng thái khách hàng!',
        description:
          res.message || `Khách hàng đã chuyển sang trạng thái: "${newStatus}"`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cập nhật thất bại',
        description:
          err instanceof ApiError
            ? err.message
            : 'Không thể cập nhật trạng thái khách hàng.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <AdminHeader
        title="Quản Lý Tư Vấn"
        subtitle={`Tổng cộng ${leads.length} khách hàng danh giá đăng ký tham quan và tư vấn riêng tư`}
      />

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 py-6 sm:py-8 space-y-6 pb-12">
          {/* Status Tabs & Search */}
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-black/5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
              {STATUS_TABS.map((tab) => {
                const count =
                  tab === 'Tất cả'
                    ? leads.length
                    : leads.filter((l) => l.status === tab).length;

                return (
                  <button
                    key={tab}
                    onClick={() => {
                      setActiveTab(tab);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                      activeTab === tab
                        ? 'bg-[#121212] text-white shadow-xs'
                        : 'bg-[#FAF7F2] text-[#5c5c5c] hover:bg-[#EFECE5]'
                    }`}
                  >
                    <span>{tab}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        activeTab === tab
                          ? 'bg-white/20 text-white'
                          : 'bg-black/5 text-[#7a7a7a]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Tìm theo tên, SĐT, email..."
                  className="w-full bg-[#F8F7F3] border border-black/10 rounded-xl py-2 pl-9 pr-4 text-xs text-[#121212] focus:outline-none focus:border-[#b8864a] focus:bg-white transition-colors"
                />
                <Search className="w-4 h-4 text-[#7a7a7a] absolute left-3 top-1/2 -translate-y-1/2" />
              </div>

              <button
                onClick={fetchLeads}
                disabled={isLoading}
                title="Tải lại danh sách"
                className="p-2 rounded-xl border border-black/10 bg-[#F8F7F3] hover:bg-white text-[#5c5c5c] hover:text-[#121212] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[#7a7a7a] bg-white rounded-3xl border border-black/5">
              <Loader2 className="w-6 h-6 animate-spin text-[#b8864a]" />
              <span>Đang tải danh sách yêu cầu tư vấn VIP...</span>
            </div>
          ) : errorMessage ? (
            <div className="py-12 text-center bg-white rounded-3xl border border-red-200 space-y-3">
              <p className="text-xs text-red-600">{errorMessage}</p>
              <button
                onClick={fetchLeads}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#121212] text-white text-xs font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Thử lại
              </button>
            </div>
          ) : (
            <>
              {/* Lead Cards List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {paginatedLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-3xl border border-black/5 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-300 space-y-4 flex flex-col justify-between"
                  >
                    {/* Header: Customer Name & Status Dropdown */}
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-black/5">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-2">
                          <h3 className="text-lg font-bold text-[#121212]">
                            {lead.name}
                          </h3>
                        </div>
                        <div className="text-[11px] text-[#7a7a7a] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#b8864a]" />
                          <span>Gửi lúc: {formatDateTime(lead.createdAt)}</span>
                        </div>
                      </div>

                      <Select
                        value={lead.status}
                        disabled={updatingId === lead.id}
                        onValueChange={(val) =>
                          handleStatusChange(lead.id, val as VIPLeadStatus)
                        }
                      >
                        <SelectTrigger
                          size="sm"
                          className={`w-40 rounded-full font-semibold border border-black/10 ${
                            lead.status === 'Mới tiếp nhận'
                              ? 'bg-amber-100 text-amber-800 hover:bg-amber-200/80'
                              : lead.status === 'Đã hẹn ngày xem'
                              ? 'bg-blue-100 text-blue-800 hover:bg-blue-200/80'
                              : lead.status === 'Thành công'
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200/80'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200/80'
                          }`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Mới tiếp nhận">Mới tiếp nhận</SelectItem>
                          <SelectItem value="Đã liên hệ">Đã liên hệ</SelectItem>
                          <SelectItem value="Đã hẹn ngày xem">Đã hẹn ngày xem</SelectItem>
                          <SelectItem value="Thành công">Thành công</SelectItem>
                          <SelectItem value="Đã hủy">Đã hủy</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Details */}
                    <div className="space-y-2.5 text-xs text-[#333333]">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex items-center gap-2 text-[#5c5c5c]">
                          <Phone className="w-3.5 h-3.5 text-[#b8864a] shrink-0" />
                          <span className="font-semibold text-[#121212]">
                            {lead.phone}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[#5c5c5c] truncate">
                          <Mail className="w-3.5 h-3.5 text-[#b8864a] shrink-0" />
                          <span className="truncate">{lead.email}</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#b8864a]/15 space-y-1">
                        <div className="text-[11px] text-[#7a7a7a]">
                          Dự án quan tâm:
                        </div>
                        <div className="font-semibold text-[#8c5a1e]">
                          {lead.propertyTitle || lead.categoryInterest}
                        </div>
                        <div className="text-[11px] text-[#5c5c5c]">
                          Ngân sách: <strong>{lead.budget}</strong>
                        </div>
                      </div>

                      {lead.message && (
                        <div className="p-3 rounded-2xl bg-[#F8F7F3] border border-black/5 text-xs text-[#5c5c5c] flex items-start gap-2">
                          <MessageSquare className="w-3.5 h-3.5 text-[#b8864a] shrink-0 mt-0.5" />
                          <p className="italic leading-relaxed">{lead.message}</p>
                        </div>
                      )}
                    </div>

                    {/* Actions Footer */}
                    <div className="pt-3 border-t border-black/5 flex items-center justify-between text-xs">
                      <a
                        href={`tel:${lead.phone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#121212] text-white hover:bg-[#b8864a] text-[11px] font-semibold transition-colors"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Gọi VIP</span>
                      </a>
                      <a
                        href={`mailto:${lead.email}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/15 text-[#333333] hover:bg-black/5 text-[11px] font-semibold transition-colors"
                      >
                        <Mail className="w-3 h-3" />
                        <span>Gửi Email</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {filteredLeads.length > 0 && totalPages > 1 && (
                <div className="bg-white p-4 rounded-2xl border border-black/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs text-[#7a7a7a]">
                    Hiển thị{' '}
                    <strong className="text-[#121212]">
                      {(safePage - 1) * LEADS_PER_PAGE + 1} -{' '}
                      {Math.min(safePage * LEADS_PER_PAGE, filteredLeads.length)}
                    </strong>{' '}
                    trong tổng số <strong className="text-[#121212]">{filteredLeads.length}</strong> yêu cầu tư vấn
                  </div>

                  <Pagination className="mx-0 w-auto justify-end">
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={safePage === 1}
                        />
                      </PaginationItem>

                      {pageNumbers.map((page, idx) =>
                        page === 'ellipsis' ? (
                          <PaginationItem key={`ellipsis-${idx}`}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        ) : (
                          <PaginationItem key={page}>
                            <PaginationLink
                              isActive={safePage === page}
                              onClick={() => setCurrentPage(page)}
                            >
                              {page}
                            </PaginationLink>
                          </PaginationItem>
                        )
                      )}

                      <PaginationItem>
                        <PaginationNext
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          disabled={safePage === totalPages}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}

              {filteredLeads.length === 0 && (
                <div className="py-16 text-center text-xs text-[#7a7a7a] space-y-2 bg-white rounded-3xl border border-black/5">
                  <Users className="w-8 h-8 mx-auto text-[#b8864a]/50" />
                  <p>Không có yêu cầu tư vấn nào phù hợp với bộ lọc hiện tại.</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
