import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsString, MaxLength, MinLength } from 'class-validator';

import { LEAD_STATUSES, type LeadStatus } from '@/common/constants/enums';

export class UpdateLeadStatusDto {
  @ApiProperty({ enum: LEAD_STATUSES }) @IsIn(LEAD_STATUSES) status: LeadStatus;
}

export class AddLeadNoteDto {
  @ApiProperty({ minLength: 1, maxLength: 2000 })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'Write something first' })
  @MaxLength(2000)
  body: string;
}

export class MarkLeadReadDto {
  @ApiProperty() @IsBoolean() read: boolean;
}
