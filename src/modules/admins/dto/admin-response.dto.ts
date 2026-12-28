import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';

import { ROLES, type Role } from '@/common/constants/enums';

/** The only admin fields that ever leave the API. */
export class AdminResponseDto {
  @ApiProperty()
  @Expose()
  @Transform(
    ({ obj }: { obj: { _id?: { toString(): string }; id?: string } }) =>
      obj._id?.toString() ?? obj.id,
  )
  id: string;

  @ApiProperty() @Expose() name: string;
  @ApiProperty() @Expose() email: string;
  @ApiProperty({ enum: ROLES }) @Expose() role: Role;
  @ApiProperty() @Expose() twoFactorEnabled: boolean;
  @ApiProperty({ nullable: true }) @Expose() lastLoginAt: Date | null;
}
