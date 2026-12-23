'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import AdminHeader from '@/components/admin/layout/AdminHeader';
import PropertyModal from '@/components/admin/properties/PropertyModal';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import { CATEGORIES } from '@/data/categories';
import { Property, PropertyStatus } from '@/types/property';
import { propertyApi, ApiError } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  MapPin,
  Building2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import Link from 'next/link';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const ITEMS_PER_PAGE = 10;

export default function AdminPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [selectedStatus, setSelectedStatus] = useState('Tất cả');
  const [currentPage, setCurrentPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    id: string;
    title: string;
  }>({
    isOpen: false,
    id: '',
    title: '',
  });

  const { showToast } = useToast();

  // Debounce từ khóa tìm kiếm
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchProperties = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setReloadKey((k) => k + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    propertyApi
      .getAll({
        category: selectedCategory !== 'Tất cả' ? selectedCategory : undefined,
        status: selectedStatus !== 'Tất cả' ? selectedStatus : undefined,
        search: debouncedSearch || undefined,
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      })
      .then((res) => {
        if (cancelled) return;
        setProperties(res.items);
        setTotalItems(res.total);
        setTotalPages(Math.max(1, res.totalPages));
        setErrorMessage(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Không thể tải danh sách bất động sản từ máy chủ.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCategory, selectedStatus, debouncedSearch, currentPage, reloadKey]);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val: string) => {
    setSelectedCategory(val);
    setCurrentPage(1);
  };

  const handleStatusChange = (val: string) => {
    setSelectedStatus(val);
    setCurrentPage(1);
  };

  const pageNumbers = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    if (currentPage <= 3) {
      return [1, 2, 3, 4, 'ellipsis', totalPages] as (number | 'ellipsis')[];
    }
    if (currentPage >= totalPages - 2) {
      return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages] as (
        | number
        | 'ellipsis'
      )[];
    }
    return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages] as (
      | number
      | 'ellipsis'
    )[];
  }, [currentPage, totalPages]);

  const handleOpenAdd = () => {
    setEditingProperty(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (property: Property) => {
    setEditingProperty(property);
    setIsModalOpen(true);
  };

  const buildPayload = (formData: Partial<Property>): Partial<Property> => {
    const heroImage =
      formData.heroImage?.trim() ||
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&q=80&w=1200';
    return {
      slug: formData.slug?.trim() || undefined,
      title: formData.title?.trim() || 'Dinh Thự Mới',
      subtitle: formData.subtitle?.trim() || '',
      category: formData.category || 'Dinh Thự Ven Biển',
      price: formData.price?.trim() || '100 Tỷ VNĐ',
      rawPrice: Number(formData.rawPrice) || 0,
      location: formData.location?.trim() || 'Phú Quốc',
      address: formData.address?.trim() || 'Việt Nam',
      city: formData.city?.trim() || 'Phú Quốc',
      status: formData.status || 'Đang mở bán',
      heroImage,
      galleryImages:
        formData.galleryImages && formData.galleryImages.length > 0
          ? formData.galleryImages
          : [heroImage],
      sketchfabModelUrl: formData.sketchfabModelUrl || '',
      virtualTour360Url: formData.virtualTour360Url || '',
      area: formData.area?.trim() || '1,000 m²',
      bedrooms: Number(formData.bedrooms) || 0,
      bathrooms: Number(formData.bathrooms) || 0,
      floors: Math.max(1, Number(formData.floors) || 1),
      yearBuilt: Number(formData.yearBuilt) || 2026,
      description:
        formData.description && formData.description.length > 0
          ? formData.description
          : ['Tuyệt tác kiến trúc hiện đại mang đậm dấu ấn cá nhân.'],
      highlights: formData.highlights || [],
      features: formData.features || [],
      amenities: formData.amenities || [],
      floorPlans: formData.floorPlans || [],
      architect: formData.architect || {
        name: 'Marco Rossi',
        role: 'Kiến Trúc Sư Trưởng LOISTIQ',
        avatar:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
        quote: 'Mỗi chi tiết đều được may đo riêng cho gia chủ thượng lưu.',
      },
      featuredInCarousel: Boolean(formData.featuredInCarousel),
      bentoSize: formData.bentoSize || undefined,
    };
  };

  const handleSaveProperty = async (formData: Partial<Property>): Promise<boolean> => {
    const payload = buildPayload(formData);
    try {
      if (editingProperty) {
        const res = await propertyApi.update(editingProperty.id, payload);
        showToast({
          type: 'success',
          title: 'Đã cập nhật bất động sản!',
          description:
            res.message ||
            `Thông tin dinh thự "${payload.title}" đã được lưu thành công.`,
        });
      } else {
        const res = await propertyApi.create(payload);
        showToast({
          type: 'success',
          title: 'Đã thêm bất động sản mới!',
          description:
            res.message ||
            `Dinh thự "${payload.title}" đã được niêm yết vào danh mục.`,
        });
      }
      await fetchProperties();
      return true;
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Lưu bất động sản thất bại',
        description:
          err instanceof ApiError
            ? err.message
            : 'Không thể lưu dữ liệu lên máy chủ. Vui lòng thử lại.',
      });
      return false;
    }
  };

  const handleDelete = (id: string, title: string) => {
    setDeleteDialog({
      isOpen: true,
      id,
      title,
    });
  };

  const confirmDeleteProperty = async () => {
    if (!deleteDialog.id) return;
    try {
      const res = await propertyApi.delete(deleteDialog.id);
      showToast({
        type: 'info',
        title: 'Đã xóa bất động sản',
        description:
          res.message ||
          `Dinh thự "${deleteDialog.title}" đã được gỡ khỏi hệ thống.`,
      });
      await fetchProperties();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Xóa thất bại',
        description:
          err instanceof ApiError
            ? err.message
            : 'Không thể xóa bất động sản. Vui lòng thử lại.',
      });
    }
  };

  const handleChangeStatus = async (id: string, newStatus: PropertyStatus) => {
    try {
      const res = await propertyApi.updateStatus(id, newStatus);
      setProperties((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
      );
      showToast({
        type: 'success',
        title: 'Đổi trạng thái thành công',
        description:
          res.message || `Bất động sản đã chuyển sang trạng thái: ${newStatus}`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cập nhật trạng thái thất bại',
        description:
          err instanceof ApiError
            ? err.message
            : 'Không thể cập nhật trạng thái bất động sản.',
      });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <AdminHeader
        title="Quản Lý Bất Động Sản"
        subtitle={`Tổng cộng ${totalItems} dinh thự & căn hộ độc bản trong hệ thống`}
      />

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-8 py-6 sm:py-8 space-y-6 pb-12">
          {/* Thanh công cụ: Tìm kiếm, Bộ lọc & Nút Thêm mới */}
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-black/5 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Tìm tên dinh thự, thành phố..."
                  className="w-full bg-[#F8F7F3] border border-black/10 rounded-xl py-2 pl-9 pr-4 text-xs text-[#121212] focus:outline-none focus:border-[#b8864a] focus:bg-white transition-colors"
                />
                <Search className="w-4 h-4 text-[#7a7a7a] absolute left-3 top-1/2 -translate-y-1/2" />
              </div>

              <div className="w-full sm:w-48">
                <Select value={selectedCategory} onValueChange={handleCategoryChange}>
                  <SelectTrigger className="h-9 rounded-xl text-xs">
                    <SelectValue placeholder="Danh mục" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full sm:w-44">
                <Select value={selectedStatus} onValueChange={handleStatusChange}>
                  <SelectTrigger className="h-9 rounded-xl text-xs">
                    <SelectValue placeholder="Trạng thái" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Tất cả">Tất cả trạng thái</SelectItem>
                    <SelectItem value="Đang mở bán">Đang mở bán</SelectItem>
                    <SelectItem value="Độc quyền">Độc quyền</SelectItem>
                    <SelectItem value="Sắp ra mắt">Sắp ra mắt</SelectItem>
                    <SelectItem value="Đã bàn giao">Đã bàn giao</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <button
              onClick={handleOpenAdd}
              className="w-full sm:w-auto bg-[#121212] hover:bg-[#b8864a] text-white px-5 py-2.5 rounded-xl text-xs font-semibold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Dinh Thự Mới</span>
            </button>
          </div>

          {/* Bảng danh sách BĐS */}
          <div className="bg-white rounded-3xl sm:rounded-4xl border border-black/5 shadow-xs overflow-hidden flex flex-col">
            {isLoading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[#7a7a7a]">
                <Loader2 className="w-6 h-6 animate-spin text-[#b8864a]" />
                <span>Đang tải danh sách bất động sản...</span>
              </div>
            ) : errorMessage ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-xs text-red-600">{errorMessage}</p>
                <button
                  onClick={fetchProperties}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#121212] text-white text-xs font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Thử lại
                </button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#FAF7F2] border-b border-black/5 text-[#7a7a7a] font-semibold">
                        <th className="py-3.5 pl-6 pr-4">Bất Động Sản</th>
                        <th className="py-3.5 px-4">Danh Mục</th>
                        <th className="py-3.5 px-4">Mức Giá</th>
                        <th className="py-3.5 px-4">Vị Trí</th>
                        <th className="py-3.5 px-4">Trạng Thái</th>
                        <th className="py-3.5 pr-6 pl-4 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                      {properties.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-[#FAF7F2]/40 transition-colors"
                        >
                          <td className="py-4 pl-6 pr-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.heroImage}
                                alt={item.title}
                                className="w-12 h-12 rounded-xl object-cover border border-black/10 shrink-0"
                              />
                              <div className="max-w-xs">
                                <div className="font-semibold text-[#121212] truncate">
                                  {item.title}
                                </div>
                                <div className="text-[11px] text-[#7a7a7a] truncate mt-0.5">
                                  {item.area} • {item.bedrooms} PN • {item.bathrooms} PT
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <span className="inline-block px-2.5 py-1 rounded-full bg-[#121212]/5 text-[#333333] text-[11px] font-medium">
                              {item.category}
                            </span>
                          </td>

                          <td className="py-4 px-4 font-bold text-[#8c5a1e] text-sm">
                            {item.price}
                          </td>

                          <td className="py-4 px-4 text-[#5c5c5c]">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#b8864a] shrink-0" />
                              <span className="truncate max-w-35">{item.city}</span>
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <Select
                              value={item.status}
                              onValueChange={(val) =>
                                handleChangeStatus(item.id, val as PropertyStatus)
                              }
                            >
                              <SelectTrigger
                                size="sm"
                                className={`w-34 rounded-full font-semibold border border-black/10 ${
                                  item.status === 'Độc quyền'
                                    ? 'bg-[#b8864a] text-white hover:bg-[#9c6f38]'
                                    : item.status === 'Đang mở bán'
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : item.status === 'Sắp ra mắt'
                                    ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Đang mở bán">Đang mở bán</SelectItem>
                                <SelectItem value="Độc quyền">Độc quyền</SelectItem>
                                <SelectItem value="Sắp ra mắt">Sắp ra mắt</SelectItem>
                                <SelectItem value="Đã bàn giao">Đã bàn giao</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>

                          <td className="py-4 pr-6 pl-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                href={`/properties/${item.slug || item.id}`}
                                target="_blank"
                                title="Xem trang thực tế"
                                className="p-1.5 rounded-lg border border-black/10 hover:bg-[#FAF7F2] text-[#5c5c5c] hover:text-[#121212] transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                              <button
                                onClick={() => handleOpenEdit(item)}
                                title="Chỉnh sửa"
                                className="p-1.5 rounded-lg border border-black/10 hover:bg-[#FAF7F2] text-[#5c5c5c] hover:text-[#121212] transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDelete(item.id, item.title)}
                                title="Xóa bất động sản"
                                className="p-1.5 rounded-lg border border-black/10 hover:bg-rose-50 text-[#5c5c5c] hover:text-rose-600 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {properties.length === 0 && (
                  <div className="py-12 text-center text-xs text-[#7a7a7a] space-y-2">
                    <Building2 className="w-8 h-8 mx-auto text-[#b8864a]/50" />
                    <p>Không tìm thấy bất động sản nào khớp với tiêu chí tìm kiếm.</p>
                  </div>
                )}

                {/* Phân trang Admin */}
                <div className="p-4 border-t border-black/5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#FAF7F2]/40">
                  <div className="text-xs text-[#7a7a7a]">
                    Hiển thị{' '}
                    <strong className="text-[#121212]">
                      {totalItems > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0} -{' '}
                      {Math.min(currentPage * ITEMS_PER_PAGE, totalItems)}
                    </strong>{' '}
                    trong tổng số <strong className="text-[#121212]">{totalItems}</strong> bất động sản
                  </div>

                  {totalPages > 1 && (
                    <Pagination className="mx-0 w-auto justify-end">
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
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
                                isActive={currentPage === page}
                                onClick={() => setCurrentPage(page)}
                              >
                                {page}
                              </PaginationLink>
                            </PaginationItem>
                          )
                        )}

                        <PaginationItem>
                          <PaginationNext
                            onClick={() =>
                              setCurrentPage((p) => Math.min(totalPages, p + 1))
                            }
                            disabled={currentPage === totalPages}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Property Modal */}
      <PropertyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveProperty}
        initialData={editingProperty}
      />

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, id: '', title: '' })}
        onConfirm={confirmDeleteProperty}
        title="Xác nhận xóa bất động sản"
        message={`Quý khách có chắc chắn muốn xóa dinh thự "${deleteDialog.title}" khỏi hệ thống LOISTIQ không? Hành động này không thể hoàn tác.`}
        confirmText="Xóa bất động sản"
        cancelText="Giữ lại"
        isDestructive={true}
      />
    </div>
  );
}
