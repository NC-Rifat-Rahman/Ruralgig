import { TaskStatus } from "@ruralgig/shared-types";
import { TaskEntity } from "../entity/task.entity";
import { SkillTag } from "src/tasks/value-objects/skill-tag.vo";
import { Money } from "src/tasks/value-objects/money.vo";

export class TaskBuilder {
    private task: Partial<TaskEntity> = {
        status: TaskStatus.DRAFT,
        deliverables: null,
        isRemote: true,
        latitude: null,
        longitude: null,
        claimedByWorkerId: null,
        claimedAt: null,
        submissionNote: null,
        submissionUrl: null,
        submittedAt: null,
        approvedAt: null,
        publishedAt: null,
        cancelledAt: null,
        unclaimedAt: null,
        lastUnclaimWasLate: false,
        rejectionCount: 0,
        lastRejectionReason: null,
        disputedAt: null,
        disputeOutcome: null,
        disputeSplitWorkerPercent: null,
        disputeResolvedAt: null,
        paymentReference: null,
        paidAt: null,
        aiQualityScore: null,
        aiScamRiskScore: null,
        currency: 'BDT',
        businessName: 'Unknown Business',
    };
    withBusinessId(businessId: number): this {
        this.task.businessId = businessId;
        return this;
    }

    withBusinessName(businessName: string | undefined): this {
        if (businessName) this.task.businessName = businessName;
        return this;
    }

    withTitle(title: string): this {
        this.task.title = title;
        return this;
    }

    withDescription(description: string): this {
        this.task.description = description;
        return this;
    }

    withRequiredSkills(skills: string[]): this {
        this.task.requiredSkills = skills.map((s) => SkillTag.create(s).toString());
        return this;
    }

    withDeliverables(deliverables: string[] | undefined): this {
        this.task.deliverables = deliverables && deliverables.length > 0 ? deliverables : undefined;
        return this;
    }

    withEstimatedHours(hours: number): this {
        this.task.estimatedHours = hours;
        return this;
    }

    withBudget(money: Money): this {
        this.task.budgetMinor = money.toMinor();
        this.task.currency = money.currencyCode;
        return this;
    }

    withLocation(isRemote: boolean, latitude: number | null, longitude: number | null): this {
        this.task.isRemote = isRemote;
        this.task.latitude = isRemote ? null : latitude;
        this.task.longitude = isRemote ? null : longitude;
        return this;
    }

    withDeadline(deadline: Date): this {
        this.task.deadline = deadline;
        return this;
    }

    withStatus(status: TaskStatus): this {
        this.task.status = status;
        return this;
    }

    withAiQualityScore(score: number | null): this {
        this.task.aiQualityScore = score;
        return this;
    }

    build(): TaskEntity {
        return this.task as TaskEntity;
    }
}
