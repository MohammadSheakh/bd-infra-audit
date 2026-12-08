import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { PaginateQueryDto } from '@app/common';
import { YoutubeSuggestionStatus } from '@prisma/client';

export class QueryYoutubeVideosDto extends PaginateQueryDto {
  @ApiPropertyOptional({
    enum: YoutubeSuggestionStatus,
    example: YoutubeSuggestionStatus.PENDING,
    description: 'Filter suggestions by moderation status',
  })
  @IsOptional()
  @IsEnum(YoutubeSuggestionStatus)
  status?: YoutubeSuggestionStatus;

  @ApiPropertyOptional({
    description: 'Filter by specific audit project UUID',
  })
  @IsOptional()
  @IsUUID()
  projectId?: string;
}
