import { z } from 'zod';

const bool = (def: boolean) => z
    .enum(['true', 'false'])
    .default(def ? 'true' : 'false')
    .transform((v) => v === 'true');

const csv = z
    .string()
    .default('')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean));

export const envSchema = z
    .object({
        NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
        PORT: z.coerce.number().int().default(3002),
        TRUST_PROXY: z.string().default('false'),
        CORS_ORIGINS: csv,

        // ── Database (shared-db reads DB_* directly) ──
        DB_SCHEMA: z.string().regex(/^[a-z_][a-z0-9_]{0,62}$/).default('task_service'),

        // ── Redis ──
        REDIS_URL: z.string().optional(),
        REDIS_HOST: z.string().default('localhost'),
        REDIS_PORT: z.coerce.number().int().default(6379),
        REDIS_PASSWORD: z.string().optional(),
        REDIS_TLS: bool(false),

        // ── User JWT verification (tokens issued by auth-service) ──
        JWT_ALGORITHM: z.enum(['HS256', 'RS256', 'ES256', 'EdDSA']).default('HS256'),
        JWT_SECRET: z.string().optional(),
        JWT_PUBLIC_KEY: z.string().optional(),
        JWT_JWKS_URI: z.string().url().optional(),
        JWT_ISSUER: z.string().optional(),
        JWT_AUDIENCE: z.string().optional(),

        // ── Eventing ──
        RABBITMQ_URL: z.string().optional(),
        RABBITMQ_EXCHANGE: z.string().default('ruralgig.events'),
        OUTBOX_POLL_MS: z.coerce.number().int().min(100).default(1000),

        // ── Claiming ──
        CLAIM_LOCK_TTL_MS: z.coerce.number().int().min(1000).default(30_000),
        /** true → a Redis outage makes claiming return 503; false → fall back to the DB version check. */
        CLAIM_LOCK_REQUIRED: bool(false),

        // ── Background jobs ──
        SWEEPER_ENABLED: bool(true),
        SWEEPER_INTERVAL_MS: z.coerce.number().int().min(1000).default(300_000),
        REDIS_REBUILD_ON_BOOT: bool(true),

        // ── AI / RAG ──
        AI_ENABLED: bool(true),
        AI_SERVICE_URL: z.string().url().optional(),
        AI_AUTH_MODE: z.enum(['google-oidc', 'shared-secret', 'none']).default('shared-secret'),
        AI_AUDIENCE: z.string().optional(),
        INTERNAL_JWT_SECRET: z.string().optional(),
        AI_TIMEOUT_MS: z.coerce.number().int().min(500).max(10_000).default(10_000), // AI-008
        AI_BREAKER_THRESHOLD: z.coerce.number().int().min(1).default(3), // SRS §7.1
        AI_BREAKER_COOLDOWN_MS: z.coerce.number().int().min(1000).default(30_000),
        AI_DAILY_QUOTA_PER_USER: z.coerce.number().int().min(1).default(50),
        EMBEDDINGS_ENABLED: bool(true),
        EMBEDDING_DIM: z.coerce.number().int().min(8).max(2000).default(768), // pgvector HNSW limit: 2000
        RAG_MIN_SIMILARITY: z.coerce.number().min(0).max(1).default(0.55),
        RAG_TOP_K: z.coerce.number().int().min(1).max(10).default(3),

        // ── Inbound service-to-service auth for /internal/* (payment-service) ──
        INTERNAL_AUTH_MODE: z.enum(['google-oidc', 'shared-secret', 'none']).default('shared-secret'),
        INTERNAL_AUDIENCE: z.string().default('task-service'),
        INTERNAL_ALLOWED_CALLERS: csv,
    })
    .superRefine((e, ctx) => {
        const bad = (path: string, message: string) =>
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
        const prod = e.NODE_ENV === 'production';

        if (e.JWT_ALGORITHM === 'HS256') {
            if (!e.JWT_SECRET) bad('JWT_SECRET', 'required for HS256 (must equal auth-service JWT_SECRET)');
            else if (prod && e.JWT_SECRET.length < 32) bad('JWT_SECRET', 'must be >= 32 chars in production');
        } else if (!e.JWT_PUBLIC_KEY && !e.JWT_JWKS_URI) {
            bad('JWT_PUBLIC_KEY', `JWT_PUBLIC_KEY or JWT_JWKS_URI required for ${e.JWT_ALGORITHM}`);
        }
        if (prod && e.CORS_ORIGINS.length === 0)
            bad('CORS_ORIGINS', 'must be an explicit allow-list in production');
        if (prod && !e.RABBITMQ_URL)
            bad('RABBITMQ_URL', 'required in production (outbox needs a broker)');
        if (prod && e.INTERNAL_AUTH_MODE === 'none')
            bad('INTERNAL_AUTH_MODE', '"none" is not allowed in production');
        if (e.INTERNAL_AUTH_MODE === 'shared-secret' && (e.INTERNAL_JWT_SECRET ?? '').length < 32)
            bad('INTERNAL_JWT_SECRET', 'must be >= 32 chars for shared-secret mode');
        if (e.INTERNAL_AUTH_MODE === 'google-oidc' && e.INTERNAL_ALLOWED_CALLERS.length === 0)
            bad('INTERNAL_ALLOWED_CALLERS', 'required for google-oidc mode');
        if (e.AI_ENABLED) {
            if (!e.AI_SERVICE_URL)
                bad('AI_SERVICE_URL', 'required when AI_ENABLED=true');
            if (prod && e.AI_AUTH_MODE === 'none')
                bad('AI_AUTH_MODE', '"none" is not allowed in production');
            if (e.AI_AUTH_MODE === 'shared-secret' && (e.INTERNAL_JWT_SECRET ?? '').length < 32)
                bad('INTERNAL_JWT_SECRET', 'must be >= 32 chars for shared-secret mode');
            if (e.AI_AUTH_MODE === 'google-oidc' && !e.AI_AUDIENCE)
                bad('AI_AUDIENCE', 'required for google-oidc mode');
        }
    });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
    const parsed = envSchema.safeParse(raw);
    if (!parsed.success) {
        const msg = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
        throw new Error(`Invalid environment configuration:\n${msg}`);
    }
    return parsed.data;
}
