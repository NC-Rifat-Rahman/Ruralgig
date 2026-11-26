import { Body, Controller, Param, Post } from "@nestjs/common";
import { CommandBus } from "@nestjs/cqrs";
import { CreateTaskDto } from "./dto/create-task.dto";
import { Throttle } from "@nestjs/throttler";
import { CurrentUser } from "src/security/decorator";
import { AuthenticatedUser } from "src/security/auth.types";
import { CreateTaskCommand } from "./commands/impl/create-task.command";
import { TaskEntity } from "./entity/task.entity";

@Controller('tasks')
export class TaskController {
    constructor(
        private readonly commandBus: CommandBus,
    ) { }

    @Post()
    // @Roles(UserRole.BUSINESS)
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    // @ApiOperation({ summary: 'Create a task (DRAFT), or publish immediately with `publish: true` (runs the AI quality gate).' })
    async create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTaskDto): Promise<TaskEntity> {
        return this.commandBus.execute(new CreateTaskCommand(user.userId, user.businessName ?? user.email, dto));
    }
}