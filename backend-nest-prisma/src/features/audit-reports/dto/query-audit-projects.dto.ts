import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginateQueryDto } from '@app/common';
import { AuditCategory, EvidenceGrade } from '@prisma/client';

export class QueryAuditProjectsDto extends PaginateQueryDto {
  @ApiPropertyOptional({ enum: AuditCategory, description: 'Filter by infrastructure category' })
  @IsOptional()
  @IsEnum(AuditCategory)
  category?: AuditCategory;

  @ApiPropertyOptional({ enum: EvidenceGrade, description: 'Filter by overall evidence grade' })
  @IsOptional()
  @IsEnum(EvidenceGrade)
  grade?: EvidenceGrade;

  @ApiPropertyOptional({ description: 'Search project title or slug' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ description: 'Filter featured projects' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean()
  isFeatured?: boolean;
}

