// Runs before every test file's imports, so ConfigModule validates these values.
const { randomBytes } = require('node:crypto');

const base = (process.env.TEST_MONGO_BASE_URI || 'mongodb://127.0.0.1:27017/').replace(/\/?$/, '/');
Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: `${base}test_${randomBytes(4).toString('hex')}`,
  JWT_ACCESS_SECRET: 'test-access-secret-0123456789',
  JWT_REFRESH_SECRET: 'test-refresh-secret-0123456789',
  JWT_ACCESS_TTL: '15m',
  JWT_REFRESH_TTL: '7d',
  IP_HASH_SALT: 'test-salt-0123',
  OWNER_EMAIL: 'owner@test.dev',
  OWNER_PASSWORD: 'Owner#Pass2026',
  CORS_ORIGIN: 'http://localhost:5173',
  CAL_WEBHOOK_SECRET: 'test-cal-secret',
  TURNSTILE_SECRET: '',
  RESEND_API_KEY: '',
  SITE_URL: 'http://localhost:5173',
  API_PUBLIC_URL: 'http://localhost:4000',
  UPLOADS_DIR: require('node:path').join(
    require('node:os').tmpdir(),
    `portfolio-test-uploads-${randomBytes(4).toString('hex')}`,
  ),
  BLOB_BUCKET: '',
});
