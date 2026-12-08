import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class SuggestYoutubeVideoDto {
  @ApiProperty({
    description: 'Full YouTube URL (watch, youtu.be, shorts, embed) or 11-character YouTube video ID',
    example: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  youtubeUrl: string;

  @ApiProperty({
    description: 'Descriptive title of the suggested audit/documentary video',
    example: 'পদ্মা সেতু নির্মাণ ও আর্থিক ব্যয় বিশ্লেষণ রিপোর্ট',
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(4)
  @MaxLength(255)
  title: string;

  @ApiPropertyOptional({
    description: 'Optional context or timestamp notes for reviewers',
    example: 'ভিডিওর ১২:৩০ মিনিটে ব্যয় বৃদ্ধির অংশ আলোচনা করা হয়েছে।',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;
}
