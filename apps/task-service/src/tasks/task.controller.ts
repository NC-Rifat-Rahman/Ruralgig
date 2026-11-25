import { Body, Controller, Param, Post } from "@nestjs/common";
import { CommandBus } from "@nestjs/cqrs";
import { CreateTaskDto } from "./dto/create-task.dto";
import { Throttle } from "@nestjs/throttler";
import { CurrentUser } from "src/security/decorator";
import { AuthenticatedUser } from "src/security/auth.types";
import { TaskPresenter } from "./task.presenter";
import { CreateTaskCommand } from "./commands/impl/create-task.command";

//TODO: add type
const actor = (u: AuthenticatedUser): any => ({ id: u.id, role: u.role, name: u.name });

@Controller('tasks')
export class TaskController {
    constructor(
        private readonly commands: CommandBus,
    ) { }

    @Post()
    // @Roles(UserRole.BUSINESS)
    @Throttle({ default: { limit: 20, ttl: 60_000 } })
    // @ApiOperation({ summary: 'Create a task (DRAFT), or publish immediately with `publish: true` (runs the AI quality gate).' })
    async create(@CurrentUser() u: AuthenticatedUser, @Body() dto: CreateTaskDto) {
        return TaskPresenter.toViewer(await this.commands.execute(new CreateTaskCommand(actor(u), dto)), u);
    }
}