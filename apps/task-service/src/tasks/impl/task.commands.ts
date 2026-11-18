import { Command } from "@nestjs/cqrs";
import { TaskEntity } from "../entity/task.entity";
import { CreateTaskDto } from "../dto/create-task.dto";

type T = TaskEntity;

export class CreateTaskCommand extends Command<T> { constructor(readonly actor: any, readonly dto: CreateTaskDto) { super(); } }
