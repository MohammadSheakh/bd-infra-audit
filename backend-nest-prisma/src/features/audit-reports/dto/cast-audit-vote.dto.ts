import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class CastAuditVoteDto {
  @ApiProperty({
    example: true,
    description: 'True to upvote, false to downvote (re-submitting same value cancels vote)',
  })
  @IsBoolean()
  isUpvote: boolean;
}

