import { TaskStatus } from '@ruralgig/shared-types';
import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
    VersionColumn,
} from 'typeorm';

export type DisputeOutcome = 'WORKER' | 'BUSINESS' | 'SPLIT';

@Entity({ name: 'tasks', schema: 'task_service' })
export class TaskEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    @Index()
    businessId: number;

    @Column({ type: 'varchar', length: 200, default: 'Unknown Business' })
    businessName: string;

    @Column({ type: 'varchar', length: 200 })
    title: string;

    @Column({ type: 'text' })
    description: string;

    @Column({ type: 'simple-array' })
    requiredSkills: string[];

    @Column({ type: 'simple-array', nullable: true })
    deliverables: string[] | null;

    @Column({ type: 'int' })
    estimatedHours: number;

    @Column({ type: 'bigint', transformer: { to: (v: number) => v, from: (v: string) => Number(v) } })
    budgetMinor: number;

    @Column({ type: 'varchar', length: 3, default: 'BDT' })
    currency: string;

    @Column({ type: 'boolean', default: true })
    isRemote: boolean;

    @Column({ type: 'double precision', nullable: true })
    latitude: number | null;

    @Column({ type: 'double precision', nullable: true })
    longitude: number | null;

    @Column({ type: 'timestamptz' })
    deadline: Date;

    @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.DRAFT })
    @Index()
    status: TaskStatus;

    @Column({ type: 'uuid', nullable: true })
    @Index()
    claimedByWorkerId: string | null;

    @Column({ type: 'timestamptz', nullable: true })
    claimedAt: Date | null;

    @Column({ type: 'text', nullable: true })
    submissionNote: string | null;

    @Column({ type: 'text', nullable: true })
    submissionUrl: string | null;

    @Column({ type: 'timestamptz', nullable: true })
    submittedAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    approvedAt: Date | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    paymentReference: string | null;

    @Column({ type: 'timestamptz', nullable: true })
    paidAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    publishedAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    cancelledAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    unclaimedAt: Date | null;

    @Column({ type: 'boolean', default: false })
    lastUnclaimWasLate: boolean;

    @Column({ type: 'int', default: 0 })
    rejectionCount: number;

    @Column({ type: 'text', nullable: true })
    lastRejectionReason: string | null;

    @Column({ type: 'timestamptz', nullable: true })
    disputedAt: Date | null;

    @Column({ type: 'varchar', length: 10, nullable: true })
    disputeOutcome: DisputeOutcome | null;

    @Column({ type: 'int', nullable: true })
    disputeSplitWorkerPercent: number | null;

    @Column({ type: 'timestamptz', nullable: true })
    disputeResolvedAt: Date | null;

    @Column({ type: 'int', nullable: true })
    aiQualityScore: number | null;

    @Column({ type: 'int', nullable: true })
    aiScamRiskScore: number | null;

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;

    @VersionColumn()
    version: number;
}
