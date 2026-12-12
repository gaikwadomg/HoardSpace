import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://hoardspace:hoardspace_dev_pass@localhost:5432/hoardspace?schema=public',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'dev_access_secret_replace_in_production_64chars',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_replace_in_production_64chars',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR || './storage/uploads'),
  maxFileSizeBytes: Number(process.env.MAX_FILE_SIZE_MB || 10) * 1024 * 1024,
  resendApiKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'HoardSpace Alerts <alerts@hoardspace.in>',
  adminAlertEmail: process.env.ADMIN_ALERT_EMAIL || 'admin@hoardspace.in',
  whatsappProvider: process.env.WHATSAPP_PROVIDER || 'mock',
  whatsappApiToken: process.env.WHATSAPP_API_TOKEN || '',
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
};
