import { Injectable, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { TaskEntity } from './entity/task.entity';

@Injectable()
export class TaskRepository {
    constructor(
        @InjectRepository(TaskEntity) private readonly repo: Repository<TaskEntity>,
    ) { }

    // Save a new DRAFT task. DRAFTs emit no event, so there is no outbox row
    create(task: TaskEntity): Promise<TaskEntity> {
        return this.repo.save(task);
    }
}
