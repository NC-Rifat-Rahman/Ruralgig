import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateTaskCommand } from '../impl/create-task.command';
import { TaskRepository } from '../../task.repository';
import { TaskEntity } from '../../entity/task.entity';
import { TaskFactory } from 'src/tasks/domain/task.factory';
import { AiClientService } from 'src/ai/ai-client.service';

// The task is not visible to workers until PublishTaskHandler moves it to OPEN, so no event is emitted here.
@CommandHandler(CreateTaskCommand)
export class CreateTaskHandler implements ICommandHandler<CreateTaskCommand, TaskEntity> {
  constructor(
    private readonly taskRepository: TaskRepository,
    private readonly aiClient: AiClientService,
  ) { }

  async execute({ businessId, businessName, dto }: CreateTaskCommand): Promise<TaskEntity> {
    const task = TaskFactory.create(businessId, businessName, dto);

    // Optional AI rewrite. If ai-service is off or fails, we keep the business's own text.
    const enhanced = await this.aiClient.enhanceTaskDescription(dto.description);
    if (enhanced?.title)
      task.title = enhanced.title;

    if (enhanced?.description)
      task.description = enhanced.description;

    if (enhanced?.deliverables?.length)
      task.deliverables = enhanced.deliverables;

    return this.taskRepository.create(task);
  }
}
