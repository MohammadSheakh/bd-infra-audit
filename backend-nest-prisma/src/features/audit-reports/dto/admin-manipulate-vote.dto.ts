import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

export class AdminManipulateVoteDto {
  @ApiPropertyOptional({ example: false, description: 'Lock citizen comment submissions when true' })
  @IsOptional()
  @IsBoolean()
  isCommentsLocked?: boolean;

  @ApiPropertyOptional({ example: false, description: 'Highlight dossier as featured' })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ example: 120, description: 'Override dossier view count if needed' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  viewCount?: number;
}

