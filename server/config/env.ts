import 'dotenv/config';
import crypto from 'crypto';

const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
const configuredJwtSecret = (process.env.JWT_SECRET || '').trim();
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const ENV = {
  port: Number(process.env.PORT) || 3000,
  isProd,
  databaseUrl: (process.env.DATABASE_URL || '').trim(),
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: configuredJwtSecret || ephemeralJwtSecret,
  hasConfiguredJwtSecret: Boolean(configuredJwtSecret),
  freeMarketplaceLaunch: process.env.FREE_MARKETPLACE_LAUNCH !== 'false',
  allowDemoAuth: !isProd && process.env.ALLOW_DEMO_AUTH !== 'false',
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
};

