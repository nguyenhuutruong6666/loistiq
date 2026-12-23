const { Pool } = require('pg');
require('dotenv').config();

const rawUrl = process.env.DATABASE_URL || '';
const useSsl =
  process.env.NODE_ENV === 'production' ||
  rawUrl.includes('supabase') ||
  rawUrl.includes('sslmode=require');

// Loại bỏ sslmode khỏi connectionString cho pg.Pool để không bị ghi đè cấu hình ssl.rejectUnauthorized
const sanitizePgUrl = (urlStr) => {
  if (!urlStr) return urlStr;
  try {
    const parsed = new URL(urlStr);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('uselibpqcompat');
    return parsed.toString();
  } catch {
    return urlStr;
  }
};

// Khởi tạo Connection Pool kết nối trực tiếp PostgreSQL / Supabase
const pool = new Pool({
  connectionString: sanitizePgUrl(rawUrl),
  ssl: useSsl ? { rejectUnauthorized: false } : false,
});

/**
 * Kiểm tra kết nối cơ sở dữ liệu PostgreSQL
 */
const connectPg = async () => {
  try {
    const client = await pool.connect();
    console.log('🐘 [PostgreSQL] Kết nối cơ sở dữ liệu PostgreSQL thành công qua pg Pool!');
    client.release();
  } catch (error) {
    console.warn('⚠️ [PostgreSQL] Chưa thể kết nối pg Pool tới cơ sở dữ liệu PostgreSQL:', error.message);
  }
};

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  connectPg,
};
