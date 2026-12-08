import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { YoutubeSuggestionStatus } from '@prisma/client';

export class ReviewYoutubeVideoDto {
  @ApiProperty({
    enum: [YoutubeSuggestionStatus.APPROVED, YoutubeSuggestionStatus.REJECTED],
    example: YoutubeSuggestionStatus.APPROVED,
    description: 'Approve to publish publicly as an embedded player or reject with reason',
  })
  @IsNotEmpty()
  @IsEnum(YoutubeSuggestionStatus)
  status: YoutubeSuggestionStatus;

  @ApiPropertyOptional({
    description: 'Reason when rejecting a suggested video',
    example: 'ভিডিওটি অপ্রাসঙ্গিক বা যাচাইযোগ্য নয়।',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  rejectionReason?: string;
}
