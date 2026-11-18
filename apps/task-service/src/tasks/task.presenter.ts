import { Currency, Money, TaskQualityScore, TaskStatus, UserRole } from '@ruralgig/shared-types';
import { AuthenticatedUser } from '../security/auth.types';
import { TaskEntity } from './entity/task.entity';

/** What anyone may see about an OPEN task (feed card / detail). No PII, no review internals. */
export interface PublicTaskView {
  id: number;
  status: TaskStatus;
  title: string;
  description: string;
  requiredSkills: string[];
  deliverables: string[];
  estimatedHours: number;
  budget: Money;
  deadline: string;
  isRemote: boolean;
  location: { latitude: number; longitude: number } | null;
  businessId: number;
  businessName: string | null;
  aiEnhanced: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateTaskView extends PublicTaskView {
  claimedByWorkerId: number | null;
  claimedAt: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  cancelledAt: string | null;
  submission: { note: string | null; urls: string[] } | null;
  rejectionCount: number;
  lastRejectionReason: string | null;
  qualityScore?: TaskQualityScore | null;
  reviewOutcome?: 'APPROVED' | 'REJECTED' | null;
}

const iso = (d: Date | null) => (d ? new Date(d).toISOString() : null);

/**
 * Output filter (OWASP API3 — excessive data exposure). Every response is built here from an
 * allow-list; entities are never serialised directly.
 */
export const TaskPresenter = {
  toPublic(e: TaskEntity): PublicTaskView {
    return {
      id: e.id,
      status: e.status,
      title: e.title,
      description: e.description,
      requiredSkills: e.requiredSkills,
      deliverables: e.deliverables ?? [],
      estimatedHours: e.estimatedHours,
      budget: { amount: e.budgetAmount, currency: e.budgetCurrency as Currency },
      deadline: new Date(e.deadline).toISOString(),
      isRemote: e.isRemote,
      location: e.latitude != null && e.longitude != null ? { latitude: e.latitude, longitude: e.longitude } : null,
      businessId: e.businessId,
      businessName: e.businessName,
      aiEnhanced: e.aiEnhanced,
      publishedAt: iso(e.publishedAt),
      createdAt: new Date(e.createdAt).toISOString(),
      updatedAt: new Date(e.updatedAt).toISOString(),
    };
  },

  /** Can this user see this task at all? Anything else must look like a 404 (no enumeration). */
  canView(e: TaskEntity, u?: AuthenticatedUser): boolean {
    if (e.status === TaskStatus.OPEN) return true;
    if (!u) return false;
    if (u.role === UserRole.ADMIN) return true;
    if (u.role === UserRole.BUSINESS && u.id === e.businessId) return true;
    if (u.role === UserRole.WORKER && u.id === e.claimedByWorkerId) return true;
    return false;
  },

  toViewer(e: TaskEntity, u?: AuthenticatedUser): PublicTaskView | PrivateTaskView {
    const base = TaskPresenter.toPublic(e);
    const isOwner = u?.role === UserRole.BUSINESS && u.id === e.businessId;
    const isClaimant = u?.role === UserRole.WORKER && u.id === e.claimedByWorkerId;
    const isAdmin = u?.role === UserRole.ADMIN;
    if (!isOwner && !isClaimant && !isAdmin) return base;

    const priv: PrivateTaskView = {
      ...base,
      claimedByWorkerId: e.claimedByWorkerId,
      claimedAt: iso(e.claimedAt),
      submittedAt: iso(e.submittedAt),
      approvedAt: iso(e.approvedAt),
      paidAt: iso(e.paidAt),
      cancelledAt: iso(e.cancelledAt),
      submission: e.submittedAt ? { note: e.submissionNote, urls: e.submissionUrls } : null,
      rejectionCount: e.rejectionCount,
      lastRejectionReason: e.lastRejectionReason,
    };
    // Quality scores / review verdicts help the poster fix a held posting, but are never shown to workers.
    if (isOwner || isAdmin) {
      priv.qualityScore = e.qualityScore;
      priv.reviewOutcome = e.reviewOutcome;
    }
    return priv;
  },
};
