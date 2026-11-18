import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Currency, TaskQualityScore, TaskStatus } from '@ruralgig/shared-types';

@Entity('tasks')
export class TaskEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'integer' })
    businessId: number;

    @Column({ type: 'varchar', length: 200, nullable: true })
    businessName: string | null;

    @Column({ type: 'varchar', length: 200 })
    title: string;

    @Column({ type: 'text' })
    description: string;

    @Column({ type: 'text', array: true })
    requiredSkills: string[];

    @Column({ type: 'text', array: true, default: () => "'{}'" })
    deliverables: string[];

    @Column({ type: 'double precision' })
    estimatedHours: number;

    @Column({ type: 'integer' })
    budgetAmount: number;

    @Column({ type: 'varchar', length: 3, default: Currency.BDT })
    budgetCurrency: Currency;

    @Column({ type: 'timestamptz' })
    deadline: Date;

    @Column({ type: 'boolean', default: false })
    isRemote: boolean;

    @Column({ type: 'double precision', nullable: true })
    latitude: number | null;

    @Column({ type: 'double precision', nullable: true })
    longitude: number | null;

    @Index()
    @Column({ type: 'varchar', length: 20, default: TaskStatus.DRAFT })
    status: TaskStatus;

    @Column({ type: 'integer', nullable: true })
    claimedByWorkerId: number | null;

    // ── lifecycle timestamps (TASK-011). Full history lives in task_transitions (append-only). ──
    @Column({ type: 'timestamptz', nullable: true })
    publishedAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    claimedAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    submittedAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    approvedAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    paidAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    cancelledAt: Date | null;

    // ── submission / dispute ──
    @Column({ type: 'text', nullable: true })
    submissionNote: string | null;

    @Column({ type: 'text', array: true, default: () => "'{}'" })
    submissionUrls: string[];

    @Column({ type: 'integer', default: 0 })
    rejectionCount: number;

    @Column({ type: 'text', nullable: true })
    lastRejectionReason: string | null;

    @Column({ type: 'integer', nullable: true })
    lastRejectedWorkerId: number | null;

    // ── AI ──
    @Column({ type: 'boolean', default: false })
    aiEnhanced: boolean;

    @Column({ type: 'jsonb', nullable: true })
    qualityScore: TaskQualityScore | null;

    /** 'APPROVED' | 'REJECTED' once an admin has decided a PENDING_REVIEW posting. Feeds RAG "known-bad" retrieval. */
    @Column({ type: 'varchar', length: 10, nullable: true })
    reviewOutcome: 'APPROVED' | 'REJECTED' | null;

    @Column({ type: 'integer', nullable: true })
    reviewedBy: number | null;

    /** Optimistic-concurrency token; every UPDATE is `WHERE version = :expected`. */
    @Column({ type: 'integer', default: 1 })
    version: number;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}
