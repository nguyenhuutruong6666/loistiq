'use client';

import React, { useState, useMemo, useEffect, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { CATEGORIES } from '@/data/categories';
import { LOCATIONS } from '@/data/locations';
import { propertyApi, ApiError } from '@/lib/api';
import { Property } from '@/types/property';
import PropertyCard from '@/components/client/properties/PropertyCard';
import { Search, RotateCcw, Building2, Sparkles, Loader2, AlertCircle } from 'lucide-react';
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

const ITEMS_PER_PAGE = 6;

function PropertiesContent() {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get('category') || 'Tất cả';

  const [prevUrlCategory, setPrevUrlCategory] = useState<string>(urlCategory);
  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategory);
  const [selectedLocation, setSelectedLocation] = useState<string>('Tất cả vị trí');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [priceSort, setPriceSort] = useState<'all' | 'asc' | 'desc'>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [properties, setProperties] = useState<Property[]>([]);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const listTopRef = useRef<HTMLDivElement>(null);

  // Đồng bộ category khi query string thay đổi (không gọi setState trong useEffect)
  if (urlCategory !== prevUrlCategory) {
    setPrevUrlCategory(urlCategory);
    setSelectedCategory(urlCategory);
    setCurrentPage(1);
    setIsLoading(true);
  }

  // Debounce từ khóa tìm kiếm để giảm số request tới API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Gọi Backend API GET /api/properties theo bộ lọc & phân trang
  useEffect(() => {
    let cancelled = false;

    propertyApi
      .getAll({
        category: selectedCategory !== 'Tất cả' ? selectedCategory : undefined,
        city: selectedLocation !== 'Tất cả vị trí' ? selectedLocation : undefined,
        search: debouncedSearch || undefined,
        sort: priceSort === 'all' ? 'default' : priceSort,
        page: currentPage,
        limit: ITEMS_PER_PAGE,
      })
      .then((result) => {
        if (cancelled) return;
        setProperties(result.items);
        setTotalItems(result.total);
        setTotalPages(Math.max(1, result.totalPages));
        setErrorMessage(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(
          err instanceof ApiError
            ? err.message
            : 'Không thể tải danh sách bất động sản từ máy chủ.'
        );
        setProperties([]);
        setTotalItems(0);
        setTotalPages(1);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCategory, selectedLocation, debouncedSearch, priceSort, currentPage, reloadKey]);

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    setIsLoading(true);
  };

  const handleLocationChange = (location: string) => {
    setSelectedLocation(location);
    setCurrentPage(1);
    setIsLoading(true);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleSortChange = (sort: 'all' | 'asc' | 'desc') => {
    setPriceSort(sort);
    setCurrentPage(1);
    setIsLoading(true);
  };

  const handleResetFilters = () => {
    setSelectedCategory('Tất cả');
    setSelectedLocation('Tất cả vị trí');
    setSearchQuery('');
    setDebouncedSearch('');
    setPriceSort('all');
    setCurrentPage(1);
    setIsLoading(true);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    setIsLoading(true);
    if (listTopRef.current) {
      listTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Tạo danh sách số trang có dấu chấm lửng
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

  return (
    <div
      ref={listTopRef}
      className="py-8 sm:py-12 lg:py-14 px-4 sm:px-6 lg:px-12 max-w-7xl mx-auto space-y-6 sm:space-y-10"
    >
      {/* Tiêu đề trang & Giới thiệu */}
      <div className="text-center max-w-3xl mx-auto space-y-3 sm:space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#b8864a]/10 border border-[#8c5a1e]/30 text-[#8c5a1e] text-[10px] sm:text-xs font-semibold uppercase tracking-[2px]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Danh Mục Độc Quyền</span>
        </div>
        <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl font-bold text-[#121212] tracking-tight">
          Bộ Sưu Tập Bất Động Sản Hạng Sang
        </h1>
        <p className="text-xs sm:text-base text-[#5c5c5c] leading-relaxed">
          Tuyển tập những dinh thự ven biển, Penthouse và Sky Villa mang kiến trúc độc bản tại các vị trí đắt giá nhất Việt Nam.
        </p>
      </div>

      {/* Thanh tìm kiếm & Bộ lọc */}
      <div className="bg-white p-4 sm:p-8 rounded-[20px] sm:rounded-[28px] border border-black/5 shadow-lg space-y-4 sm:space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#7a7a7a] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên dinh thự, thành phố..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full bg-[#F8F7F3] border border-black/10 rounded-full py-2.5 sm:py-3 pl-11 pr-4 text-xs sm:text-sm text-[#121212] placeholder-[#7a7a7a] focus:outline-none focus:border-[#b8864a] focus:bg-white"
            />
          </div>

          <div className="md:col-span-3">
            <Select value={selectedLocation} onValueChange={handleLocationChange}>
              <SelectTrigger className="rounded-full h-10 sm:h-11 px-4 text-xs sm:text-sm">
                <SelectValue placeholder="Chọn vị trí" />
              </SelectTrigger>
              <SelectContent>
                {LOCATIONS.map((loc) => (
                  <SelectItem key={loc} value={loc}>
                    {loc}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-3">
            <Select
              value={priceSort}
              onValueChange={(val) => handleSortChange(val as 'all' | 'asc' | 'desc')}
            >
              <SelectTrigger className="rounded-full h-10 sm:h-11 px-4 text-xs sm:text-sm">
                <SelectValue placeholder="Sắp xếp mức giá" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Sắp xếp: Mặc định</SelectItem>
                <SelectItem value="asc">Giá: Thấp đến cao</SelectItem>
                <SelectItem value="desc">Giá: Cao đến thấp</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Các nút bấm chọn nhanh danh mục */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none pt-2 border-t border-black/5 -mx-2 px-2 sm:mx-0 sm:px-0">
          {CATEGORIES.map((category) => {
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                onClick={() => handleCategoryChange(category)}
                className={`whitespace-nowrap px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-medium transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[#121212] text-white shadow-md'
                    : 'bg-[#F8F7F3] text-[#5c5c5c] hover:text-[#121212] hover:bg-[#EFECE5]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Thống kê số lượng kết quả và nút đặt lại */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7a7a7a] pt-1">
          <span>
            Hiển thị{' '}
            <strong>
              {totalItems > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0} -{' '}
              {Math.min(currentPage * ITEMS_PER_PAGE, totalItems)}
            </strong>{' '}
            trong tổng số <strong>{totalItems}</strong> bất động sản phù hợp
          </span>

          {(selectedCategory !== 'Tất cả' ||
            selectedLocation !== 'Tất cả vị trí' ||
            searchQuery !== '' ||
            priceSort !== 'all') && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-[#8c5a1e] hover:underline font-medium cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Đặt lại bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Trạng thái tải dữ liệu / Lỗi / Danh sách bất động sản */}
      {isLoading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-[#7a7a7a]">
          <Loader2 className="w-8 h-8 animate-spin text-[#b8864a]" />
          <span>Đang tải danh mục bất động sản...</span>
        </div>
      ) : errorMessage ? (
        <div className="text-center py-12 sm:py-16 bg-white rounded-3xl border border-red-200 p-6 sm:p-8 space-y-4">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
          <h3 className="font-serif text-xl font-bold text-[#121212]">
            Không thể tải dữ liệu
          </h3>
          <p className="text-xs sm:text-sm text-[#7a7a7a] max-w-md mx-auto">
            {errorMessage}
          </p>
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-2 bg-[#121212] text-white px-5 py-2.5 rounded-full text-xs font-medium hover:bg-[#333333] transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Thử lại
          </button>
        </div>
      ) : properties.length > 0 ? (
        <div className="space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
            {properties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pt-4 border-t border-black/5">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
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
                          onClick={() => handlePageChange(page)}
                        >
                          {page}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  )}

                  <PaginationItem>
                    <PaginationNext
                      onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12 sm:py-20 bg-white rounded-3xl sm:rounded-4xl border border-black/5 p-6 sm:p-8 space-y-4">
          <Building2 className="w-10 h-10 sm:w-12 sm:h-12 text-[#b8864a] mx-auto opacity-70" />
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#121212]">
            Không tìm thấy bất động sản phù hợp
          </h3>
          <p className="text-xs sm:text-sm text-[#7a7a7a] max-w-md mx-auto">
            Vui lòng thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác để xem thêm các dinh thự hiện có.
          </p>
          <button
            onClick={handleResetFilters}
            className="inline-flex items-center gap-2 bg-[#121212] text-white px-5 sm:px-6 py-2.5 sm:py-3 rounded-full text-xs font-medium hover:bg-[#333333] transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Xem lại toàn bộ dự án
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Trang chính bộ sưu tập bất động sản với Suspense boundary
 */
export default function PropertiesPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-[#7a7a7a]">
          Đang tải danh mục...
        </div>
      }
    >
      <PropertiesContent />
    </Suspense>
  );
}
