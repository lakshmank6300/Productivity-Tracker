import dotenv from 'dotenv';

dotenv.config();

function requireEnv(name: string, fallback?: string): string {
  const val = process.env[name] ?? fallback;
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

const isRender = Boolean(process.env.RENDER || process.env.RENDER_EXTERNAL_URL);
const nodeEnv = process.env.NODE_ENV || (isRender ? 'production' : 'development');
const isProd = nodeEnv === 'production' || isRender;

const rawFrontendUrl = requireEnv('FRONTEND_URL', 'http://localhost:5173');
const frontendUrls = rawFrontendUrl
  .split(',')
  .map((u) => u.trim().replace(/\/$/, ''))
  .filter(Boolean);

if (isProd && frontendUrls.every((u) => u.includes('localhost') || u.includes('127.0.0.1'))) {
  console.warn(
    '[SERVER] WARNING: Running in production with localhost-only FRONTEND_URL. Set FRONTEND_URL to your deployed Vercel origin.'
  );
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  isProd,
  mongodbUri: requireEnv(
    'MONGODB_URI',
    'mongodb://127.0.0.1:27017/productivity_tracker'
  ),
  frontendUrl: frontendUrls[0] || 'http://localhost:5173',
  frontendUrls,
  jwtAccessSecret: requireEnv('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: requireEnv('JWT_REFRESH_SECRET'),
};
