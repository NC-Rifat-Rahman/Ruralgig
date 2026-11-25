import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsBoolean,
    IsIn,
    IsInt,
    IsISO8601,
    IsLatitude,
    IsLongitude,
    IsNumber,
    IsOptional,
    IsPositive,
    IsString,
    Max,
    MaxLength,
    Min,
    MinLength,
    ValidateIf,
} from 'class-validator';

const MIN_BUDGET_DECIMAL = 100;
const MAX_BUDGET_DECIMAL = 500_000;

export class CreateTaskDto {
    @ApiProperty({ example: 'Digitize 200 handwritten invoices into a spreadsheet' })
    @IsString()
    @MinLength(10)
    @MaxLength(200)
    title: string;

    @ApiProperty({
        example:
            'We have a box of paper invoices from the last 3 months that need to be entered into a Google Sheet with date, vendor, and amount columns.',
    })
    @IsString()
    @MinLength(20)
    description: string;

    @ApiProperty({
        example: ['data-entry', 'excel'],
        description: 'TASK-001: min 1, max 8 lowercase-hyphenated tags (auto-normalized)',
    })
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(8)
    @IsString({ each: true })
    requiredSkills: string[];

    @ApiPropertyOptional({ example: ['Completed Google Sheet', 'Short summary of totals per vendor'] })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    deliverables?: string[];

    @ApiProperty({ example: 6, description: 'Realistic hours for a part-time worker' })
    @IsInt()
    @IsPositive()
    estimatedHours: number;

    @ApiProperty({
        example: 1500,
        description: `TASK-005: decimal amount between ${MIN_BUDGET_DECIMAL} and ${MAX_BUDGET_DECIMAL} (e.g. 1500 = ৳1500.00)`,
    })
    @IsNumber()
    @IsPositive()
    @Min(MIN_BUDGET_DECIMAL)
    @Max(MAX_BUDGET_DECIMAL)
    budgetAmount: number;

    @ApiPropertyOptional({ example: 'BDT', enum: ['BDT', 'USD'], default: 'BDT' })
    @IsOptional()
    @IsIn(['BDT', 'USD'])
    currency?: string;

    @ApiProperty({ example: '2026-09-25T00:00:00.000Z', description: 'TASK-004: at least 24h in the future' })
    @IsISO8601()
    deadline: string;

    @ApiPropertyOptional({ example: true, default: true, description: 'Defaults to remote if omitted' })
    @IsOptional()
    @IsBoolean()
    isRemote?: boolean = true;

    @ApiPropertyOptional({ example: 22.3569, description: 'Required when isRemote is false' })
    @ValidateIf((dto: CreateTaskDto) => dto.isRemote === false)
    @IsLatitude()
    latitude?: number;

    @ApiPropertyOptional({ example: 91.7832, description: 'Required when isRemote is false' })
    @ValidateIf((dto: CreateTaskDto) => dto.isRemote === false)
    @IsLongitude()
    longitude?: number;
}
