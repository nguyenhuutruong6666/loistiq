const express = require('express');
const router = express.Router();
const uploadController = require('../controller/upload.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { uploadSingle, uploadMultiple } = require('../middleware/upload.middleware');

// Chỉ Quản trị viên đã đăng nhập mới được phép tải/xóa ảnh lên Cloudinary
router.post('/image', requireAuth, uploadSingle, uploadController.uploadSingleImage);
router.post('/images', requireAuth, uploadMultiple, uploadController.uploadMultipleImages);
router.delete('/image', requireAuth, uploadController.deleteImage);

module.exports = router;
