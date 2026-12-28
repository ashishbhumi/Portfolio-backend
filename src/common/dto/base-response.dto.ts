import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';

/** Shared output fields. `_id` leaves the API as a string `id`. */
export class BaseResponseDto {
  @ApiProperty({ example: '6650f1c2a1b2c3d4e5f60718' })
  @Expose()
  @Transform(
    ({ obj }: { obj: { _id?: { toString(): string }; id?: string } }) =>
      obj._id?.toString() ?? obj.id,
  )
  id: string;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

/** Turns nested ObjectIds into strings (e.g. projectId). */
export const ToIdString = () =>
  Transform(({ value }: { value: unknown }) =>
    value === null || value === undefined ? value : (value as { toString(): string }).toString(),
  );
