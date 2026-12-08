import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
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
} from 'class-validator';
import { PaginateQueryDto } from '@app/common';
import { CapitalFlightRecordType, MoneyLaunderingSector } from '@prisma/client';

export class QueryCapitalFlightDto extends PaginateQueryDto {
  @ApiPropertyOptional({ enum: MoneyLaunderingSector })
  @IsOptional()
  @IsEnum(MoneyLaunderingSector)
  sector?: MoneyLaunderingSector;

  @ApiPropertyOptional({ enum: CapitalFlightRecordType })
  @IsOptional()
  @IsEnum(CapitalFlightRecordType)
  recordType?: CapitalFlightRecordType;

  @ApiPropertyOptional({ description: 'Search title, slug, entity, or destination country' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'DELETED', 'ALL'], default: 'ACTIVE' })
  @IsOptional()
  @IsIn(['ACTIVE', 'DELETED', 'ALL'])
  status?: 'ACTIVE' | 'DELETED' | 'ALL';
}

export class CreateCapitalFlightRecordDto {
  @ApiProperty({ example: 's-alam-islami-bank-takeover-trail' })
  @IsNotEmpty()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug must be lowercase kebab-case (a-z, 0-9, hyphens)',
  })
  @MaxLength(160)
  slug: string;

  @ApiPropertyOptional({ enum: CapitalFlightRecordType, default: CapitalFlightRecordType.ENTITY_DOSSIER })
  @IsOptional()
  @IsEnum(CapitalFlightRecordType)
  recordType?: CapitalFlightRecordType;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  displayOrder?: number;

  @ApiProperty({ example: 'এস আলম গ্রুপ ও ইসলামী ব্যাংক দখল' })
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  titleBn: string;

  @ApiProperty({ example: 'S. Alam Group & Islami Bank Takeover Trail' })
  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  titleEn: string;

  @ApiProperty({ enum: MoneyLaunderingSector })
  @IsEnum(MoneyLaunderingSector)
  sector: MoneyLaunderingSector;

  @ApiProperty({ example: 12.0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  estimatedAmountUsdBillion: number;

  @ApiPropertyOptional({ example: '$10B+' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  amountRangeLabel?: string;

  @ApiPropertyOptional({ example: 144000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  estimatedAmountBdtCrore?: number;

  @ApiProperty({ example: 'Singapore, UAE (Dubai)' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(180)
  destinationCountry: string;

  @ApiPropertyOptional({ example: 'ব্যাংক আমানত ও খেলাপি ঋণ' })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  sourcePoolBn?: string;

  @ApiPropertyOptional({ example: 'বেনামি ঋণ ও অফশোর এলসি' })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  channelMechanismBn?: string;

  @ApiProperty({ example: 'পাচারের পদ্ধতি ও প্রামাণ্য সারসংক্ষেপ...' })
  @IsNotEmpty()
  @IsString()
  @MinLength(10)
  methodologySummary: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keyEntitiesExposed?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sourcesCitation?: string[];

  @ApiPropertyOptional({ type: [String], description: 'Slugs of linked AuditProjects' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  linkedProjectSlugs?: string[];
}

export class UpdateCapitalFlightRecordDto extends PartialType(CreateCapitalFlightRecordDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;
}

