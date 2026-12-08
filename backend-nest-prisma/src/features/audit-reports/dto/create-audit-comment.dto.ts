import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { AuditCommentCategory } from '@prisma/client';

export class CreateAuditCommentDto {
  @ApiProperty({
    enum: AuditCommentCategory,
    example: AuditCommentCategory.FINANCIAL_AUDIT,
    description: 'Categorized discourse lens for the comment',
  })
  @IsNotEmpty()
  @IsEnum(AuditCommentCategory)
  category: AuditCommentCategory;

  @ApiProperty({
    example: 'Revised DPP cost escalation requires verification against IMED completion reports.',
    description: 'Citizen commentary or evidence note',
  })
  @IsNotEmpty()
  @IsString()
  @MinLength(3)
  @MaxLength(3000)
  content: string;
}

