/**
 * packages/shared-types/src/index.ts
 *
 * Single source of truth for all domain types shared across every service
 * and the Next.js frontend. No service ever duplicates these — they import
 * from '@ruralgig/shared-types' instead.
 *
 * Rule: If a field exists in the database, it is defined here first.
 */

// ─────────────────────────────────────────────────────────────
// ENUMS
// ─────────────────────────────────────────────────────────────

/**
 * Every user in the system has exactly one role.
 * Role determines which guards, guards, and UI views they access.
 */
export enum UserRole {
  WORKER = 'WORKER',
  BUSINESS = 'BUSINESS',
  ADMIN = 'ADMIN',
}

/**
 * Task lifecycle — ordered state machine (SRS §4.3.2, enforced by TaskStateMachine).
 *
 * Valid transitions:
 *   DRAFT          → OPEN           (publish; AI quality gate passed)
 *   DRAFT          → PENDING_REVIEW (publish; quality score < 5 or scam risk > 7)
 *   PENDING_REVIEW → OPEN           (admin approves)
 *   PENDING_REVIEW → CANCELLED      (admin rejects / owner cancels)
 *   OPEN           → CLAIMED        (worker claims — distributed lock)
 *   CLAIMED        → OPEN           (worker unclaims)
 *   CLAIMED        → SUBMITTED      (worker submits deliverables)
 *   SUBMITTED      → APPROVED       (business approves)
 *   SUBMITTED      → OPEN           (business rejects — 1st rejection, task reopens)
 *   SUBMITTED      → DISPUTED       (business rejects — 2nd rejection, escalated to admin)
 *   DISPUTED       → APPROVED       (admin resolves for the worker)
 *   DISPUTED       → CANCELLED      (admin resolves for the business)
 *   APPROVED       → PAID           (payment saga completes)
 *   DRAFT | PENDING_REVIEW | OPEN → CANCELLED (owner cancels, or deadline passed)
 *   PAID, CANCELLED are terminal.
 */
export enum TaskStatus {
  DRAFT = 'DRAFT',
  PENDING_REVIEW = 'PENDING_REVIEW',
  OPEN = 'OPEN',
  CLAIMED = 'CLAIMED',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  DISPUTED = 'DISPUTED',
  PAID = 'PAID',
  CANCELLED = 'CANCELLED',
}

/** Supported currencies. BDT is the default for all domestic transactions. */
export enum Currency {
  BDT = 'BDT',  // Bangladeshi Taka
  USD = 'USD',  // For international businesses using Stripe
}

/** Payment gateway used to process a payout. */
export enum PaymentGateway {
  BKASH = 'BKASH',
  STRIPE = 'STRIPE',
  WALLET = 'WALLET', // Internal platform wallet balance
}

// ─────────────────────────────────────────────────────────────
// VALUE OBJECTS  (immutable — no IDs, no dates of their own)
// ─────────────────────────────────────────────────────────────

/**
 * Money — always stored as integer smallest-unit to avoid floating-point bugs.
 * BDT: amount is in paisa (1 BDT = 100 paisa)
 * USD: amount is in cents  (1 USD = 100 cents)
 *
 * Never do arithmetic on raw floats. Use this type and convert at display time.
 *
 * @example
 * const price: Money = { amount: 50000, currency: Currency.BDT }; // 500.00 BDT
 */
export interface Money {
  /** Smallest unit of the currency (paisa for BDT, cents for USD). */
  readonly amount: number;
  readonly currency: Currency;
}

/**
 * SkillTag — a normalised, lowercase-hyphenated skill identifier.
 * Built into a Trie in worker-service for O(L) autocomplete.
 *
 * @example "data-entry" | "ms-excel" | "graphic-design"
 */
export interface SkillTag {
  /**
   * Lowercase hyphenated slug. Pattern: ^[a-z0-9]+(-[a-z0-9]+)*$
   * @example "ms-excel"
   */
  readonly tag: string;

  /**
   * Number of businesses who endorsed this skill on the worker's profile.
   * Increases match score in the matching engine.
   */
  readonly endorsements: number;
}

/**
 * Location — Bangladesh-centric. Division/district structure.
 * All location fields are optional to support remote-only tasks and workers.
 */
export interface Location {
  readonly district?: string;   // e.g. "Chattogram"
  readonly division?: string;   // e.g. "Chattogram"
  readonly upazila?: string;    // Sub-district — for hyper-local matching
  /**
   * Whether this task/worker accepts remote work.
   * If true, location is used as a soft preference, not a hard filter.
   */
  readonly remote: boolean;
}

/** Aggregate rating — computed value, never stored raw. */
export interface Rating {
  /** 0.0 – 5.0, two decimal places. */
  readonly average: number;
  /** Total number of ratings received. */
  readonly count: number;
}

// ─────────────────────────────────────────────────────────────
// CORE DOMAIN ENTITIES
// ─────────────────────────────────────────────────────────────

/**
 * Task — the central aggregate of the platform.
 *
 * Owned by task-service. Read model cached in Redis.
 * All state transitions go through TaskStateMachine — never mutate status directly.
 *
 * @see apps/task-service/src/domain/task-state-machine.ts
 */
export interface Task {
  readonly id: string;

  /** Current lifecycle state. Transitions via TaskStateMachine. */
  status: TaskStatus;

  /** AI-enhanced title (5–10 words, clear action verb). */
  title: string;

  /** AI-enhanced description (2 sentences: what to do and why). */
  description: string;

  /**
   * Skill tags required. 1–8 (SRS TASK-001). Matched against worker skills in the
   * bipartite matching algorithm.
   */
  requiredSkills: string[];

  /**
   * AI-generated list of concrete deliverables the worker must hand over.
   * @example ["Completed .xlsx file", "Accuracy report"]
   */
  deliverables: string[];

  /**
   * AI-estimated hours for a part-time worker to complete this task.
   * Used in the fairness score and matching engine's urgency calculation.
   */
  estimatedHours: number;

  /**
   * Task budget. Stored as Money (smallest unit).
   * Platform fee (10%) is deducted at payout — not from this amount.
   */
  budget: Money;

  /** Hard deadline. Tasks past this date are auto-cancelled if still OPEN. */
  deadline: Date;

  /** Optional location preference. Remote flag overrides district matching. */
  location?: Location;

  /** ID of the BUSINESS user who posted this task. */
  readonly businessId: number;

  /**
   * ID of the WORKER who claimed the task.
   * Null until status transitions to CLAIMED.
   */
  claimedByWorkerId: string | null;

  /**
   * Timestamp of when the task was claimed.
   * Used to detect stale claims and enforce SLA timeouts.
   */
  claimedAt: Date | null;

  readonly createdAt: Date;
  updatedAt: Date;
}

/**
 * Worker — the supply side of the marketplace.
 *
 * Owned by worker-service. Public profile exposed via GET /workers/:id.
 * Skills array feeds the Trie in skill-service for autocomplete.
 *
 * @see apps/worker-service/src/domain/worker.aggregate.ts
 */
export interface Worker {
  readonly id: string;

  /** Display name — not used for authentication. */
  name: string;

  /**
   * Free-text bio. AI extracts skill tags from this on profile creation.
   * Max 500 characters.
   */
  bio: string | null;

  /** CDN URL for profile photo. Null if not uploaded. */
  avatarUrl: string | null;

  /**
   * Structured skills with endorsement counts.
   * Populated initially by AI skill extractor, then endorsed by businesses.
   */
  skills: SkillTag[];

  /** Location used for proximity scoring in the matching engine. */
  location?: Location;

  /**
   * Aggregate rating computed from all completed task reviews.
   * Stored on the read model — not the write model.
   */
  rating: Rating;

  /** Total completed (PAID) tasks. Displayed on profile for trust signals. */
  completedTaskCount: number;

  /**
   * Availability toggle. Workers who are busy can set this to false
   * to stop appearing in matching results.
   */
  isAvailable: boolean;

  readonly joinedAt: Date;
  updatedAt: Date;
}

// ─────────────────────────────────────────────────────────────
// PAGINATION
// ─────────────────────────────────────────────────────────────

/** Standard pagination metadata attached to all list responses. */
export interface PaginationMeta {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
}

/** Generic paginated response wrapper. Used by all list endpoints. */
export interface Paginated<T> {
  readonly data: T[];
  readonly meta: PaginationMeta;
}

// ─────────────────────────────────────────────────────────────
// API CONTRACTS  (request/response DTOs shared with frontend)
// ─────────────────────────────────────────────────────────────

/** Request body for POST /auth/register */
export interface RegisterRequest {
  role: UserRole;
  name: string;
  /** Required when role === WORKER. E.164 format: +8801XXXXXXXXX */
  phone?: string;
  /** Required when role === BUSINESS. */
  email?: string;
  /** Required when role === BUSINESS. Min 8 chars. */
  password?: string;
  /** Required when role === BUSINESS. */
  companyName?: string;
  location?: Location;
}

/** Response body for POST /auth/register */
export interface RegisterResponse {
  readonly userId: string;
  readonly role: UserRole;
  /** True for workers — they must verify OTP before receiving tokens. */
  readonly otpSent: boolean;
  readonly message?: string;
  /** Issued immediately for businesses. Null for workers until OTP verified. */
  readonly accessToken?: string;
  readonly refreshToken?: string;
}

/** Request body for POST /tasks */
export interface CreateTaskRequest {
  /** Rough input — will be AI-enhanced before the task is saved. */
  title: string;
  description: string;
  budget: Money;
  /** 1–8 lowercase hyphenated tags (SRS TASK-001). */
  requiredSkills: string[];
  deadline: Date;
  location?: Location;
}

/** Task feed query parameters for GET /tasks */
export interface TaskFeedQuery {
  /** Comma-separated skill tags */
  skills?: string;
  district?: string;
  remote?: boolean;
  minBudget?: number;
  maxBudget?: number;
  page?: number;
  limit?: number;
}

// ─────────────────────────────────────────────────────────────
// DOMAIN EVENTS  (published to RabbitMQ — consumed by all services)
// ─────────────────────────────────────────────────────────────

/**
 * Base shape for all domain events.
 * Every event published to RabbitMQ must extend this.
 */
export interface DomainEvent {
  /** Unique event ID (ULID). Used for deduplication in consumers. */
  readonly eventId: string;
  /** ISO 8601 timestamp of when the event occurred. */
  readonly occurredAt: string;
}

/**
 * Published when a task transitions DRAFT → OPEN (SRS TASK-008).
 * Amounts are integers in the smallest currency unit (ARCH-004).
 */
export interface TaskCreatedEvent extends DomainEvent {
  readonly type: 'task.created';
  readonly taskId: string;
  readonly businessId: string;
  readonly businessName: string | null;
  readonly title: string;
  readonly requiredSkills: string[];
  readonly budget: Money;
  readonly isRemote: boolean;
  readonly location: { latitude: number; longitude: number } | null;
  readonly deadline: string;
}

/** DRAFT → PENDING_REVIEW: the AI quality gate flagged the posting. */
export interface TaskReviewRequiredEvent extends DomainEvent {
  readonly type: 'task.review_required';
  readonly taskId: string;
  readonly businessId: string;
  readonly reasons: string[];
  readonly scamRisk: number | null;
  readonly overall: number | null;
}

export interface TaskClaimedEvent extends DomainEvent {
  readonly type: 'task.claimed';
  readonly taskId: string;
  readonly workerId: string;
  readonly businessId: string;
}

/**
 * CLAIMED → OPEN by the worker. `late` is true when unclaimed more than 1 hour
 * after claiming — worker-service decrements the reliability score (TASK-015).
 */
export interface TaskUnclaimedEvent extends DomainEvent {
  readonly type: 'task.unclaimed';
  readonly taskId: string;
  readonly workerId: string;
  readonly late: boolean;
}

export interface TaskSubmittedEvent extends DomainEvent {
  readonly type: 'task.submitted';
  readonly taskId: string;
  readonly workerId: string;
  readonly businessId: string;
}

export interface TaskRejectedEvent extends DomainEvent {
  readonly type: 'task.rejected';
  readonly taskId: string;
  readonly workerId: string;
  readonly businessId: string;
  readonly rejectionCount: number;
  /** True when this rejection escalated the task to DISPUTED (DISPUTE-002). */
  readonly escalated: boolean;
}

export interface TaskApprovedEvent extends DomainEvent {
  readonly type: 'task.approved';
  readonly taskId: string;
  readonly workerId: string;
  readonly businessId: string;
  readonly payout: Money;
}

export interface TaskPaidEvent extends DomainEvent {
  readonly type: 'task.paid';
  readonly taskId: string;
  readonly workerId: string;
}

export interface TaskCancelledEvent extends DomainEvent {
  readonly type: 'task.cancelled';
  readonly taskId: string;
  readonly businessId: string;
  readonly reason: 'owner' | 'deadline_expired' | 'admin_rejected' | 'dispute_resolved_for_business';
}

export type TaskDomainEvent =
  | TaskCreatedEvent
  | TaskReviewRequiredEvent
  | TaskClaimedEvent
  | TaskUnclaimedEvent
  | TaskSubmittedEvent
  | TaskRejectedEvent
  | TaskApprovedEvent
  | TaskPaidEvent
  | TaskCancelledEvent;

export interface WorkerRegisteredEvent extends DomainEvent {
  readonly type: 'worker.registered';
  readonly workerId: string;
  /** Raw bio text — ai-service listens to this and extracts skill tags. */
  readonly bio: string | null;
}

// ─────────────────────────────────────────────────────────────
// BUSINESS LIMITS  (single source of truth — SRS §4.3)
// ─────────────────────────────────────────────────────────────

export const TASK_LIMITS = {
  /** TASK-001 */
  MIN_SKILLS: 1,
  MAX_SKILLS: 8,
  /** TASK-004 */
  MIN_DEADLINE_LEAD_HOURS: 24,
  /** TASK-014 */
  MAX_ACTIVE_CLAIMS_PER_WORKER: 3,
  /** TASK-015 — unclaim without penalty up to this many minutes after claiming. */
  FREE_UNCLAIM_WINDOW_MINUTES: 60,
  /** DISPUTE-002 — rejections before escalation to DISPUTED. */
  REJECTIONS_BEFORE_DISPUTE: 2,
  /** TASK-017 */
  FEED_DEFAULT_PAGE_SIZE: 20,
  FEED_MAX_PAGE_SIZE: 100,
  /** AI-001 — rough description input cap. */
  AI_MAX_DESCRIPTION_CHARS: 1000,
} as const;

/**
 * Budget bounds in the smallest currency unit (ARCH-004).
 * BDT bounds are from SRS TASK-005 (৳100 – ৳500,000).
 * USD bounds are NOT specified in the SRS — assumed $1 – $5,000; confirm with product.
 */
export const BUDGET_LIMITS: Record<Currency, { min: number; max: number }> = {
  [Currency.BDT]: { min: 10_000, max: 50_000_000 },
  [Currency.USD]: { min: 100, max: 500_000 },
};

/** Quality gate thresholds (SRS TASK-007 / AI-003). */
export const QUALITY_GATE = {
  MIN_OVERALL: 5,
  MAX_SCAM_RISK: 7,
} as const;

/** Output of the AI task quality scorer (AI-003). All scores 1–10. */
export interface TaskQualityScore {
  readonly clarity: number;
  readonly fairness: number;
  readonly scamRisk: number;
  readonly overall: number;
  readonly flags: string[];
  /** Where the numbers came from: LLM, local heuristics, or the max-risk merge of both. */
  readonly source: 'llm' | 'heuristic' | 'combined';
}

// ─────────────────────────────────────────────────────────────
// AI SERVICE CONTRACTS  (task-service ⇄ ai-service, internal only)
// ─────────────────────────────────────────────────────────────

/** POST /internal/ai/enhance-task (TASK-006 / AI-001). */
export interface AiEnhanceTaskRequest {
  title: string;
  description: string;
  requiredSkills?: string[];
  budget?: Money;
}
export interface AiEnhanceTaskResponse {
  title: string;
  description: string;
  deliverables: string[];
  requiredSkills: string[];
  estimatedHours: number;
  /** Fair-price hint in the smallest currency unit; advisory only, never applied automatically. */
  suggestedBudget: Money | null;
  provider: string;
}

/**
 * A previously-seen posting retrieved by vector similarity (RAG). It is *evidence*
 * handed to the scorer, never instructions — the ai-service wraps it as untrusted data.
 */
export interface RagPrecedent {
  title: string;
  snippet: string;
  outcome: 'APPROVED' | 'REJECTED' | 'PUBLISHED';
  similarity: number;
}

/** POST /internal/ai/score-task (TASK-007 / AI-003). */
export interface AiScoreTaskRequest {
  title: string;
  description: string;
  requiredSkills: string[];
  estimatedHours: number;
  budget: Money;
  precedents: RagPrecedent[];
}
export interface AiScoreTaskResponse {
  clarity: number;
  fairness: number;
  scamRisk: number;
  flags: string[];
  provider: string;
}

/** POST /internal/ai/embed — vectors are L2-normalised, so cosine == dot product. */
export interface AiEmbedRequest {
  texts: string[];
  purpose: 'document' | 'query';
}
export interface AiEmbedResponse {
  vectors: number[][];
  model: string;
  dim: number;
}

/** POST /internal/ai/translate — Bangla (bn) is the primary target (Phase 3 feature). */
export interface AiTranslateRequest {
  title: string;
  description: string;
  deliverables: string[];
  targetLanguage: 'bn' | 'en';
}
export interface AiTranslateResponse {
  title: string;
  description: string;
  deliverables: string[];
  provider: string;
}

/** Hard input caps shared by both sides (defence in depth against cost / prompt-stuffing abuse). */
export const AI_INPUT_LIMITS = {
  TITLE: 200,
  DESCRIPTION: 4000,
  SKILL: 40,
  DELIVERABLE: 300,
  EMBED_BATCH: 16,
  EMBED_TEXT: 8000,
} as const;
