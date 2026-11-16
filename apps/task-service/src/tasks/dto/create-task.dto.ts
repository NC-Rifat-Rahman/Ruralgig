import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsBoolean,
    IsIn,
    IsISO8601,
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

export class CreateTaskDto {
    @IsString()
    @MinLength(5)
    @MaxLength(120)
    title: string;

    @IsString()
    @MinLength(20)
    @MaxLength(2000)
    description: string;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(5)
    @IsString({ each: true })
    requiredSkills: string[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    deliverables?: string[];

    @IsNumber()
    @IsPositive()
    @Min(0.5)
    @Max(80)
    estimatedHours: number;

    @IsNumber()
    @IsPositive()
    @Min(100)
    @Max(1_000_000)
    budgetAmount: number;

    @IsOptional()
    @IsIn(['BDT', 'USD'])
    currency?: 'BDT' | 'USD' = 'BDT';

    @IsISO8601()
    deadline: string;

    @IsBoolean()
    isRemote: boolean;

    @ValidateIf((o) => !o.isRemote)
    @IsNumber()
    @Min(-90)
    @Max(90)
    latitude?: number;

    @ValidateIf((o) => !o.isRemote)
    @IsNumber()
    @Min(-180)
    @Max(180)
    longitude?: number;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    district?: string;

    /** If true, run AI enhancer + quality scorer before publish */
    @IsOptional()
    @IsBoolean()
    autoEnhance?: boolean = true;
}