import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(24),
  COOKIE_NAME: z.string().min(1).default('idesk_sid'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  MIN_PASSWORD_LENGTH: z.coerce.number().int().min(8).max(128).default(8),
  THROTTLE_TTL_MS: z.coerce.number().int().min(1000).default(60000),
  THROTTLE_LIMIT: z.coerce.number().int().min(1).default(100),
  AUTH_THROTTLE_LIMIT: z.coerce.number().int().min(1).default(10),
  CRYPTO_PROVIDER: z.string().default('openssl-pqc'),
  CRYPTO_KEYSTORE_PATH: z
    .string()
    .default('./infrastructure/security/dev-keystore'),
  CRYPTO_MASTER_KEY: z
    .string()
    .min(32, 'CRYPTO_MASTER_KEY must be at least 32 characters'),
  AUDIT_FAIL_CLOSED: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
});

export type AppEnv = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): AppEnv {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  return parsed.data;
}
