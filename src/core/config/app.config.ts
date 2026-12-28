import { registerAs } from '@nestjs/config';

export type NodeEnv = 'development' | 'test' | 'production';

export const appConfig = registerAs('app', () => {
  const nodeEnv = (process.env.NODE_ENV ?? 'development') as NodeEnv;
  return {
    nodeEnv,
    isProd: nodeEnv === 'production',
    isTest: nodeEnv === 'test',
    port: Number(process.env.PORT ?? 4000),
    prefix: process.env.API_PREFIX ?? 'api',
    /** Allowed frontend origins (exact match). */
    corsOrigins: (process.env.CORS_ORIGIN ?? '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    /** Public base URL of this API, used to build local upload URLs. */
    publicUrl: (
      process.env.API_PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 4000}`
    ).replace(/\/+$/, ''),
    ipHashSalt: process.env.IP_HASH_SALT ?? '',
    swaggerUser: process.env.SWAGGER_USER ?? '',
    swaggerPassword: process.env.SWAGGER_PASSWORD ?? '',
  };
});
