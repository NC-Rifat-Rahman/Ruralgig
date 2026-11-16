import {
    Column,
    CreateDateColumn,
    Entity,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
    VersionColumn,
} from 'typeorm';

export enum TaskStatus {
    DRAFT = 'DRAFT',
    OPEN = 'OPEN',
    CLAIMED = 'CLAIMED',
    SUBMITTED = 'SUBMITTED',
    APPROVED = 'APPROVED',
    PAID = 'PAID',
    CANCELLED = 'CANCELLED',
    PENDING_REVIEW = 'PENDING_REVIEW',
}

@Entity('tasks')
export class TaskEntity {
    @PrimaryGeneratedColumn()
    id: string;

    @Column()
    businessId: string;

    @Column({ type: 'varchar', length: 120 })
    title: string;

    @Column({ type: 'text' })
    description: string;

    @Column({ type: 'text', nullable: true })
    originalDescription?: string;

    @Column({ type: 'simple-array' })
    requiredSkills: string[];

    @Column({ type: 'simple-array', nullable: true })
    deliverables: string[] | null;

    @Column({ type: 'float', default: 1 })
    estimatedHours: number;

    @Column({ type: 'integer' })
    budgetAmount: number;

    @Column({ type: 'varchar', length: 3, default: 'BDT' })
    currency: 'BDT' | 'USD';

    @Column({ type: 'timestamptz' })
    deadline: Date;

    @Column({ type: 'boolean', default: false })
    isRemote: boolean;

    @Column({ type: 'double precision', nullable: true })
    latitude?: number;

    @Column({ type: 'double precision', nullable: true })
    longitude?: number;

    @Column({ type: 'varchar', length: 100, nullable: true })
    district?: string;

    @Column({
        type: 'enum',
        enum: TaskStatus,
        default: TaskStatus.DRAFT,
    })
    status: TaskStatus;

    @Column({ type: 'uuid', nullable: true })
    claimedByWorkerId?: string;

    @Column({ type: 'timestamptz', nullable: true })
    claimedAt?: Date;

    @Column({ type: 'timestamptz', nullable: true })
    submittedAt?: Date;

    @Column({ type: 'text', nullable: true })
    submissionNotes?: string;

    @Column({ type: 'text', nullable: true })
    submissionUrl?: string;

    @Column({ type: 'float', nullable: true })
    aiQualityScore?: number;

    @Column({ type: 'float', nullable: true })
    aiScamRiskScore?: number;

    /** Vector embedding for RAG / similarity (pgvector or JSON for now) */
    @Column({ type: 'jsonb', nullable: true })
    embedding?: number[];

    @Column({ type: 'text', nullable: true })
    aiEnhancementNotes?: string;

    @VersionColumn()
    version: number; // optimistic concurrency

    @CreateDateColumn({ type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updatedAt: Date;
}