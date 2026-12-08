import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AuditCategory, EvidenceGrade } from '@prisma/client';
import { QueryAuditProjectsDto } from './query-audit-projects.dto';

export class AdminAuditDimensionInputDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  index?: number;

  @ApiProperty({ example: 'প্রাক্কলন ও ব্যয় বৃদ্ধি' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  topic: string;

  @ApiProperty({ example: 'মূল ডিপিপি ব্যয় থেকে সংশোধিত ব্যয় ৪৭% বৃদ্ধি পেয়েছে।' })
  @IsNotEmpty()
  @IsString()
  findings: string;

  @ApiProperty({ enum: EvidenceGrade, example: EvidenceGrade.B })
  @IsEnum(EvidenceGrade)
  grade: EvidenceGrade;
}

export class AdminAuditNarrativeInputDto {
  @ApiProperty({ example: 'C.1' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(10)
  code: string;

  @ApiProperty({ example: 'প্রকল্পের পটভূমি ও ব্যয় কাঠামো' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  heading: string;

  @ApiProperty({ example: 'বিস্তারিত অডিট বিশ্লেষণ...' })
  @IsNotEmpty()
  @IsString()
  body: string;
}

export class AdminAuditSourceInputDto {
  @ApiProperty({ example: 'IMED Project Completion & Evaluation Report (2023).' })
  @IsNotEmpty()
  @IsString()
  citation: string;
}

export class CreateAuditProjectDto {
  @ApiProperty({ example: 54 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  projectNumber: number;

  @ApiProperty({ example: 'teesta-river-comprehensive-management' })
  @IsNotEmpty()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must be lowercase kebab-case (a-z, 0-9, hyphens)',
  })
  @MaxLength(160)
  slug: string;

  @ApiProperty({ example: 'তিস্তা নদী সমন্বিত ব্যবস্থাপনা প্রকল্প' })
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  titleBn: string;

  @ApiProperty({ example: 'Teesta River Comprehensive Management Project' })
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  titleEn: string;

  @ApiProperty({ enum: AuditCategory, example: AuditCategory.MEGA_TRANSPORT })
  @IsEnum(AuditCategory)
  category: AuditCategory;

  @ApiProperty({ example: 'প্রকল্পের নির্বাহী সারসংক্ষেপ...' })
  @IsNotEmpty()
  @IsString()
  @MinLength(10)
  executiveSummary: string;

  @ApiProperty({ example: 'চূড়ান্ত অডিট রায়...' })
  @IsNotEmpty()
  @IsString()
  @MinLength(5)
  brutalVerdict: string;

  @ApiPropertyOptional({ enum: EvidenceGrade, default: EvidenceGrade.B })
  @IsOptional()
  @IsEnum(EvidenceGrade)
  overallGrade?: EvidenceGrade;

  @ApiProperty({ example: 8500 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  originalCostBdt: number;

  @ApiProperty({ example: 12000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  revisedCostBdt: number;

  @ApiPropertyOptional({ example: 41.18 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  costIncreasePct?: number;

  @ApiProperty({ example: 3.5 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  delayYears: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isVoteCountHidden?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isCommentsLocked?: boolean;

  @ApiPropertyOptional({ type: [AdminAuditDimensionInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminAuditDimensionInputDto)
  dimensions?: AdminAuditDimensionInputDto[];

  @ApiPropertyOptional({ type: [AdminAuditNarrativeInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminAuditNarrativeInputDto)
  narratives?: AdminAuditNarrativeInputDto[];

  @ApiPropertyOptional({ type: [AdminAuditSourceInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AdminAuditSourceInputDto)
  evidenceSources?: AdminAuditSourceInputDto[];
}

export class UpdateAuditProjectDto extends PartialType(CreateAuditProjectDto) {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;
}

export class QueryAdminAuditProjectsDto extends QueryAuditProjectsDto {
  @ApiPropertyOptional({ enum: ['ACTIVE', 'DELETED', 'ALL'], default: 'ACTIVE' })
  @IsOptional()
  @IsIn(['ACTIVE', 'DELETED', 'ALL'])
  status?: 'ACTIVE' | 'DELETED' | 'ALL';

  @ApiPropertyOptional({ enum: ['VISIBLE', 'HIDDEN'] })
  @IsOptional()
  @IsIn(['VISIBLE', 'HIDDEN'])
  voteVisibility?: 'VISIBLE' | 'HIDDEN';

  @ApiPropertyOptional({ enum: ['OPEN', 'LOCKED'] })
  @IsOptional()
  @IsIn(['OPEN', 'LOCKED'])
  commentsState?: 'OPEN' | 'LOCKED';

  @ApiPropertyOptional({ description: 'Filter by minimum delay years' })
  @IsOptional()
  @Transform(({ value }) => (value === '' || value === undefined ? undefined : Number(value)))
  @IsNumber()
  minDelayYears?: number;
}

