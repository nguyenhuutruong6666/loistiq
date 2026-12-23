const { prisma } = require('../config/prisma');
const ActivityModel = require('../model/activity.model');
const { successResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Thống kê tổng hợp Dashboard Quản trị (KPIs, Biểu đồ, Phân bổ danh mục & thành phố)
 * GET /api/dashboard/stats
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalProperties,
    exclusiveProperties,
    valuationAgg,
    totalLeads,
    newLeads,
    totalSubscribers,
    recentActivities,
    recentLeads,
    categoryDistribution,
    cityDistribution,
    adminAccounts,
  ] = await Promise.all([
    prisma.property.count(),
    prisma.property.count({ where: { status: 'Độc quyền' } }),
    prisma.property.aggregate({ _sum: { rawPrice: true } }),
    prisma.vIPLead.count(),
    prisma.vIPLead.count({ where: { status: 'Mới tiếp nhận' } }),
    prisma.newsletterSubscriber.count(),
    ActivityModel.findRecent(15),
    prisma.vIPLead.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.property.groupBy({
      by: ['category'],
      _count: { id: true },
      _sum: { rawPrice: true },
    }),
    prisma.property.groupBy({
      by: ['city'],
      _count: { id: true },
      _sum: { rawPrice: true },
    }),
    prisma.adminUser.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const totalValuation = valuationAgg._sum.rawPrice || 0;

  // Biểu đồ tăng trưởng mẫu theo tháng
  const monthlyChartData = [
    { month: 'T2', views: 1420, inquiries: 18, deals: 320 },
    { month: 'T3', views: 1890, inquiries: 24, deals: 450 },
    { month: 'T4', views: 2450, inquiries: 32, deals: 580 },
    { month: 'T5', views: 2200, inquiries: 28, deals: 520 },
    { month: 'T6', views: 3100, inquiries: 45, deals: 780 },
    { month: 'T7', views: 3680, inquiries: 54, deals: 940 },
    { month: 'T8', views: 4250, inquiries: 68, deals: 1180 },
  ];

  return successResponse(
    res,
    {
      kpi: {
        totalProperties,
        exclusiveProperties,
        totalValuation,
        totalLeads,
        newLeads,
        totalSubscribers,
        totalAdmins: adminAccounts.length,
      },
      monthlyChartData,
      categoryDistribution: categoryDistribution
        .map((item) => ({
          name: item.category,
          category: item.category,
          count: item._count.id,
          valuation: item._sum.rawPrice || 0,
        }))
        .sort((a, b) => b.count - a.count),
      cityDistribution: cityDistribution
        .map((item) => ({
          name: item.city,
          city: item.city,
          count: item._count.id,
          valuation: item._sum.rawPrice || 0,
        }))
        .sort((a, b) => b.count - a.count),
      recentActivities,
      recentLeads,
      adminAccounts,
    },
    'Lấy số liệu thống kê Dashboard thành công.'
  );
});

module.exports = {
  getDashboardStats,
};
