export interface AppConfig {
    nodeEnv: string;
    port: number;
    db: {
        host: string;
        port: number;
        username: string;
        password: string;
        database: string;
        schema: string;
        synchronize: boolean;
        logging: boolean;
    };
    redis: {
        host: string;
        port: number;
        password?: string;
        db: number;
        // Redlock TTL on the task-claim lock.
        taskClaimLockTtlMs: number;
        // TTL on a ZINTERSTORE-derived multi-skill filter key.
        feedFilterTtlSeconds: number;
    };
    rabbitmq: {
        url: string;
        eventsExchange: string;
        taskServiceQueue: string;
        //queue TaskReadModelConsumer binds to `task.*` on.
        readModelQueue: string;
    };
    outbox: {
        pollIntervalMs: number;
        batchSize: number;
        maxAttempts: number;
    };
    auth: {
        jwtSecret: string;
        jwtIssuer: string;
    };
    ai: {
        enabled: boolean;
        baseUrl: string;
        timeoutMs: number;
        minOverallScore: number;
        maxScamRiskScore: number;
    };
}

const toInt = (value: string | undefined, fallback: number): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
};

const toBool = (value: string | undefined, fallback: boolean): boolean => {
    if (value === undefined) return fallback;
    return value.toLowerCase() === 'true';
};

export default (): AppConfig => ({
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: toInt(process.env.PORT, 3002),
    db: {
        host: process.env.DB_HOST ?? 'localhost',
        port: toInt(process.env.DB_PORT, 5432),
        username: process.env.DB_USERNAME ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'postgres',
        database: process.env.DB_DATABASE ?? 'ruralgig',
        schema: process.env.DB_SCHEMA ?? 'task_service',
        synchronize: toBool(process.env.DB_SYNCHRONIZE, false),
        logging: toBool(process.env.DB_LOGGING, false),
    },
    redis: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: toInt(process.env.REDIS_PORT, 6379),
        password: process.env.REDIS_PASSWORD,
        db: toInt(process.env.REDIS_DB, 0),
        taskClaimLockTtlMs: toInt(process.env.TASK_CLAIM_LOCK_TTL_MS, 30_000),
        feedFilterTtlSeconds: toInt(process.env.FEED_FILTER_TTL_SECONDS, 60),
    },
    rabbitmq: {
        url: process.env.RABBITMQ_URL ?? 'amqp://localhost:5672',
        eventsExchange: process.env.RABBITMQ_EVENTS_EXCHANGE ?? 'ruralgig.events',
        taskServiceQueue: process.env.RABBITMQ_TASK_SERVICE_QUEUE ?? 'task_service.payment_events',
        readModelQueue: process.env.RABBITMQ_READ_MODEL_QUEUE ?? 'task_service.read_model_projector',
    },
    outbox: {
        pollIntervalMs: toInt(process.env.OUTBOX_POLL_INTERVAL_MS, 500),
        batchSize: toInt(process.env.OUTBOX_BATCH_SIZE, 50),
        maxAttempts: toInt(process.env.OUTBOX_MAX_ATTEMPTS, 10),
    },
    auth: {
        jwtSecret: process.env.JWT_SECRET ?? 'insecure-dev-secret',
        jwtIssuer: process.env.JWT_ISSUER ?? 'ruralgig-auth-service',
    },
    ai: {
        enabled: toBool(process.env.AI_SERVICE_ENABLED, false),
        baseUrl: process.env.AI_SERVICE_BASE_URL ?? 'http://localhost:3007',
        timeoutMs: toInt(process.env.AI_SERVICE_TIMEOUT_MS, 4000),
        minOverallScore: toInt(process.env.AI_MIN_OVERALL_SCORE, 5),
        maxScamRiskScore: toInt(process.env.AI_MAX_SCAM_RISK_SCORE, 7),
    },
});
