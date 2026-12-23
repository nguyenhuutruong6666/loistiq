'use client';

import React from 'react';
import { Property } from '@/types/property';
import { Download, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/context/ToastContext';

interface ShadcnReportsTabProps {
  properties?: Property[];
}

export default function ShadcnReportsTab({ properties = [] }: ShadcnReportsTabProps) {
  const { showToast } = useToast();

  const handleExportCsv = () => {
    if (properties.length === 0) {
      showToast({
        type: 'warning',
        title: 'Không có dữ liệu',
        description: 'Chưa có bất động sản nào để xuất báo cáo CSV.',
      });
      return;
    }

    const headers = ['ID', 'Tên Bất Động Sản', 'Danh Mục', 'Thành Phố', 'Giá Niêm Yết', 'Giá (Tỷ)', 'Trạng Thái'];
    const rows = properties.map((p) => [
      p.id,
      `"${(p.title || '').replace(/"/g, '""')}"`,
      `"${(p.category || '').replace(/"/g, '""')}"`,
      `"${(p.city || '').replace(/"/g, '""')}"`,
      `"${(p.price || '').replace(/"/g, '""')}"`,
      String(p.rawPrice ?? 0),
      `"${(p.status || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `loistiq-properties-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast({
      type: 'success',
      title: 'Xuất CSV thành công!',
      description: `Đã tải xuống báo cáo ${properties.length} bất động sản.`,
    });
  };

  const handlePrintPdf = () => {
    window.print();
    showToast({
      type: 'info',
      title: 'Chuẩn bị bản in PDF',
      description: 'Vui lòng chọn "Lưu dưới dạng PDF" trong hộp thoại in.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-black/10 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-base leading-none tracking-tight text-[#09090b]">
            Báo Cáo Thẩm Định & Kiểm Toán Danh Mục
          </h3>
          <p className="text-sm text-[#71717a] mt-1">
            Báo cáo kiểm toán trực tiếp {properties.length} bất động sản từ cơ sở dữ liệu PostgreSQL
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3 py-1.5 rounded-lg border border-black/10 hover:bg-[#f4f4f5] text-xs font-medium text-[#09090b] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Xuất CSV</span>
          </button>
          <button
            onClick={handlePrintPdf}
            className="px-3 py-1.5 rounded-lg bg-[#18181b] hover:bg-[#27272a] text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải Báo Cáo PDF</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-black/10 bg-white overflow-hidden shadow-xs">
        <div className="p-6 pb-4 border-b border-black/5">
          <h4 className="font-semibold text-sm text-[#09090b]">Danh Mục Bất Động Sản Hiện Có</h4>
          <p className="text-xs text-[#71717a]">Dữ liệu đồng bộ trực tiếp từ API /api/properties</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-black/10 bg-[#fafafa] text-[#71717a] font-medium">
                <th className="py-3 px-6">Bất Động Sản</th>
                <th className="py-3 px-6">Phân Khúc</th>
                <th className="py-3 px-6">Vị Trí</th>
                <th className="py-3 px-6">Định Giá</th>
                <th className="py-3 px-6">Trạng Thái Pháp Lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {properties.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#71717a]">
                    Chưa có dữ liệu bất động sản.
                  </td>
                </tr>
              ) : (
                properties.slice(0, 12).map((prop) => (
                  <tr key={prop.id} className="hover:bg-[#f4f4f5]/50 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-[#09090b]">{prop.title}</td>
                    <td className="py-3.5 px-6 text-[#71717a]">{prop.category}</td>
                    <td className="py-3.5 px-6 text-[#71717a]">{prop.city}</td>
                    <td className="py-3.5 px-6 font-semibold text-[#09090b]">{prop.price}</td>
                    <td className="py-3.5 px-6">
                      <span className="inline-flex items-center gap-1 text-emerald-700 text-[11px] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {prop.status || 'Độc quyền'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
