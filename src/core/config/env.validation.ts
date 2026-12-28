import Joi from 'joi';

/**
 * Validated at boot. A wrong or missing value crashes the app
 * immediately with a readable message, instead of failing later.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().port().default(4000),
  API_PREFIX: Joi.string().default('api'),
  API_PUBLIC_URL: Joi.string().uri().optional(),
  SITE_URL: Joi.string().uri().optional(),
  CORS_ORIGIN: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required(),
    otherwise: Joi.optional().allow(''),
  }),

  MONGODB_URI: Joi.string()
    .uri({ scheme: ['mongodb', 'mongodb+srv'] })
    .required(),

  JWT_ACCESS_SECRET: Joi.string().min(16).required(),
  JWT_ACCESS_TTL: Joi.string().default('15m'),
  JWT_REFRESH_SECRET: Joi.string().min(16).required().invalid(Joi.ref('JWT_ACCESS_SECRET')),
  JWT_REFRESH_TTL: Joi.string().default('7d'),
  OWNER_EMAIL: Joi.string()
    .email({ tlds: { allow: false } })
    .optional()
    .allow(''),
  OWNER_PASSWORD: Joi.string().optional().allow(''),

  IP_HASH_SALT: Joi.string().min(8).required(),
  TURNSTILE_SECRET: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required(),
    otherwise: Joi.optional().allow(''),
  }),

  RESEND_API_KEY: Joi.string().optional().allow(''),
  MAIL_FROM: Joi.string().optional().allow(''),

  CAL_WEBHOOK_SECRET: Joi.string().optional().allow(''),

  UPLOADS_DIR: Joi.string().optional().allow(''),
  BLOB_BUCKET: Joi.string().optional().allow(''),
  BLOB_REGION: Joi.string().optional().allow(''),
  BLOB_ENDPOINT: Joi.string().optional().allow(''),
  BLOB_ACCESS_KEY: Joi.string().optional().allow(''),
  BLOB_SECRET_KEY: Joi.string().optional().allow(''),
  BLOB_PUBLIC_URL: Joi.string().optional().allow(''),

  SWAGGER_USER: Joi.string().optional().allow(''),
  SWAGGER_PASSWORD: Joi.string().optional().allow(''),
  REDIS_URL: Joi.string().optional().allow(''),
});

/** Runs the schema; throws one readable error listing every problem. */
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const result = envValidationSchema.validate(config, { abortEarly: false, allowUnknown: true });
  if (result.error) {
    const problems = result.error.details.map((d) => `  - ${d.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}\nSee .env.example.`);
  }
  return result.value as Record<string, unknown>;
}
