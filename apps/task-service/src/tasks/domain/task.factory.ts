import { BadRequestException } from '@nestjs/common';
import { CreateTaskDto } from '../dto/create-task.dto';
import { TaskBuilder } from './task.builder';
import { Money } from 'src/tasks/value-objects/money.vo';
import { TaskEntity } from '../entity/task.entity';

const MIN_DEADLINE_LEAD_MS = 24 * 60 * 60 * 1000;

// This static/simple factory validates and constructs an object
export class TaskFactory {
  static create(businessId: number, businessName: string | undefined, dto: CreateTaskDto): TaskEntity {
    if (!dto.requiredSkills || dto.requiredSkills.length === 0) {
      throw new BadRequestException('A task requires at least one skill');
    }

    if (dto.requiredSkills.length > 8) {
      throw new BadRequestException('A task may list at most 8 required skills (TASK-001)');
    }

    const deadline = new Date(dto.deadline);

    if (Number.isNaN(deadline.getTime())) {
      throw new BadRequestException('deadline must be a valid ISO date');
    }

    if (deadline.getTime() < Date.now() + MIN_DEADLINE_LEAD_MS) {
      throw new BadRequestException('deadline must be at least 24 hours in the future (TASK-004)');
    }

    const isRemote = dto.isRemote ?? true;

    if (!isRemote && (dto.latitude === undefined || dto.longitude === undefined)) {
      throw new BadRequestException('latitude and longitude are required for a location-specific task (TASK-002)');
    }

    const budget = Money.fromDecimal(dto.budgetAmount, dto.currency ?? 'BDT');

    return new TaskBuilder()
      .withBusinessId(businessId)
      .withBusinessName(businessName)
      .withTitle(dto.title.trim())
      .withDescription(dto.description.trim())
      .withRequiredSkills(dto.requiredSkills)
      .withDeliverables(dto.deliverables)
      .withEstimatedHours(dto.estimatedHours)
      .withBudget(budget)
      .withLocation(isRemote, dto.latitude ?? null, dto.longitude ?? null)
      .withDeadline(deadline)
      .build();
  }
}