import { Currency } from "@ruralgig/shared-types";
import {
    ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsEnum, IsInt, IsISO8601,
    IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested
} from "class-validator";

export class CreateTaskDto {
    @IsString()
    @MinLength(5)
    @MaxLength(200)
    title: string;

    @IsString()
    @MinLength(10)
    @MaxLength(4000)
    description: string;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(8)
    @IsString({ each: true }) @MaxLength(40, { each: true })
    requiredSkills: string[];

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(10)
    @IsString({ each: true })
    @MaxLength(300, { each: true })
    deliverables?: string[];

    @IsNumber({ maxDecimalPlaces: 1 })
    @Min(0.5)
    @Max(1000)
    estimatedHours: number;

    @ValidateNested()
    budget: BudgetDto;

    @IsISO8601({ strict: true })
    deadline: string;

    @IsBoolean()
    isRemote: boolean;

    @IsOptional()
    @IsNumber()
    @Min(-90)
    @Max(90)
    latitude?: number;

    @IsOptional()
    @IsNumber()
    @Min(-180)
    @Max(180)
    longitude?: number;

    /** Create and publish in one call (runs the AI quality gate). Default: save as DRAFT. */
    @IsOptional()
    @IsBoolean()
    publish?: boolean;
}

export class BudgetDto {
    @IsInt()
    @Min(1)
    @Max(1_000_000_000)
    amount: number;

    @IsEnum(Currency)
    currency: Currency;
}