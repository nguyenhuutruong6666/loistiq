const {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Upload 1 hình ảnh lên Cloudinary
 * POST /api/upload/image
 */
const uploadSingleImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    return errorResponse(
      res,
      'Cloudinary chưa được cấu hình đầy đủ (thiếu CLOUDINARY_API_SECRET trong file backend/.env).',
      500
    );
  }

  if (!req.file) {
    return errorResponse(res, 'Vui lòng chọn tệp hình ảnh để tải lên.', 400);
  }

  const folder = req.body.folder || 'properties';
  const result = await uploadBufferToCloudinary(req.file.buffer, folder);

  return successResponse(
    res,
    {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
    },
    'Tải hình ảnh lên Cloudinary thành công!',
    201
  );
});

/**
 * Upload nhiều hình ảnh lên Cloudinary (tối đa 10 ảnh)
 * POST /api/upload/images
 */
const uploadMultipleImages = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    return errorResponse(
      res,
      'Cloudinary chưa được cấu hình đầy đủ (thiếu CLOUDINARY_API_SECRET trong file backend/.env).',
      500
    );
  }

  if (!req.files || req.files.length === 0) {
    return errorResponse(res, 'Vui lòng chọn ít nhất 1 tệp hình ảnh để tải lên.', 400);
  }

  const folder = req.body.folder || 'properties';
  const uploaded = await Promise.all(
    req.files.map(async (file) => {
      const result = await uploadBufferToCloudinary(file.buffer, folder);
      return {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
      };
    })
  );

  return successResponse(
    res,
    uploaded,
    `Đã tải thành công ${uploaded.length} hình ảnh lên Cloudinary!`,
    201
  );
});

/**
 * Xóa hình ảnh trên Cloudinary theo publicId
 * DELETE /api/upload/image
 */
const deleteImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    return errorResponse(res, 'Cloudinary chưa được cấu hình đầy đủ.', 500);
  }

  const { publicId } = req.body;
  if (!publicId) {
    return errorResponse(res, 'Thiếu publicId của hình ảnh cần xóa.', 400);
  }

  const result = await deleteFromCloudinary(publicId);
  return successResponse(res, result, 'Đã xóa hình ảnh khỏi Cloudinary.');
});

module.exports = {
  uploadSingleImage,
  uploadMultipleImages,
  deleteImage,
};
