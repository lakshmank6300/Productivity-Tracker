import dotenv from 'dotenv';

dotenv.config();

function requireEnv(name: string, fallback?: string): string {
  const val = process.env[name] ?? fallback;
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

const rawFrontendUrl = requireEnv('FRONTEND_URL', 'http://localhost:5173');
const frontendUrls = rawFrontendUrl
  .split(',')
  .map((u) => u.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongodbUri: requireEnv(
    'MONGODB_URI',
    'mongodb://127.0.0.1:27017/productivity_tracker'
  ),
  frontendUrl: frontendUrls[0] || 'http://localhost:5173',
  frontendUrls,
  jwtAccessSecret: requireEnv('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: requireEnv('JWT_REFRESH_SECRET'),
};
