const cloudinary = require('cloudinary').v2;
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const DEFAULT_FOLDER = process.env.CLOUDINARY_FOLDER || 'loistiq';

/**
 * Kiểm tra cấu hình Cloudinary trước khi upload
 */
const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return Boolean(
    CLOUDINARY_CLOUD_NAME &&
      CLOUDINARY_API_KEY &&
      CLOUDINARY_API_SECRET &&
      CLOUDINARY_API_SECRET !== 'YOUR_CLOUDINARY_API_SECRET'
  );
};

/**
 * Upload Buffer hình ảnh trực tiếp lên Cloudinary thông qua upload_stream
 */
const uploadBufferToCloudinary = (buffer, subFolder = 'properties') => {
  return new Promise((resolve, reject) => {
    const cleanSubFolder = String(subFolder || 'properties').replace(/[^a-zA-Z0-9/_-]/g, '');
    const folder = cleanSubFolder ? `${DEFAULT_FOLDER}/${cleanSubFolder}` : DEFAULT_FOLDER;

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );

    stream.end(buffer);
  });
};

/**
 * Xóa hình ảnh trên Cloudinary theo publicId
 */
const deleteFromCloudinary = async (publicId) => {
  return cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
