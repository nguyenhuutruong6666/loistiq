const { errorResponse } = require('../utils/apiResponse');

/**
 * Middleware xử lý tuyến đường không tồn tại (404 Not Found)
 */
const notFoundHandler = (req, res, next) => {
  return errorResponse(res, `Đường dẫn [${req.method}] ${req.originalUrl} không tồn tại trên hệ thống.`, 404);
};

/**
 * Middleware xử lý lỗi tập trung toàn ứng dụng (Global Error Handler)
 */
const errorHandler = (err, req, res, next) => {
  console.error('🔥 [Server Error]:', err);

  // Ánh xạ các mã lỗi phổ biến của Prisma sang HTTP status phù hợp
  if (err && err.code === 'P2002') {
    const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'dữ liệu';
    return errorResponse(res, `Giá trị trùng lặp (${fields}) đã tồn tại trên hệ thống.`, 409);
  }
  if (err && err.code === 'P2023') {
    return errorResponse(res, 'Định dạng mã định danh (ID) không hợp lệ.', 400);
  }
  if (err && err.code === 'P2025') {
    return errorResponse(res, 'Không tìm thấy bản ghi tương ứng trên hệ thống.', 404);
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Máy chủ đang gặp sự cố nội bộ. Vui lòng thử lại sau.';

  return errorResponse(
    res,
    message,
    statusCode,
    process.env.NODE_ENV === 'development' ? err.stack : null
  );
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
