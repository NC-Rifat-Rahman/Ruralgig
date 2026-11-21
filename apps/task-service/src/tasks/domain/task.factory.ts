import { Currency, TaskStatus } from "@ruralgig/shared-types";
import { TaskEntity } from "../entity/task.entity";

// TODO: define types for input and output, and move to a separate file
export class TaskFactory {
    static createDraft(input: any, business: any, now: Date): any {
        const e = new TaskEntity();
        e.businessId = business.id;
        e.businessName = business.name ?? null;
        e.title = input.title.trim();
        e.description = input.description.trim();
        // e.requiredSkills = normalizeSkills(input.requiredSkills);
        e.requiredSkills = (input.requiredSkills);
        e.deliverables = (input.deliverables ?? []).map((d: any) => d.trim()).filter(Boolean);
        e.estimatedHours = input.estimatedHours;
        e.budgetAmount = input.budgetAmount;
        e.budgetCurrency = input.budgetCurrency ?? Currency.BDT;
        e.deadline = input.deadline;
        e.isRemote = input.isRemote;
        e.latitude = input.latitude ?? null;
        e.longitude = input.longitude ?? null;
        e.status = TaskStatus.DRAFT;
        e.claimedByWorkerId = null;
        e.publishedAt = e.claimedAt = e.submittedAt = e.approvedAt = e.paidAt = e.cancelledAt = null;
        e.submissionNote = null;
        e.submissionUrls = [];
        e.rejectionCount = 0;
        e.lastRejectionReason = null;
        e.lastRejectedWorkerId = null;
        e.aiEnhanced = input.aiEnhanced ?? false;
        e.qualityScore = null;
        e.reviewOutcome = null;
        e.reviewedBy = null;
        e.version = 1;
        return e;
        // assertTaskInvariants(e, now);
        // return new TaskAggregate(e);
    }
}